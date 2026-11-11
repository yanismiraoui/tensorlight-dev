import { useEffect, useSyncExternalStore } from 'react'

// The WebGL canvas (and with it three.js) is only mounted once something on
// the page actually draws in 3D. Components that render a drei <View> call
// useCanvas(); the layout watches useCanvasWanted().

let wanted = false
const subs = new Set<() => void>()

function wantCanvas() {
  if (wanted) return
  wanted = true
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

export function useCanvas() {
  useEffect(wantCanvas, [])
}

export function useCanvasWanted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => wanted,
    () => false,
  )
}
