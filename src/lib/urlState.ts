import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Simulator state that lives in the query string, so a setup can be shared as
// a link. Values are strings; a key equal to its default is left out of the
// URL. Writes use history.replaceState (debounced), so dragging a slider does
// not fill the back button or re-render the router.

type Params = Record<string, string>

function read<T extends Params>(defaults: T, search: string): T {
  const q = new URLSearchParams(search)
  const out: Params = { ...defaults }
  for (const k of Object.keys(defaults)) {
    const v = q.get(k)
    if (v !== null) out[k] = v
  }
  return out as T
}

export function useUrlParams<T extends Params>(defaults: T): [T, (patch: Partial<T>) => void] {
  const { search, key } = useLocation()
  const base = useRef(defaults)
  const [values, setValues] = useState<T>(() => read(base.current, search))
  const timer = useRef(0)

  // a real navigation (a link, back/forward) changed the query: follow it
  const seen = useRef(key)
  useEffect(() => {
    if (seen.current === key) return
    seen.current = key
    window.clearTimeout(timer.current)
    setValues(read(base.current, search))
  }, [key, search])

  const set = useCallback((patch: Partial<T>) => {
    setValues((prev) => {
      const next = { ...prev, ...patch } as T
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        const q = new URLSearchParams(window.location.search)
        for (const k of Object.keys(base.current)) {
          if (next[k] === base.current[k]) q.delete(k)
          else q.set(k, next[k])
        }
        const s = q.toString()
        const url = window.location.pathname + (s ? `?${s}` : '') + window.location.hash
        window.history.replaceState(window.history.state, '', url)
      }, 300)
      return next
    })
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])
  return [values, set]
}

/** parse a numeric param, falling back when it is missing, malformed or out of range */
export function numParam(v: string, fallback: number, min: number, max: number): number {
  const n = Number(v)
  return v !== '' && Number.isFinite(n) && n >= min && n <= max ? n : fallback
}
