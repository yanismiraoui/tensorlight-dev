import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import ModelFit, { FIT_DEFAULTS } from '../components/ModelFit'
import { useUrlParams } from '../lib/urlState'
import Sources from '../components/Sources'
import { LLMS } from '../data/llms'
import { kvBytesPerUser } from '../lib/llmfit'
import { fmtCompact } from '../lib/viz'
import '../styles/models.css'

const fmtB = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(b % 1000 ? 1 : 0)}T` : `${b}B`)
const fmtGB = (gb: number) =>
  gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : gb >= 10 ? `${Math.round(gb)} GB` : gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(gb * 1000)} MB`

// the catalog opens on the best-rated models (still in size order); the rest are one click away
const SHORT_LIST = 8
const BEST = new Set(
  [...LLMS]
    .sort((a, b) => (b.index ?? 0) - (a.index ?? 0))
    .slice(0, SHORT_LIST)
    .map((m) => m.id),
)

export default function ModelsPage() {
  const [q, setQ] = useUrlParams(FIT_DEFAULTS)
  // the prerendered page lists every model; in the browser, the best-rated few come first
  const [allModels, setAllModels] = useState(typeof window === 'undefined')
  const listed = allModels ? LLMS : LLMS.filter((m) => BEST.has(m.id))

  const pick = (id: string) => {
    setQ({ m: id })
    document.getElementById('fit')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageIntro eyebrow="Models × Hardware" title={<>What runs where, and how fast.</>}>
        Pick an open-weights model and see which chips can hold it, how many you need, how fast each user’s answer streams, how many users it
        serves at once and what the hardware costs, from a desk-side DGX Spark to a rack of Blackwells. Every number is a first-order estimate
        built from the model’s real architecture.
      </PageIntro>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The calculator</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Fit it, then <span className="neon" style={{ color: 'var(--cyan)' }}>feed</span> it.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Two questions decide everything. Does it fit? That’s the weights plus every user’s KV cache against memory capacity. How fast does
                it go? For decode, that’s mostly bytes moved per token against memory bandwidth. Quantization shrinks both; long contexts and many
                users grow the cache.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <ModelFit q={q} set={setQ} />
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Under the hood</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>How the estimate works.</h2>
          </Reveal>
        </div>
        <div className="howfit">
          <Reveal className="howfit__card panel ticks">
            <h3>Memory: will it fit?</h3>
            <p>
              <Gloss>Weights are parameters times bytes per parameter. The KV cache depends on the attention design, which we read from each
              model’s config.json.</Gloss>
            </p>
            <code className="howfit__eq mono">
              need = params × bits ÷ 8
              <br />+ users × KV per token × context
            </code>
            <p>
              Latent attention (MLA) caches one small vector per layer; sliding-window layers stop growing at their window; linear-attention and
              Mamba layers keep a fixed state. That’s why two 30B models can differ 9× in cache size. Datacenter GPUs group in powers of two up to
              one 8-GPU server, then by whole servers; desk-side machines go one card at a time.
            </p>
          </Reveal>
          <Reveal delay={0.05} className="howfit__card panel ticks">
            <h3>Speed: how fast per user?</h3>
            <p>
              <Gloss>Each decode step streams the active weights and every user’s KV cache through the chip once, and does 2 FLOPs per active
              parameter per user.</Gloss>
            </p>
            <code className="howfit__eq mono">
              step = max(bytes ÷ bandwidth,
              <br />
              FLOPs ÷ compute) + per-layer cost
            </code>
            <p>
              Mixture-of-experts models read only the active experts for one user, but a batch touches more experts, so we count the share of
              weights a batch of b tokens hits: 1 − (1 − active/total)<sup>b</sup>. Bandwidth adds up only across a fast link like NVLink;
              beyond it, servers pipeline for throughput, not speed.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="howfit__card panel ticks">
            <h3>Cost: what does a token cost?</h3>
            <p>
              <Gloss>Hardware prices are street or reported prices per chip or card. Rack-scale GPUs are the rack’s price ÷ 72, which includes its CPUs, switches and cooling; desk-side machines are the whole system.</Gloss>
            </p>
            <code className="howfit__eq mono">
              $/hour = price ÷ (3 years × 8,760 h)
              <br />+ watts × $0.15 per kWh
            </code>
            <p>
              Divide by tokens per hour at your number of users and you get $ per million tokens. One user wastes most of a big GPU; raise the
              users slider and watch the cost collapse until the KV cache runs out of room. Cloud rental prices are on the{' '}
              <Link to="/silicon" className="eco-link">
                Silicon
              </Link>{' '}
              page.
            </p>
          </Reveal>
        </div>
        <Reveal>
          <p className="compare__note mono">
            What the estimate leaves out: prefill time (the first token), attention FLOPs, speculative decoding (which can add 1.5–3× per user),
            engine overheads that vary by framework, and quality loss from quantization. See the{' '}
            <Link to="/inference" className="eco-link">
              serving playbook
            </Link>{' '}
            for what each technique changes.
          </p>
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The models</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>{LLMS.length} open-weights models, by size.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              The best-scoring open-weights releases on{' '}
              <a href="https://www.benchleader.com" className="eco-link" target="_blank" rel="noopener noreferrer">
                benchleader.com
              </a>
              , with architecture read from each model’s Hugging Face config. Select a name to load it into the calculator.
            </p>
          </Reveal>
        </div>
        <Reveal>
          <div className="catalog panel ticks">
            <table className="cards-sm">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col" className="num">
                    Params
                  </th>
                  <th scope="col" className="num">
                    Active
                  </th>
                  <th scope="col">Released as</th>
                  <th scope="col" className="num">
                    Context
                  </th>
                  <th scope="col" className="num">
                    KV · 1k tok (FP8)
                  </th>
                  <th scope="col">Attention</th>
                  <th scope="col" className="num">
                    Index
                  </th>
                </tr>
              </thead>
              <tbody>
                {listed.map((m) => (
                  <tr key={m.id}>
                    <th scope="row">
                      <button className="catalog__name" onClick={() => pick(m.id)}>
                        {m.name}
                      </button>
                      <span className="catalog__dev">
                        {m.developer} · {m.released.slice(0, 7)}
                      </span>
                    </th>
                    <td className="num" data-label="Params">{fmtB(m.totalB)}</td>
                    <td className="num" data-label="Active">{m.activeB < m.totalB ? fmtB(m.activeB) : 'dense'}</td>
                    <td data-label="Released as">
                      {m.native} <span className="catalog__dev">{fmtGB(m.ckptGB)}</span>
                    </td>
                    <td className="num" data-label="Context">{fmtCompact(m.maxContext)}</td>
                    <td className="num" data-label="KV · 1k tok">{fmtGB(kvBytesPerUser(m, 1000, 1) / 1e9)}</td>
                    <td data-label="Attention">
                      {m.attention}
                      {!m.kvExact && ' (estimated)'}
                    </td>
                    <td className="num" data-label="Index">{m.index != null ? m.index.toFixed(1) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="more-rows mono" onClick={() => setAllModels(!allModels)} aria-expanded={allModels}>
              {allModels ? `Show only the ${SHORT_LIST} best-rated` : `Showing the ${SHORT_LIST} best-rated · show all ${LLMS.length}`}
            </button>
          </div>
        </Reveal>
      </section>

      <Sources
        note="Model list, release dates and quality index from benchleader.com (refreshed 14 November 2026). Parameter counts are from each model card; checkpoint sizes, layer layouts and context windows from the Hugging Face repositories, checked 30 October and 14 November 2026. Throughput and cost figures are first-order estimates, not measurements: real engines differ by framework, batch shape and kernel support. KV-cache sizes marked estimated are our reading of a new architecture’s config (DeepSeek V4 and V4.1 compressed attention, MiniMax M3 sparse attention, Ling 3.0, Qwen3.8 Flash Next)."
        items={[
          { label: 'benchleader.com — open-weights model rankings', href: 'https://www.benchleader.com' },
          { label: 'Hugging Face model repositories (config.json, model cards)', href: 'https://huggingface.co/models' },
          { label: 'Pope et al. — Efficiently Scaling Transformer Inference (2022)', href: 'https://arxiv.org/abs/2211.05102' },
          { label: 'kipply — Transformer Inference Arithmetic', href: 'https://kipply.github.io/blog/transformer-inference-arithmetic/' },
          { label: 'JAX scaling book — Inference chapter', href: 'https://jax-ml.github.io/scaling-book/inference/' },
          { label: 'DeepSeek-V2 — Multi-head Latent Attention', href: 'https://arxiv.org/abs/2405.04434' },
        ]}
      />
    </>
  )
}
