import { useState, type ReactNode } from 'react'

/**
 * A numbered figure: the visualization, then "Figure 2.1 · what to notice".
 * The number is a link to the figure itself, so any chart can be shared or
 * cited as /memory#fig-2-1. Numbers are chapter.figure, the chapter being the
 * page's stop in the guide.
 */
export function Figure({ n, caption, children, className = '' }: { n: string; caption: ReactNode; children: ReactNode; className?: string }) {
  const id = `fig-${n.replace(/\./g, '-')}`
  const [copied, setCopied] = useState(false)
  const copy = (e: React.MouseEvent) => {
    // a plain click still jumps to the figure; the link also lands on the clipboard
    const url = `${window.location.origin}${window.location.pathname}#${id}`
    navigator.clipboard?.writeText(url).then(
      () => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1600)
      },
      () => {},
    )
    e.stopPropagation()
  }
  return (
    <figure id={id} className={`fig ${className}`}>
      {children}
      <figcaption className="fig__cap">
        <a href={`#${id}`} className="fig__n mono" onClick={copy} title="Link to this figure (copied to clipboard)">
          Figure {n}
          <span className="fig__copied" aria-live="polite">{copied ? 'link copied' : ''}</span>
        </a>
        <span className="fig__text">{caption}</span>
      </figcaption>
    </figure>
  )
}

/** The working behind a claim, folded away so the main text stays light. */
export function Derivation({ title = 'Show the derivation', children }: { title?: string; children: ReactNode }) {
  return (
    <details className="derive">
      <summary className="derive__sum mono">{title}</summary>
      <div className="derive__body">{children}</div>
    </details>
  )
}

/** One line of a derivation: the formula with its numbers, and what it means. */
export function Step({ eq, children }: { eq: ReactNode; children?: ReactNode }) {
  return (
    <div className="derive__step">
      <code className="derive__eq mono">{eq}</code>
      {children && <p>{children}</p>}
    </div>
  )
}

/** A numbered note in the text; the note itself lives in the page's Sources & notes box. */
export function Fn({ n }: { n: number }) {
  return (
    <sup className="fn">
      <a href={`#note-${n}`} id={`noteref-${n}`} aria-label={`Note ${n}`}>
        {n}
      </a>
    </sup>
  )
}
