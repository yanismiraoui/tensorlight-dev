import { Reveal } from './Reveal'

export default function WhatIsGpu() {
  return (
    <section id="what" className="section">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">01 — First principles</span>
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

      <div className="cpu-gpu">
        <Reveal className="cpu-gpu__card" delay={0.05}>
          <div className="panel ticks cpu-gpu__inner">
            <header className="cpu-gpu__title">
              <span className="chip">CPU</span>
              <span className="mono cpu-gpu__count">8–64 cores</span>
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

      <div className="why-grid">
        {[
          { k: 'Parallelism', v: 'SIMT', d: 'One instruction, thousands of threads. The whole machine moves together.' },
          { k: 'Arithmetic', v: 'Matrices', d: 'Transformers are matrix multiplies. Tensor cores do them natively.' },
          { k: 'Bottleneck', v: 'Memory', d: 'Feeding the cores is the hard part — hence terabytes/sec of HBM.' },
          { k: 'Scale unit', v: 'The rack', d: 'GPUs are wired into one fabric so a cluster trains as a single brain.' },
        ].map((c, i) => (
          <Reveal key={c.k} delay={0.05 * i} className="why-card panel ticks">
            <span className="mono why-card__k">{c.k}</span>
            <span className="why-card__v">{c.v}</span>
            <p className="why-card__d">{c.d}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
