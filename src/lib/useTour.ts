import { useCallback, useEffect, useRef, useState, type PointerEvent, type SyntheticEvent } from 'react'

// How long a visitor has to leave a visualisation alone before its tour comes back.
const QUIET_MS = 25_000

/**
 * Plays a list of beats while `watch` (a selector inside the root, or the root
 * itself) is on screen and nobody has touched it for QUIET_MS. Spread `bind`
 * on the root: any click or key inside it hands control to the visitor.
 * Pass enabled = false for prefers-reduced-motion.
 */
export function useTour<B extends { ms: number }>(
  beats: B[],
  enabled: boolean,
  apply: (beat: B) => void,
  watch?: string,
) {
  const root = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(0)
  const lastInput = useRef(-Infinity)
  const visible = useRef(false)
  const applyRef = useRef(apply)
  applyRef.current = apply

  useEffect(() => {
    if (!enabled || !root.current) return
    const target = (watch && root.current.querySelector(watch)) || root.current
    // on screen = half of it showing, or it fills most of the screen (a tall panel on a phone)
    const io = new IntersectionObserver(
      ([e]) => {
        const shown = e.intersectionRect.height
        visible.current =
          e.isIntersecting && (shown >= e.boundingClientRect.height * 0.5 || shown >= window.innerHeight * 0.6)
        if (!visible.current) setOn(false)
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    )
    io.observe(target)
    const id = setInterval(() => {
      if (visible.current && !document.hidden && performance.now() - lastInput.current > QUIET_MS) setOn(true)
    }, 500)
    return () => {
      io.disconnect()
      clearInterval(id)
    }
  }, [enabled, watch])

  useEffect(() => {
    if (!on) return
    applyRef.current(beats[beat])
    const id = setTimeout(() => setBeat((b) => (b + 1) % beats.length), beats[beat].ms)
    return () => clearTimeout(id)
  }, [on, beat, beats])

  const takeOver = useCallback(() => {
    lastInput.current = performance.now()
    setOn(false)
  }, [])
  /** the replay button: start over from the first beat */
  const play = useCallback(() => {
    lastInput.current = -Infinity
    setBeat(0)
    setOn(true)
  }, [])

  // a finger scrolling the page past a visualisation shouldn't stop its tour, so touch hands over
  // on a tap (click), a slider drag (input) or a drag on a 3D view (marked .tour-drag);
  // a mouse on any press
  const isReplay = (e: SyntheticEvent) => !!(e.target as Element).closest?.('.tour-hint__play')
  const isDrag = (e: PointerEvent) => !!(e.target as Element).closest?.('.tour-drag')
  return {
    on: enabled && on,
    play,
    canPlay: enabled,
    bind: {
      ref: root,
      onPointerDown: (e: PointerEvent) => (e.pointerType !== 'touch' || isDrag(e)) && takeOver(),
      onClick: (e: SyntheticEvent) => !isReplay(e) && takeOver(),
      onInput: takeOver,
      onKeyDown: takeOver,
    },
  }
}
