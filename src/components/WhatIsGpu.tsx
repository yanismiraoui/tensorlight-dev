import { Link } from 'react-router-dom'
import { Figure } from './Figure'
import { Reveal } from './Reveal'

export default function WhatIsGpu() {
  return (
    <section id="what" className="section">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">First principles</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            A GPU is a <span className="neon" style={{ color: 'var(--cyan)' }}>parallel</span> brain.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            A CPU has a handful of powerful cores that race through tasks one after another. A GPU
            takes the opposite bet: thousands of simpler cores doing the same operation across huge
            batches of data at once. Neural networks are mostly the same multiply-add repeated
            billions of times — which is exactly what a GPU was built to devour.
          </p>
        </Reveal>
      </div>

      <Figure
        n="0.1"
        caption="A CPU spends its silicon on a few big cores that race through branchy, one-after-another work. A GPU spends it on thousands of small ones that all run the same instruction on different data, which is exactly the shape of a matrix multiply."
      >
        <div className="cpu-gpu">
          <Reveal className="cpu-gpu__card" delay={0.05}>
            <div className="panel ticks cpu-gpu__inner">
              <header className="cpu-gpu__title">
                <span className="chip">CPU</span>
                <span className="mono cpu-gpu__count">8–288 cores</span>
              </header>
              <div className="core-grid core-grid--cpu" aria-hidden>
                {Array.from({ length: 8 }).map((_, i) => (
                  <span key={i} className="core core--big" style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </div>
              <p className="cpu-gpu__desc">
                Few, fast, flexible. Brilliant at branchy, sequential logic — running an OS, a database,
                your browser. Latency-optimized.
              </p>
            </div>
          </Reveal>

          <Reveal className="cpu-gpu__card" delay={0.15}>
            <div className="panel ticks cpu-gpu__inner cpu-gpu__inner--gpu">
              <header className="cpu-gpu__title">
                <span className="chip" style={{ color: 'var(--magenta)', borderColor: 'var(--magenta)' }}>
                  GPU
                </span>
                <span className="mono cpu-gpu__count">10,000+ cores</span>
              </header>
              <div className="core-grid core-grid--gpu" aria-hidden>
                {Array.from({ length: 144 }).map((_, i) => (
                  <span key={i} className="core core--small" style={{ animationDelay: `${(i % 24) * 0.03}s` }} />
                ))}
              </div>
              <p className="cpu-gpu__desc">
                Thousands, simpler, in lockstep. Built to run one instruction across mountains of data —
                matrix math, pixels, tokens. Throughput-optimized.
              </p>
            </div>
          </Reveal>
        </div>
      </Figure>

      <div className="why-grid">
        {[
          { k: 'Parallelism', v: 'In lockstep', d: 'Every core runs the same instruction on a different piece of data, so thousands of them need only one set of orders.', to: '/anatomy', go: 'Inside the chip' },
          { k: 'Arithmetic', v: 'Matrices', d: 'A neural network is mostly matrix multiplication. Tensor cores are circuits that do nothing else.', to: '/#matmul', go: 'Watch one multiply' },
          { k: 'Bottleneck', v: 'Memory', d: 'The cores finish faster than memory can feed them. How fast bytes arrive sets the speed, which is why the guide keeps coming back to it.', to: '/memory', go: 'The memory wall' },
          { k: 'Scale unit', v: 'The rack', d: 'One chip is never enough, so dozens are wired together tightly enough to behave like a single large one.', to: '/scaling', go: 'Scaling out' },
        ].map((c, i) => (
          <Reveal key={c.k} delay={0.05 * i} className="why-card panel ticks">
            <span className="mono why-card__k">{c.k}</span>
            <span className="why-card__v">{c.v}</span>
            <p className="why-card__d">{c.d}</p>
            <Link to={c.to} className="why-card__go mono">
              {c.go} →
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
