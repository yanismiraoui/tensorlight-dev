import { motion } from 'framer-motion'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import Sources from '../components/Sources'
import { Gloss } from '../components/Gloss'
import HbmExplorer from '../components/HbmExplorer'
import TryThis from '../components/TryThis'
import Roofline, { RidgeBars } from '../components/Roofline'
import { HBM_GENS, HBM_MAKERS, HBM_FACTS, HBM_LAYERS, WALL } from '../data/hbm'

const MAX_BW = 2.4 // HBM4 per-stack TB/s, used to scale bars

// the prerendered page has no animation, so its bars are drawn at full length
const SSR = typeof window === 'undefined'

export default function MemoryPage() {
  return (
    <>
      <PageIntro eyebrow="HBM — High Bandwidth Memory" title={<>The wall is memory.</>}>
        Modern AI is rarely starved of math — it’s starved of <em>bandwidth</em>. Every token a model
        generates must stream its weights past the cores. HBM answers with a radical idea: stack the
        DRAM vertically, sit it next to the GPU, and talk over a bus a thousand bits wide.
      </PageIntro>

      {/* hero: 3D stack + facts */}
      <section className="section">
        <HbmExplorer />
        <TryThis
          items={[
            { k: 'Try this', text: 'Step from HBM2 to HBM4 and count the bright lines. Each one is 64 bits of bus, and the pulses on them speed up with the pin rate. Bandwidth is those two numbers multiplied.' },
            { k: 'Then this', text: 'Drag the slider to APART. The vertical lines are TSVs: holes drilled through every die, so data drops straight down the stack instead of out to an edge.' },
            { k: 'Why it matters', text: 'Watch “Read every byte once”. It barely moved from 2016 to 2024, because capacity grew as fast as bandwidth, and only HBM4 has cut it. That fixed toll is paid on every token.' },
          ]}
        />
        <div className="hbm-hero__facts hbm-hero__facts--row">
          {HBM_FACTS.map((f, i) => (
            <Reveal key={f.k} delay={0.05 * i} className="hbm-fact panel ticks">
              <span className="mono hbm-fact__k">{f.k}</span>
              <p className="hbm-fact__v">{f.v}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* anatomy of a stack */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Anatomy of a stack</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Built upward, not outward.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              A planar DRAM chip can only be so wide. HBM goes vertical: thin the dies, stack them, and
              drill thousands of copper vias straight through — then sit the tower on a silicon
              interposer millimetres from the GPU.
            </p>
          </Reveal>
        </div>
        <div className="hbm-stackdiagram">
          {HBM_LAYERS.map((l, i) => (
            <Reveal key={l.name} delay={0.04 * i} className="hbm-layer panel ticks">
              <span className="mono hbm-layer__idx">{String(i + 1).padStart(2, '0')}</span>
              <span className="hbm-layer__name">{l.name}</span>
              <span className="hbm-layer__note">{l.note}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* generations */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Generations</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>HBM2 → HBM4</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Each generation pushes per-pin speed and stack height. The leap that matters most for AI:
              HBM3E nearly quintupled per-stack bandwidth over HBM2, and HBM4 doubles the interface
              width itself.
            </p>
          </Reveal>
        </div>

        <div className="hbm-gens">
          {HBM_GENS.map((g, i) => (
            <Reveal key={g.name} delay={0.05 * i} className="hbm-gen panel ticks" >
              <div className="hbm-gen__top" style={{ ['--c' as string]: g.accent }}>
                <span className="hbm-gen__name display">{g.name}</span>
                <span className="mono hbm-gen__year">{g.year}</span>
              </div>
              <div className="hbm-gen__bw">
                <div className="bar__track">
                  <motion.span
                    className="bar__fill"
                    style={{ background: g.accent, boxShadow: `0 0 12px ${g.accent}` }}
                    initial={{ width: SSR ? `${(g.perStackTBs / MAX_BW) * 100}%` : 0 }}
                    whileInView={{ width: `${(g.perStackTBs / MAX_BW) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="mono hbm-gen__bwval" style={{ color: g.accent }}>
                  {g.perStack}
                </span>
              </div>
              <dl className="hbm-gen__specs mono">
                <div><dt>Pin speed</dt><dd>{g.pin}</dd></div>
                <div><dt>Bus / stack</dt><dd>{g.bus}</dd></div>
                <div><dt>Max / stack</dt><dd>{g.maxStack}</dd></div>
                <div><dt>Seen in</dt><dd>{g.used}</dd></div>
              </dl>
            </Reveal>
          ))}
        </div>
      </section>

      {/* the memory wall */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The memory wall</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Compute outran bandwidth.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Since 2016, peak low-precision compute has grown roughly <strong>1000×</strong> while
              memory bandwidth grew only ~26–32× and capacity ~18–27×. The cores can multiply far faster than
              the memory can feed them — so for LLM inference, where every token streams the weights,
              the chip spends much of its time <em>waiting on memory</em>. That gap is the memory wall,
              and it’s why each new generation leans so hard on HBM.
            </p>
          </Reveal>
        </div>
        <div className="wall">
          {WALL.map((w, i) => (
            <Reveal key={w.label} delay={0.06 * i} className="wall-row">
              <span className="wall-row__label mono">{w.label}</span>
              <div className="bar__track wall-row__track">
                <motion.span
                  className="bar__fill"
                  style={{ background: i === 0 ? 'var(--cyan)' : 'var(--magenta)', boxShadow: `0 0 12px ${i === 0 ? 'var(--cyan)' : 'var(--magenta)'}` }}
                  initial={{ width: SSR ? `${w.frac * 100}%` : 0 }}
                  whileInView={{ width: `${w.frac * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <span className="wall-row__mult mono">{w.mult}</span>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="compare__note mono">* P100 (2016) → 2026 flagships (Rubin, MI455X), bars on a log scale. Compute is dense FP8; counting FP4 would roughly double it. The point is the gap, not the exact figures.</p>
        </Reveal>
        <Reveal delay={0.05}>
          <p className="ridge__lede">
            <Gloss>
              The same gap fits in a single number per chip: peak FLOPs divided by bandwidth. It is how many
              operations a kernel must perform on every byte it pulls from HBM before the cores, rather than
              memory, become the limit. A P100 needed about 29. An H100 needs about 295.
            </Gloss>
          </p>
          <RidgeBars />
        </Reveal>
      </section>

      {/* makers */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The big three</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Who makes it.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              HBM is built at volume by just three companies — which is exactly why it’s one of the AI build-out’s
              tightest supply constraints.
            </p>
          </Reveal>
        </div>
        <div className="hbm-makers">
          {HBM_MAKERS.map((m, i) => (
            <Reveal key={m.name} delay={0.05 * i} className="hbm-maker panel ticks">
              <div className="hbm-maker__head">
                <span className="hbm-maker__name display">{m.name}</span>
                <span className="chip mono">{m.ticker}</span>
              </div>
              <p>{m.note}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* why inference is memory-bound */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The wall in practice</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Why generation is memory-bound.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                The roofline model says a kernel is capped by either compute or memory bandwidth,
                depending on its arithmetic intensity — the FLOPs it does per byte it reads. Below the
                ridge, throughput rises in a straight line with intensity because the chip is waiting on
                memory. Past it, the line goes flat at peak compute. LLM inference splits cleanly along that
                line: the two phases live on opposite sides of the roof.
              </Gloss>
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.12}>
          <Roofline />
        </Reveal>

        <div className="notice">
          <div className="notice__item" style={{ ['--c' as string]: 'var(--magenta)' }}>
            <span className="notice__k mono">Try this</span>
            <p>Drag the decode batch from 1 to 512 on the H100. Throughput climbs almost linearly with users, for free, until the dot hits the ridge.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--cyan)' }}>
            <span className="notice__k mono">Then this</span>
            <p>Switch from H100 to H200. The peak is identical, but 43% more bandwidth lifts the whole memory-bound slope, and every point on it. That is the whole case for HBM3e.</p>
          </div>
          <div className="notice__item" style={{ ['--c' as string]: 'var(--violet)' }}>
            <span className="notice__k mono">Why it matters</span>
            <p>A single user chatting with a 70B model keeps well under 1% of its GPUs’ math busy. Serving economics is mostly the art of sharing each weight read across more tokens.</p>
          </div>
        </div>

        <div className="parallel-grid">
          <Reveal className="parallel-card panel ticks" style={{ ['--c' as string]: 'var(--cyan)' }}>
            <div className="parallel-card__head">
              <span className="parallel-card__titles">
                <span className="parallel-card__name display">Prefill</span>
                <span className="mono parallel-card__tag">Compute-bound</span>
              </span>
            </div>
            <p className="parallel-card__blurb">
              <Gloss>
                Reading the prompt, the model crunches every token in parallel — lots of math per byte
                of weights loaded, so the Tensor Cores are the limit. This phase builds the KV cache.
              </Gloss>
            </p>
          </Reveal>
          <Reveal delay={0.05} className="parallel-card panel ticks" style={{ ['--c' as string]: 'var(--magenta)' }}>
            <div className="parallel-card__head">
              <span className="parallel-card__titles">
                <span className="parallel-card__name display">Decode</span>
                <span className="mono parallel-card__tag">Memory-bound</span>
              </span>
            </div>
            <p className="parallel-card__blurb">
              <Gloss>
                Generating one token at a time, the GPU must stream the entire model’s weights and the
                growing KV cache from HBM for each single token — almost no reuse, so bandwidth, not
                FLOPs, sets the speed. This is why the H200’s extra bandwidth matters more than its
                (identical) compute, and why FlashAttention’s whole trick is avoiding HBM traffic.
              </Gloss>
            </p>
          </Reveal>
        </div>
      </section>

      <Sources
        note="HBM generation figures are per-stack peak numbers from the JEDEC specifications and maker datasheets; real-world bandwidth depends on the number of stacks per GPU. Current as of November 2026."
        items={[
          { label: 'JEDEC HBM3 / HBM3E / HBM4 standards', href: 'https://www.jedec.org/standards-documents/docs/jesd238a' },
          { label: 'SK hynix, Micron & Samsung HBM product briefs' },
          { label: 'NVIDIA H200 & AMD MI325X memory specifications' },
          { label: 'Dao et al. — FlashAttention: IO-aware exact attention (2022)', href: 'https://arxiv.org/abs/2205.14135' },
          { label: 'Yuan et al. — LLM Inference Unveiled: a roofline analysis (2024)', href: 'https://arxiv.org/abs/2402.16363' },
        ]}
      />
    </>
  )
}
