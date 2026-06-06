import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import ComputeEstimator from '../components/ComputeEstimator'
import Sources from '../components/Sources'
import { PARALLELISM, FABRICS } from '../data/scaling'

export default function ScalingPage() {
  return (
    <>
      <PageIntro eyebrow="Scale" title={<>One model, thousands of GPUs.</>}>
        A single accelerator is only half the story. A frontier model is trained across tens of
        thousands of GPUs wired to behave like one enormous machine — and getting them to cooperate
        efficiently is its own discipline. Here’s how the work is split, how the chips talk, and how
        much compute it actually takes.
      </PageIntro>

      {/* scaling laws + estimator */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The arithmetic of training</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              How much <span className="neon" style={{ color: 'var(--cyan)' }}>compute</span>?
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Training compute follows a simple rule of thumb: about 6 floating-point operations per
                parameter per token, or C ≈ 6·N·D. The Chinchilla scaling laws showed most early models
                were badly undertrained — for a fixed compute budget, the sweet spot is roughly 20
                training tokens per parameter. Drag the sliders to feel the scale.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <ComputeEstimator />
        </Reveal>
      </section>

      {/* parallelism */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Splitting the work</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Four axes of parallelism.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                No model of interesting size fits on one GPU, so the work is cut along several axes at
                once. Real frontier runs combine data, tensor and pipeline parallelism — “3D
                parallelism” — and add expert parallelism for Mixture-of-Experts models. Each axis
                trades memory for a different communication bill.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <div className="parallel-grid">
          {PARALLELISM.map((p, i) => (
            <Reveal key={p.id} delay={0.04 * i} className="parallel-card panel ticks" style={{ ['--c' as string]: p.accent }}>
              <div className="parallel-card__head">
                <span className="parallel-card__idx mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="parallel-card__titles">
                  <span className="parallel-card__name display">{p.name}</span>
                  <span className="mono parallel-card__tag">{p.tag}</span>
                </span>
              </div>
              <p className="parallel-card__blurb">
                <Gloss>{p.blurb}</Gloss>
              </p>
              <dl className="parallel-card__rows">
                <div className="parallel-card__row">
                  <dt className="mono">⊟ Splits</dt>
                  <dd>
                    <Gloss>{p.splits}</Gloss>
                  </dd>
                </div>
                <div className="parallel-card__row">
                  <dt className="mono">⇄ Communicates</dt>
                  <dd>
                    <Gloss>{p.communicates}</Gloss>
                  </dd>
                </div>
                <div className="parallel-card__row">
                  <dt className="mono">◷ When</dt>
                  <dd>{p.when}</dd>
                </div>
              </dl>
            </Reveal>
          ))}
        </div>
      </section>

      {/* interconnect */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Talking across GPUs</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Two <span className="neon" style={{ color: 'var(--magenta)' }}>fabrics</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Every training step ends in an all-reduce — each GPU sums its gradients with everyone
                else’s. Libraries like NCCL do it as a ring: a reduce-scatter then an all-gather, so
                each GPU moves only a fraction of the data instead of shipping everything to one place.
                Whether that all-reduce is fast depends on two very different networks.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <div className="fabric-grid">
          {FABRICS.map((f, i) => (
            <Reveal key={f.id} delay={0.05 * i} className="fabric-card panel ticks">
              <div className="fabric-card__head" style={{ ['--c' as string]: f.accent }}>
                <span className="fabric-card__name display">{f.name}</span>
                <span className="mono fabric-card__scope">{f.scope}</span>
              </div>
              <div className="fabric-card__bw mono" style={{ color: f.accent }}>
                {f.bw}
              </div>
              <div className="fabric-card__tech mono">{f.tech}</div>
              <p className="fabric-card__role">
                <Gloss>{f.role}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MFU */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The efficiency tax</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>You never get peak.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Multiply the cluster’s headline TFLOPS by its GPU count and you get a number no real
                run ever hits. Model FLOPs Utilization (MFU) — coined in Google’s PaLM paper — measures
                the fraction of peak you actually sustain after communication stalls, pipeline bubbles,
                and memory-bound layers take their cut. A sustained 40–50% is considered good; Meta
                reported 38–43% MFU training Llama 3.1 across 16,000 H100s. The whole craft of
                distributed training is clawing that number upward.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.12}>
          <div className="mfu-bar panel ticks">
            <div className="mfu-bar__track">
              <div className="mfu-bar__fill" style={{ width: '43%' }}>
                <span className="mfu-bar__label mono">~40–50% MFU realised</span>
              </div>
            </div>
            <div className="mfu-bar__scale mono">
              <span>0%</span>
              <span>theoretical peak FLOPs →</span>
              <span>100%</span>
            </div>
          </div>
        </Reveal>
      </section>

      <Sources
        note="An overview of standard techniques and rules of thumb in large-model training, current as of June 2026. Figures (MFU, token ratios) are typical published values; specific runs vary."
        items={[
          { label: 'Hoffmann et al. — Training Compute-Optimal LLMs (Chinchilla, 2022)', href: 'https://arxiv.org/abs/2203.15556' },
          { label: 'Shoeybi et al. — Megatron-LM: tensor-parallel training (2019)', href: 'https://arxiv.org/abs/1909.08053' },
          { label: 'Rajbhandari et al. — ZeRO memory optimizations (2019)', href: 'https://arxiv.org/abs/1910.02054' },
          { label: 'Fedus et al. — Switch Transformer / sparse MoE (2021)', href: 'https://arxiv.org/abs/2101.03961' },
          { label: 'Chowdhery et al. — PaLM, which introduced MFU (2022)', href: 'https://arxiv.org/abs/2204.02311' },
        ]}
      />
    </>
  )
}
