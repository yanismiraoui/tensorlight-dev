import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { isBooting } from '../lib/boot'

const HeroScene = lazy(() => import('./HeroScene'))

export default function Hero() {
  // the entrance plays when you navigate here; on first load the prerendered words are already up
  const enter = typeof window !== 'undefined' && !isBooting()
  return (
    <header id="top" className={`hero ${enter ? 'hero--enter' : ''}`}>
      {/* full-bleed 3D view behind the headline */}
      <Suspense fallback={<div className="hero__view" />}>
        <HeroScene />
      </Suspense>

      <div className="hero__scrim" />

      <div className="hero__copy">
        <span className="eyebrow">A field guide to AI hardware</span>

        <h1 className="hero__title">
          <span className="glitch-line">TENSORLIGHT</span>
          {/* read as "TENSORLIGHT: how the chips…" by search engines and screen readers */}
          <span className="sr-only">: </span>
          <span className="hero__title-sub">how the chips behind AI actually work</span>
        </h1>

        <p className="hero__lede">
          Every AI model runs on a few square centimetres of silicon doing one thing: multiplying matrices. This guide
          takes that chip apart, then follows it up to the rack and the datacenter.
        </p>

        <p className="hero__thesis">
          <span className="hero__thesis-k mono">The one idea</span>
          The limit is rarely the math. It is how fast <em>memory</em> can feed it.
        </p>

        <div className="hero__cta">
          <a className="btn btn--solid" href="#what">
            Start with the basics ↓
          </a>
          <Link className="btn btn--ghost" to="/#explore">
            See the route
          </Link>
          <span className="hero__hint mono">drag the chip to inspect</span>
        </div>
      </div>

      <div className="hero__scroll mono">SCROLL</div>
    </header>
  )
}
