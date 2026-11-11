import type { ReactNode } from 'react'

const COLORS = ['var(--magenta)', 'var(--cyan)', 'var(--violet)']

/** The "Try this / Then this" strip under a simulator: what to do with it, and what to notice. */
export default function TryThis({ items }: { items: { k: string; text: ReactNode }[] }) {
  return (
    <div className="notice">
      {items.map((it, i) => (
        <div key={it.k} className="notice__item" style={{ ['--c' as string]: COLORS[i % COLORS.length] }}>
          <span className="notice__k mono">{it.k}</span>
          <p>{it.text}</p>
        </div>
      ))}
    </div>
  )
}
