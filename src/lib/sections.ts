import { useSyncExternalStore } from 'react'

// The sections of the page on screen: one per h2 inside #content. The layout
// scans them after each navigation (components/PageMap.tsx), and the page
// intro, the side rail, the menu and the search palette read them from here.
// At build time the prerender fills __TL_SECTIONS__ so the static HTML carries
// the same "On this page" list.

export interface PageSection {
  id: string
  label: string
}

declare global {
  // eslint-disable-next-line no-var
  var __TL_SECTIONS__: Record<string, PageSection[]> | undefined
}

const EMPTY: PageSection[] = []
let current: { path: string; list: PageSection[] } = { path: '', list: EMPTY }
const subs = new Set<() => void>()

export function setSections(path: string, list: PageSection[]) {
  const same =
    current.path === path &&
    current.list.length === list.length &&
    current.list.every((s, i) => s.id === list[i].id && s.label === list[i].label)
  if (same) return
  current = { path, list }
  subs.forEach((f) => f())
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

export function useSections(path: string): PageSection[] {
  return useSyncExternalStore(
    subscribe,
    () => (current.path === path ? current.list : EMPTY),
    () => globalThis.__TL_SECTIONS__?.[path] ?? EMPTY,
  )
}

/** "Built upward, not outward." → "built-upward-not-outward" */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/→/g, ' to ')
      .replace(/[’'`]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'section'
  )
}

/** a heading as a menu label: one line, no trailing full stop */
export function sectionLabel(text: string): string {
  return text.replace(/\s+/g, ' ').trim().replace(/\.$/, '')
}

/** give every section a unique id, keeping ids that are already set */
export function assignIds(heads: { id: string; text: string }[], taken: (id: string) => boolean): string[] {
  const used = new Set<string>()
  return heads.map((h) => {
    if (h.id) {
      used.add(h.id)
      return h.id
    }
    const base = slugify(h.text)
    let id = base
    for (let n = 2; used.has(id) || taken(id); n++) id = `${base}-${n}`
    used.add(id)
    return id
  })
}

/** scroll to a section and put it in the address bar, without adding a history entry */
export function jumpTo(id: string): boolean {
  const el = document.getElementById(id)
  if (!el) return false
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' })
  history.replaceState(history.state, '', `#${id}`)
  return true
}
