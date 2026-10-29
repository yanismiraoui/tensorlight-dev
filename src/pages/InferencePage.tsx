import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import MemoryFit from '../components/MemoryFit'
import BatchingSim from '../components/BatchingSim'
import Sources from '../components/Sources'
import { TECHNIQUES } from '../data/inference'

const METRICS = [
  { k: 'TTFT', name: 'Time to first token', note: 'How long until the first word appears — set by the compute-bound prefill of your whole prompt.', accent: 'var(--cyan)' },
  { k: 'TPOT', name: 'Time per output token', note: 'The gap between each streamed token after the first — set by memory-bound decode.', accent: 'var(--magenta)' },
  { k: 'Throughput', name: 'Tokens / second', note: 'Total tokens the server emits across all users — raised by batching, at the cost of per-user latency.', accent: 'var(--violet)' },
]

export default function InferencePage() {
  return (
    <>
      <PageIntro eyebrow="Serving" title={<>Training is once. Inference is forever.</>}>
        A model is trained once but served billions of times, so most GPUs in the world are running
        inference, not training. The constraints flip: now it’s memory capacity and bandwidth — fitting
        the weights and the growing KV cache, then streaming them fast — that decide how many users one
        GPU can serve and what each token costs.
      </PageIntro>

      {/* latency vs throughput */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The serving trade-off</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Latency <span className="neon" style={{ color: 'var(--magenta)' }}>vs</span> throughput.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Serving is a balancing act between three numbers. Total response time ≈ TTFT + TPOT ×
                tokens. Bigger batches push throughput up and cost-per-token down — but make every
                individual user wait longer. Continuous batching exists to win both at once.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <div className="parallel-grid">
          {METRICS.map((m, i) => (
            <Reveal key={m.k} delay={0.04 * i} className="parallel-card panel ticks" style={{ ['--c' as string]: m.accent }}>
              <div className="parallel-card__head">
                <span className="parallel-card__titles">
                  <span className="parallel-card__name display">{m.k}</span>
                  <span className="mono parallel-card__tag">{m.name}</span>
                </span>
              </div>
              <p className="parallel-card__blurb">
                <Gloss>{m.note}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* batching economics */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Why batching wins</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              The <span className="neon" style={{ color: 'var(--lime)' }}>free lunch</span>, and where it ends.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Generating one token means streaming every weight of the model out of HBM. If one user is waiting,
                that whole read buys one token. If 64 users are waiting, the same read buys 64 tokens, and each user
                barely notices. That is why a serving cluster’s economics live on the curve below: moving right gives
                each user a faster reply, moving up gives the operator more tokens per GPU, and you cannot have both.
                The curve bends once every user’s KV cache, which nobody shares, starts to outweigh the weights.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <BatchingSim />
        </Reveal>
        <div className="notice">
          <div className="notice__item" style={{ ['--c' as string]: 'var(--magenta)' }}>
            <span className="notice__k mono">Try this</span>
            <p>Slide concurrent users from 1 upward on Llama 3.1 70B. Per-GPU output climbs by orders of magnitude while each user’s speed falls only a little at first.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--cyan)' }}>
            <span className="notice__k mono">Then this</span>
            <p>Push the context to 128k. The KV cache now dominates every step, the curve collapses, and memory fills with a handful of users. Long context is expensive for this reason.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--violet)' }}>
            <span className="notice__k mono">Compare</span>
            <p>Pick GPT-3 175B. Without grouped-query attention its KV cache is about 14× larger per token than Llama 3.1 70B’s, and the batch it can hold shrinks to match.</p>
          </div>
        </div>
      </section>

      {/* memory calculator */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The first question</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Will it <span className="neon" style={{ color: 'var(--cyan)' }}>fit</span>?
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Before speed comes capacity. Serving memory is the weights plus the KV cache — the
                stored keys and values for every token in every active sequence. Weights are fixed, but
                the KV cache grows with context length and concurrency, and it’s usually what forces you
                onto more GPUs. Notice how GQA and quantization change the picture, and how GPT-3’s
                multi-head attention blows the cache up.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <MemoryFit />
        </Reveal>
      </section>

      {/* techniques */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Going faster &amp; cheaper</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>The serving playbook.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                A handful of techniques do most of the work of turning a model that technically runs
                into one that’s economical to serve at scale. Most attack the same enemy: wasted memory
                and the bandwidth-bound decode step.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <div className="parallel-grid">
          {TECHNIQUES.map((t, i) => (
            <Reveal key={t.id} delay={0.04 * i} className="parallel-card panel ticks" style={{ ['--c' as string]: t.accent }}>
              <div className="parallel-card__head">
                <span className="parallel-card__idx mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="parallel-card__titles">
                  <span className="parallel-card__name display">{t.name}</span>
                  <span className="mono parallel-card__tag">{t.tag}</span>
                </span>
              </div>
              <p className="parallel-card__blurb">
                <Gloss>{t.blurb}</Gloss>
              </p>
              <dl className="parallel-card__rows">
                <div className="parallel-card__row">
                  <dt className="mono">◆ Payoff</dt>
                  <dd>{t.gain}</dd>
                </div>
              </dl>
            </Reveal>
          ))}
        </div>
      </section>

      <Sources
        note="Architecture figures are from the model technical reports; serving techniques and gains are from the cited papers and typical published benchmarks. Current as of June 2026."
        items={[
          { label: 'Kwon et al. — Efficient Memory Management with PagedAttention / vLLM (2023)', href: 'https://arxiv.org/abs/2309.06180' },
          { label: 'Leviathan et al. — Fast Inference via Speculative Decoding (2023)', href: 'https://arxiv.org/abs/2211.17192' },
          { label: 'Ainslie et al. — GQA: Grouped-Query Attention (2023)', href: 'https://arxiv.org/abs/2305.13245' },
          { label: 'Zhong et al. — DistServe: disaggregating prefill & decode (2024)', href: 'https://arxiv.org/abs/2401.09670' },
          { label: 'Dubey et al. — The Llama 3 Herd of Models (2024)', href: 'https://arxiv.org/abs/2407.21783' },
        ]}
      />
    </>
  )
}
