import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { isBooting } from '../lib/boot'

interface RevealProps {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  style?: CSSProperties
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const DURATION = 0.8

/**
 * Scroll-triggered fade-up. The markup is a plain, visible div: the hidden
 * state is applied by script, only to elements still below the fold, so the
 * prerendered page reads in full without JavaScript and the text on screen at
 * load never blinks. Honors prefers-reduced-motion.
 */
export function Reveal({ children, delay = 0, y = 28, className, style }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const r = el.getBoundingClientRect()
    const onScreen = r.top < window.innerHeight && r.bottom > 0
    // on first load, what the reader can already see stays put
    if (isBooting() && onScreen) return

    el.style.setProperty('--reveal-y', `${y}px`)
    el.style.setProperty('--reveal-delay', `${delay}s`)
    el.dataset.reveal = 'pending'

    let done = 0
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        el.dataset.reveal = 'in'
        // then hand the element's own transitions (hover states) back to it
        done = window.setTimeout(() => {
          delete el.dataset.reveal
          el.style.removeProperty('--reveal-y')
          el.style.removeProperty('--reveal-delay')
        }, (delay + DURATION) * 1000 + 80)
      },
      { rootMargin: '0px 0px -80px 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      clearTimeout(done)
      delete el.dataset.reveal
    }
    // the animation is set up once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
}
