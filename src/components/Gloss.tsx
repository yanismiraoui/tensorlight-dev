import { Fragment, type ReactNode } from 'react'
import { GLOSSARY, GLOSSARY_BY_ID } from '../data/glossary'

/** Inline glossary term with a hover/focus tooltip. Keyboard-accessible. */
export function Term({ id, children }: { id: string; children: ReactNode }) {
  const entry = GLOSSARY_BY_ID[id]
  if (!entry) return <>{children}</>
  return (
    <span className="term" tabIndex={0} role="note" aria-label={`${entry.term}: ${entry.def}`}>
      {children}
      <span className="term__pop" role="tooltip" aria-hidden>
        <span className="term__pop-head mono">{entry.term}</span>
        <span className="term__pop-def">{entry.def}</span>
      </span>
    </span>
  )
}

// --- auto-linker -----------------------------------------------------------

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// every surface form -> glossary id, longest first so multi-word forms win
const SURFACE: { form: string; id: string }[] = GLOSSARY.flatMap((g) =>
  [g.term, ...(g.aliases ?? [])].map((form) => ({ form, id: g.id })),
).sort((a, b) => b.form.length - a.form.length)

const FORM_TO_ID = new Map(SURFACE.map((s) => [s.form.toLowerCase(), s.id]))

// \b…\b keeps matches on whole-word boundaries (so "warp" doesn't hit
// "warped"). Plain boundaries — no lookbehind — for broad browser support.
const PATTERN = new RegExp(`\\b(?:${SURFACE.map((s) => escape(s.form)).join('|')})\\b`, 'gi')

/**
 * Wraps the FIRST occurrence of each glossary term found in a plain-text string
 * with a <Term> tooltip. Pass a single string child. Linking only the first hit
 * per term keeps dense technical copy from turning into a wall of tooltips.
 */
export function Gloss({ children }: { children: string }) {
  if (typeof children !== 'string') return <>{children}</>

  const out: ReactNode[] = []
  const used = new Set<string>()
  let last = 0
  PATTERN.lastIndex = 0
  let m: RegExpExecArray | null

  while ((m = PATTERN.exec(children)) !== null) {
    const id = FORM_TO_ID.get(m[0].toLowerCase())
    if (!id || used.has(id)) continue
    used.add(id)
    if (m.index > last) out.push(children.slice(last, m.index))
    out.push(
      <Term id={id} key={`${id}-${m.index}`}>
        {m[0]}
      </Term>,
    )
    last = m.index + m[0].length
  }
  if (last < children.length) out.push(children.slice(last))

  return (
    <>
      {out.map((node, i) => (
        <Fragment key={i}>{node}</Fragment>
      ))}
    </>
  )
}
