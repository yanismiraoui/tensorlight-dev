import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { GUIDE, guideStep } from '../lib/guide'
import { jumpTo, useSections } from '../lib/sections'
import { GLOSSARY } from '../data/glossary'
import { GLOSSARY_PAGES } from '../data/glossaryPages'
import { PLAYS, PLAY_GROUPS } from '../data/playbook'
import { GPUS } from '../data/gpus'
import { DEVICES } from '../data/hardware'
import { hardwarePath } from '../lib/hardwarePages'
import { modelPath } from '../lib/modelPages'
import { LLMS } from '../data/llms'

type Group = 'Pages' | 'On this page' | 'Sections' | 'Glossary' | 'Techniques' | 'Chips' | 'Models'
const ORDER: Group[] = ['Pages', 'On this page', 'Sections', 'Glossary', 'Techniques', 'Chips', 'Models']
const PER_GROUP = 6

interface Hit {
  group: Group
  label: string
  hint?: string
  to: string
  /** extra text the query can match, not shown */
  text?: string
}

const TERM_PAGE = new Map(GLOSSARY_PAGES.map((p) => [p.glossaryId, p.slug]))
const ATTACK = new Map(PLAY_GROUPS.map((g) => [g.id, g.label]))
const LINEUP_IDS = new Set(GPUS.map((g) => g.id))

// everything that doesn't need the network
const STATIC: Hit[] = [
  ...GUIDE.map((s): Hit => ({ group: 'Pages', label: s.label, hint: s.short, to: s.path, text: s.thesis })),
  { group: 'Pages', label: 'Glossary', hint: 'Every term in the guide, A to Z', to: '/glossary' },
  ...GLOSSARY.map((g): Hit => {
    const slug = TERM_PAGE.get(g.id)
    return {
      group: 'Glossary',
      label: g.term,
      hint: g.def,
      to: slug ? `/glossary/${slug}` : `/glossary#term-${g.id}`,
      text: (g.aliases ?? []).join(' '),
    }
  }),
  ...PLAYS.map((p): Hit => ({
    group: 'Techniques',
    label: p.name,
    hint: p.summary,
    to: `/inference?play=${p.id}#playbook`,
    text: `${p.tag} ${ATTACK.get(p.group) ?? ''}`,
  })),
  ...GPUS.map((g): Hit => ({
    group: 'Chips',
    label: `${g.vendor} ${g.name}`,
    hint: `${g.tag} · ${g.year} · in the lineup`,
    to: '/lineup#compare',
    text: g.arch,
  })),
  ...DEVICES.filter((d) => !LINEUP_IDS.has(d.id)).map((d): Hit => ({
    group: 'Chips',
    label: d.name.startsWith(d.vendor) ? d.name : `${d.vendor} ${d.name}`,
    hint: `${d.family} · ${d.memGB} GB · what it runs`,
    to: hardwarePath(d.id),
    text: `${d.segment} ${d.memType}`,
  })),
  ...LLMS.map((m): Hit => ({
    group: 'Models',
    label: m.name,
    hint: `${m.developer} · ${m.totalB} B parameters · does it fit?`,
    to: modelPath(m.id),
    text: m.repo,
  })),
]

// one fetch per visit: every section heading on the site, written by the prerender
let sectionIndex: Promise<Hit[]> | null = null
function loadSections(): Promise<Hit[]> {
  sectionIndex ??= fetch('/search-index.json')
    .then((r) => (r.ok ? r.json() : []))
    .then((rows: { path: string; id: string; label: string }[]) =>
      rows.map((r): Hit => ({
        group: 'Sections',
        label: r.label,
        hint: guideStep(r.path)?.label ?? (r.path.startsWith('/glossary') ? 'Glossary' : r.path),
        to: `${r.path}#${r.id}`,
      })),
    )
    .catch(() => [])
  return sectionIndex
}

