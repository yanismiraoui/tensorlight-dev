import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

const subscribe = (f: () => void) => {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', f)
  return () => mq.removeEventListener('change', f)
}

/** true when the visitor asked their system for less motion (false while prerendering) */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
