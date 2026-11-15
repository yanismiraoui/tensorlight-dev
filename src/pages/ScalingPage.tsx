import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import ComputeEstimator from '../components/ComputeEstimator'
import ParallelismPlanner from '../components/ParallelismPlanner'
import PipelineBubble from '../components/PipelineBubble'
import RingAllReduce from '../components/RingAllReduce'
import RackExplorer from '../components/RackExplorer'
import TryThis from '../components/TryThis'
import Sources from '../components/Sources'
import { Figure, Derivation, Step, Fn } from '../components/Figure'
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

      {/* the building block: one NVL72 rack */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The building block</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              72 GPUs, <span className="neon" style={{ color: 'var(--cyan)' }}>one</span> machine.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Clusters are built from racks now, not servers. In a GB200 NVL72, NVLink switches wire 72 GPUs so tightly
                that software can treat the rack as one giant GPU, and it takes copper, liquid cooling and a 120 kW power
                feed to hold it together. Pick a layer to see how.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <Figure
            n="4.1"
            caption="The GB200 NVL72: 72 GPUs that software treats as one. Pick a layer to light it up, then push the load and watch power, compute, NVLink traffic and coolant temperature rise together."
          >
            <RackExplorer />
          </Figure>
        </Reveal>
        <TryThis
          items={[
            { k: 'Try this', text: 'Drag the load from IDLE to FULL. Draw climbs to 120 kW and the coolant comes out hotter: every watt that goes in leaves as heat, about 85% of it carried off by the liquid loop.' },
            { k: 'Then this', text: 'Pick NVLink spine. More than 5,000 copper cables run up the back so that any GPU can reach any other at 1.8 TB/s (900 GB/s each way), with no optics in between.' },
            { k: 'Why it matters', text: 'One GPU reads its own memory at 8 TB/s but sends to its neighbours at 0.9. The rack is built to keep that gap small, because past one chip the wiring is the speed limit.' },
          ]}
        />
      </section>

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
          <Figure
            n="4.2"
            caption="Training compute is about 6 × parameters × training tokens, divided by what the cluster actually sustains. Change the model, the data or the cluster and watch the run time move."
          >
            <ComputeEstimator />
          </Figure>
        </Reveal>
        <Derivation>
          <Step eq="FLOPs ≈ 6 × N × D">2 FLOPs per parameter per token forward, about 4 backward.</Step>
          <Step eq="70B parameters × 1.4T tokens × 6 ≈ 5.9 × 10²³ FLOPs">Chinchilla’s ratio: about 20 training tokens per parameter.</Step>
          <Step eq="1,000 H100s × 989 TFLOPS × 40% MFU ≈ 4.0 × 10¹⁷ FLOP/s → 5.9 × 10²³ ÷ 4.0 × 10¹⁷ ≈ 1.5 × 10⁶ s ≈ 17 days" />
        </Derivation>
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

      {/* planner */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Put it together</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Plan a <span className="neon" style={{ color: 'var(--violet)' }}>3D</span> layout.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Training a model takes far more memory than serving it. Adam keeps a 32-bit master copy of every
                weight plus two running averages, so each parameter costs about 16 bytes before a single activation is
                stored. A 70B model needs over a terabyte. Pick the degrees below and watch where that terabyte lands:
                tensor and pipeline parallelism cut what each GPU holds, data parallelism multiplies it, and ZeRO claws
                the copies back.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <Figure
            n="4.3"
            caption="Split one model across GPUs four ways at once. Each split shrinks the memory every GPU must hold and adds its own kind of traffic, which decides where in the cluster it can run."
          >
            <ParallelismPlanner />
          </Figure>
        </Reveal>
        <div className="notice">
          <div className="notice__item" style={{ ['--c' as string]: 'var(--magenta)' }}>
            <span className="notice__k mono">Try this</span>
            <p>Pick Llama 3.1 70B with everything at 1. One GPU would need over a terabyte. Now raise tensor parallelism to 8 and pipeline to 4.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--cyan)' }}>
            <span className="notice__k mono">Then this</span>
            <p>Raise data parallelism with ZeRO off. Memory per GPU does not move, because every replica is a full copy. Turn on ZeRO-3 and it falls with every replica you add.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--violet)' }}>
            <span className="notice__k mono">In practice</span>
            <p>Meta trained Llama 3.1 405B with tensor parallelism 8 inside each server, pipeline 16 across servers, and data parallelism over the rest of 16,384 H100s.</p>
          </div>
        </div>
      </section>

      {/* pipeline bubble */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The cost of an assembly line</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Mind the bubble.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Pipeline parallelism hands each GPU a block of layers, so a batch has to flow through them in order.
                Splitting the batch into micro-batches lets stages work at the same time, but the line still has to fill
                up and drain every step. Those diagonal gaps are GPUs that are powered, paid for and doing nothing.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <Figure
            n="4.4"
            caption="A pipeline schedule, time running left to right. The empty slots are the bubble: (stages − 1) ÷ (micro-batches + stages − 1) of the time. More micro-batches shrink it toward zero."
          >
            <PipelineBubble />
          </Figure>
        </Reveal>
        <TryThis
          items={[
            { k: 'Try this', text: 'Set micro-batches to 1. With four stages, three of every four GPU-slots are empty: the line fills and drains for one batch.' },
            { k: 'Then this', text: 'Raise micro-batches to 16. The gaps at the corners stay the same size, but they are now a small share of a much longer step.' },
            { k: 'The catch', text: 'Add stages and the bubble grows back. Every micro-batch in flight also holds its activations in memory until the backward pass reaches it.' },
          ]}
        />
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

        <Reveal delay={0.12}>
          <Figure
            n="4.5"
            caption="A ring all-reduce in two phases, reduce-scatter then all-gather. Each GPU sends 2(N − 1)/N of the data in total, so its traffic barely grows as the ring gets longer; only the number of steps does."
          >
            <RingAllReduce />
          </Figure>
        </Reveal>
        <TryThis
          items={[
            { k: 'Try this', text: 'Step through one pass. In the first phase every GPU hands a chunk to its neighbour and adds what arrives; in the second the finished sums travel round the ring.' },
            { k: 'Then this', text: 'Add GPUs and watch “Sent per GPU”. It creeps toward twice the gradient size and stops: a ring never ships everything to one place.' },
            { k: 'Why it matters', text: 'Every link in the ring carries traffic at the same time, so the slowest link sets the pace of the whole step. That is why the fabric below matters.' },
          ]}
        />

        <div className="fabric-grid" style={{ marginTop: '1rem' }}>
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
                reported 38–43% MFU training Llama 3.1 405B on 8,000 to 16,000 H100s. The whole craft of
                distributed training is clawing that number upward.
              </Gloss>
              <Fn n={1} />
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
        notes={[
          {
            text: 'Llama 3 paper, Table 4: 43% MFU on 8,192 H100s, 41% on 16,384, and 38% on 16,384 with context parallelism for long sequences.',
            href: 'https://arxiv.org/abs/2407.21783',
          },
        ]}
        note="An overview of standard techniques and rules of thumb in large-model training, current as of November 2026. Figures (MFU, token ratios) are typical published values; specific runs vary."
        items={[
          { label: 'Hoffmann et al. — Training Compute-Optimal LLMs (Chinchilla, 2022)', href: 'https://arxiv.org/abs/2203.15556' },
          { label: 'Shoeybi et al. — Megatron-LM: tensor-parallel training (2019)', href: 'https://arxiv.org/abs/1909.08053' },
          { label: 'Rajbhandari et al. — ZeRO memory optimizations (2019)', href: 'https://arxiv.org/abs/1910.02054' },
          { label: 'Fedus et al. — Switch Transformer / sparse MoE (2021)', href: 'https://arxiv.org/abs/2101.03961' },
          { label: 'Chowdhery et al. — PaLM, which introduced MFU (2022)', href: 'https://arxiv.org/abs/2204.02311' },
          { label: 'NVIDIA — GB200 NVL72 specifications', href: 'https://www.nvidia.com/en-us/data-center/gb200-nvl72/' },
          { label: 'NVIDIA — GB200 NVL72 rack design contributed to OCP', href: 'https://developer.nvidia.com/blog/nvidia-contributes-nvidia-gb200-nvl72-designs-to-open-compute-project' },
          { label: 'ServeTheHome — this is the NVIDIA DGX GB200 NVL72', href: 'https://www.servethehome.com/this-is-the-nvidia-dgx-gb200-nvl72/' },
        ]}
      />
    </>
  )
}