function rank(h: Hit, q: string, tokens: string[]): number {
  const label = h.label.toLowerCase()
  const hay = `${label} ${h.hint ?? ''} ${h.text ?? ''}`.toLowerCase()
  if (!tokens.every((t) => hay.includes(t))) return -1
  if (label === q) return 0
  if (label.startsWith(q)) return 1
  if (label.split(/[\s\-/·(]+/).some((w) => w.startsWith(tokens[0]))) return 2
  if (tokens.every((t) => label.includes(t))) return 3
  return 4
}

/** The ⌘K palette: one box over pages, section headings, glossary terms, serving techniques, chips and models. */
export default function SearchPalette({ onClose, seed }: { onClose: () => void; seed?: () => string }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const here = useSections(pathname)
  // seed: whatever was typed between "/" and this box appearing
  const [q, setQ] = useState(() => seed?.() ?? '')
  const [active, setActive] = useState(0)
  const [remote, setRemote] = useState<Hit[]>([])
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const uid = useId()

  useEffect(() => {
    let live = true
    void loadSections().then((hits) => live && setRemote(hits))
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const was = root.style.overflow
    root.style.overflow = 'hidden'
    input.current?.focus()
    return () => {
      root.style.overflow = was
    }
  }, [])

  const groups = useMemo(() => {
    const query = q.trim().toLowerCase()
    const tokens = query.split(/\s+/).filter(Boolean)
    let hits: (Hit & { score: number })[]
    if (!tokens.length) {
      hits = [
        ...STATIC.filter((h) => h.group === 'Pages').map((h) => ({ ...h, score: 0 })),
        ...here.map((s) => ({ group: 'On this page' as Group, label: s.label, to: `${pathname}#${s.id}`, score: 0 })),
      ]
    } else {
      hits = [...STATIC, ...remote]
        .map((h) => ({ ...h, score: rank(h, query, tokens) }))
        .filter((h) => h.score >= 0)
    }
    const out = ORDER.map((name) => ({
      name,
      hits: hits
        .filter((h) => h.group === name)
        .sort((a, b) => a.score - b.score)
        .slice(0, tokens.length ? PER_GROUP : 20),
    })).filter((g) => g.hits.length)
    // the group holding the best match goes first
    if (tokens.length) out.sort((a, b) => a.hits[0].score - b.hits[0].score)
    return out
  }, [q, remote, here, pathname])

  const flat = useMemo(() => groups.flatMap((g) => g.hits), [groups])
  useEffect(() => setActive(0), [q])
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, flat])

  const go = (h: Hit) => {
    onClose()
    const [path, hash] = h.to.split('#')
    const samePage = path.split('?')[0] === pathname && !path.includes('?')
    if (samePage && hash) requestAnimationFrame(() => jumpTo(hash))
    else navigate(h.to)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!flat.length) return
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : flat.length - 1)) % flat.length)
    } else if (e.key === 'Home' || e.key === 'End') {
      if (!flat.length) return
      e.preventDefault()
      setActive(e.key === 'Home' ? 0 : flat.length - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (flat[active]) go(flat[active])
    } else if (e.key === 'Tab') {
      // the input is the only stop in this dialog
      e.preventDefault()
    }
  }

  let n = -1
  return (
    <div
      className="palette"
      role="dialog"
      aria-modal="true"
      aria-label="Search the guide"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={onKey}
    >
      <div className="palette__box">
        <div className="palette__field">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
            <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.6 10.6 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={input}
            className="palette__input"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pages, terms, chips, models…"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-activedescendant={flat.length ? `${uid}-o${active}` : undefined}
            aria-autocomplete="list"
            aria-label="Search the guide"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <button className="palette__close mono" onClick={onClose} aria-label="Close search">
            esc
          </button>
        </div>

        <div className="palette__list" role="listbox" id={`${uid}-list`} aria-label="Results" ref={list}>
          {groups.map((g) => (
            <div key={g.name} role="group" aria-label={g.name} className="palette__group">
              <div className="palette__group-h mono" aria-hidden>
                {g.name}
              </div>
              {g.hits.map((h) => {
                const i = ++n
                return (
                  <div
                    key={`${h.to}|${h.label}`}
                    id={`${uid}-o${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={`palette__hit ${i === active ? 'palette__hit--on' : ''}`}
                    onMouseMove={() => i !== active && setActive(i)}
                    onClick={() => go(h)}
                  >
                    <span className="palette__label">{h.label}</span>
                    {h.hint && <span className="palette__hint">{h.hint}</span>}
                    <span className="palette__go mono" aria-hidden>
                      ↵
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
          {!flat.length && (
            <p className="palette__none">
              Nothing matches “{q.trim()}”. Try a chip (H100), a model (DeepSeek), or a term like “KV cache”.
            </p>
          )}
        </div>

        <div className="palette__foot mono" aria-hidden>
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  )
}
