import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import MemoryFit from '../components/MemoryFit'
import BatchingSim from '../components/BatchingSim'
import Sources from '../components/Sources'
import ServingPlaybook from '../components/ServingPlaybook'
import { Figure, Derivation, Step } from '../components/Figure'

const METRICS = [
  { k: 'TTFT', name: 'Time to first token', note: 'How long until the first word appears — set by the compute-bound prefill of your whole prompt.', accent: 'var(--cyan)' },
  { k: 'TPOT', name: 'Time per output token', note: 'The gap between each streamed token after the first — set by memory-bound decode.', accent: 'var(--magenta)' },
  { k: 'Throughput', name: 'Tokens / second', note: 'Total tokens the server emits across all users — raised by batching, at the cost of per-user latency.', accent: 'var(--violet)' },
]

export default function InferencePage() {
  return (
    <>
      <PageIntro eyebrow="Serving" title={<>Training is once. Inference is forever.</>}>
        A model is trained once but served billions of times, so a growing share of the world’s GPUs
        run inference, not training. The constraints flip: now it’s memory capacity and bandwidth — fitting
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
                Generating one token means streaming every weight of a dense model out of HBM (a mixture-of-experts model reads only the experts it picks). If one user is waiting,
                that whole read buys one token. If 64 users are waiting, the same read buys 64 tokens, and each user
                barely notices. That is why a serving cluster’s economics live on the curve below: moving right gives
                each user a faster reply, moving up gives the operator more tokens per GPU, and you cannot have both.
                The curve bends once every user’s KV cache, which nobody shares, starts to outweigh the weights.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <Figure
            n="3.1"
            caption="One point per batch size. Batch 1 sits bottom right: the fastest answer for one user, the least work per GPU. Adding users climbs almost straight up at first, because they share every weight read, then bends left once KV-cache reads or compute take over."
          >
            <BatchingSim />
          </Figure>
        </Reveal>
        <Derivation>
          <Step eq="one user, one token: time ≈ weight bytes ÷ usable bandwidth">Every weight is read once per decode step, whoever asked for it.</Step>
          <Step eq="Llama 3.1 70B in FP8 on one H100: 70 GB ÷ (3.35 TB/s × 0.8) ≈ 26 ms → about 38 tokens/s">
            The 0.8 is the share of peak bandwidth a well-tuned kernel reaches.
          </Step>
          <Step eq="b users: the same weight read serves b tokens → throughput rises almost b-fold">
            Until each user’s own KV-cache bytes, or the 2 FLOPs per parameter per user, catch up with the weight read. Here that takes a
            second GPU first: 70 GB of weights leave almost no room for anyone’s cache on one 80 GB H100.
          </Step>
        </Derivation>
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
          <Figure
            n="3.2"
            caption="The weights and every user’s KV cache, drawn against the GPUs’ memory. Raise the context or the number of conversations: past a point the cache, not the model, decides how many GPUs you need."
          >
            <MemoryFit />
          </Figure>
        </Reveal>
        <Derivation>
          <Step eq="KV per token = 2 (K and V) × layers × KV heads × head dim × bytes">Every layer keeps a key and a value vector per KV head for every token in the conversation.</Step>
          <Step eq="Llama 3.1 70B, BF16: 2 × 80 × 8 × 128 × 2 B = 327,680 B ≈ 0.33 MB per token">
            Grouped-query attention keeps 8 KV heads instead of 64; plain multi-head attention would need 8× more.
          </Step>
          <Step eq="8 conversations × 8,192 tokens × 0.33 MB ≈ 21.5 GB">About 60% of the model’s 4-bit weights (35 GB), from just eight conversations.</Step>
        </Derivation>
      </section>

      {/* techniques */}
      <ServingPlaybook />

      <Sources
        note="Architecture figures are from the model technical reports; serving-technique gains are the figures each cited paper reports against its own baseline. Playbook reviewed November 2026."
        items={[
          { label: 'Kwon et al. — Efficient Memory Management with PagedAttention / vLLM (2023)', href: 'https://arxiv.org/abs/2309.06180' },
          { label: 'Leviathan et al. — Fast Inference via Speculative Decoding (2023)', href: 'https://arxiv.org/abs/2211.17192' },
          { label: 'Ainslie et al. — GQA: Grouped-Query Attention (2023)', href: 'https://arxiv.org/abs/2305.13245' },
          { label: 'Zhong et al. — DistServe: disaggregating prefill & decode (2024)', href: 'https://arxiv.org/abs/2401.09670' },
          { label: 'Dubey et al. — The Llama 3 Herd of Models (2024)', href: 'https://arxiv.org/abs/2407.21783' },
          { label: 'Yu et al. — Orca: iteration-level scheduling (OSDI 2022)', href: 'https://www.usenix.org/conference/osdi22/presentation/yu' },
          { label: 'Agrawal et al. — Sarathi-Serve: chunked prefills (OSDI 2024)', href: 'https://www.usenix.org/system/files/osdi24-agrawal.pdf' },
          { label: 'Zheng et al. — SGLang and RadixAttention (2024)', href: 'https://arxiv.org/html/2312.07104' },
          { label: 'DeepSeek-AI — DeepSeek-V2: multi-head latent attention (2024)', href: 'https://arxiv.org/abs/2405.04434' },
          { label: 'Dao et al. — FlashAttention, FlashAttention-2 and -3 (2022–2024)', href: 'https://arxiv.org/abs/2407.08608' },
          { label: 'Frantar et al. — GPTQ (2022); Lin et al. — AWQ (2024); Xiao et al. — SmoothQuant (2023)', href: 'https://arxiv.org/abs/2210.17323' },
          { label: 'Li et al. — EAGLE-3 (2025)', href: 'https://proceedings.neurips.cc/paper_files/paper/2025/hash/c7b5a35ea98b62512a869c19ea7b03cb-Abstract-Conference.html' },
          { label: 'Patel et al. — Splitwise (2024); Qin et al. — Mooncake (2025)', href: 'https://www.usenix.org/conference/fast25/presentation/qin' },
          { label: 'Dong et al. — XGrammar (MLSys 2025)', href: 'https://proceedings.mlsys.org/paper_files/paper/2025/file/5c20ca4b0b20b0bd2f1d839dc605e70f-Paper-Conference.pdf' },
          { label: 'wafer-ai — AI Performance Engineering resource list', href: 'https://github.com/wafer-ai/gpu-perf-engineering-resources' },
        ]}
      />
    </>
  )
}
