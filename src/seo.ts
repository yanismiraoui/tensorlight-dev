// Per-route SEO metadata + site constants.

export const SITE = {
  name: 'TensorLight',
  url: 'https://tensorlight.dev',
  ogImage: 'https://tensorlight.dev/og.png',
  tagline: 'The Anatomy of the AI GPU',
  author: 'Yanis Miraoui',
  authorUrl: 'https://github.com/yanismiraoui',
  /** When the specs/dataset were last reviewed — shown in the footer & sources. */
  dataAsOf: 'June 2026',
}

export interface PageMeta {
  title: string
  description: string
}

// keyed by route path
export const PAGE_SEO: Record<string, PageMeta> = {
  '/': {
    title: 'TensorLight — The Anatomy of the AI GPU',
    description:
      "An interactive 3D field guide to the GPUs behind modern AI — how they work, what they're built of, the NVIDIA & AMD datacenter lineup, the HBM memory wall, the ecosystem, and live markets.",
  },
  '/anatomy': {
    title: 'GPU Anatomy — Teardown of an AI Accelerator | TensorLight',
    description:
      'Tear down a datacenter GPU layer by layer in interactive 3D: the die, tensor cores, HBM memory stacks, the interposer, NVLink, and power & cooling.',
  },
  '/memory': {
    title: 'HBM Explained — High-Bandwidth Memory for AI | TensorLight',
    description:
      'Why memory is the wall for AI. HBM2 → HBM4 generations, per-stack bandwidth, and the SK hynix / Micron / Samsung supply story behind every accelerator.',
  },
  '/lineup': {
    title: 'NVIDIA vs AMD AI GPUs — A100, H100, H200, GB200, MI300X | TensorLight',
    description:
      'The datacenter GPU lineup compared spec for spec: NVIDIA A100, H100, H200 and GB200 (Grace Blackwell) versus AMD Instinct MI300X and MI325X.',
  },
  '/scaling': {
    title: 'Training at Scale — Parallelism, Networking & Scaling Laws | TensorLight',
    description:
      'How thousands of GPUs train one model: data, tensor, pipeline and expert parallelism, all-reduce collectives, NVLink vs InfiniBand fabrics, the Chinchilla scaling laws, and Model FLOPs Utilization.',
  },
  '/inference': {
    title: 'LLM Inference — Serving, KV Cache & GPU Memory | TensorLight',
    description:
      'How LLMs are served at scale: latency vs throughput, the KV cache and GPU-memory math, and the techniques that make it cheap — continuous batching, PagedAttention/vLLM, speculative decoding, quantization, GQA and disaggregated serving.',
  },
  '/ecosystem': {
    title: 'The AI Silicon Ecosystem — Trends & Bottlenecks | TensorLight',
    description:
      'Who builds AI chips — NVIDIA, AMD, TSMC, Micron, SK hynix, Broadcom, Marvell, Credo and more — plus the trends and bottlenecks (HBM, CoWoS packaging, power, interconnect).',
  },
  '/markets': {
    title: 'AI Hardware Stocks — Live Trends | TensorLight',
    description:
      'Live stock trends for the public companies across the AI silicon stack: GPU designers, HBM memory makers, foundries, interconnect and IP — plus smaller names on the radar.',
  },
}

export const NOT_FOUND_META: PageMeta = {
  title: 'Page not found (404) | TensorLight',
  description: 'That page is off the map. Head back to the AI GPU field guide.',
}

/** True for routes we actually serve — unknown paths render the 404 + noindex. */
export const isKnownPath = (path: string): boolean => path in PAGE_SEO

export const pageMeta = (path: string): PageMeta =>
  PAGE_SEO[path] ?? (isKnownPath(path) ? PAGE_SEO['/'] : NOT_FOUND_META)
