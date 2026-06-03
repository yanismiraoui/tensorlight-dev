import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

export default function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="page-intro section">
      <Reveal>
        <span className="eyebrow">{eyebrow}</span>
      </Reveal>
      <Reveal delay={0.05}>
        <h1 className="page-intro__title">{title}</h1>
      </Reveal>
      {children && (
        <Reveal delay={0.1}>
          <p className="page-intro__lede">{children}</p>
        </Reveal>
      )}
    </header>
  )
}
