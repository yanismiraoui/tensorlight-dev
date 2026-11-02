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
      "An interactive 3D field guide to the GPUs behind modern AI: how they work, the NVIDIA & AMD datacenter lineup, the HBM memory wall, and live markets.",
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
      'How thousands of GPUs train one model: data, tensor, pipeline and expert parallelism, NVLink vs InfiniBand fabrics, Chinchilla scaling laws and MFU.',
  },
  '/inference': {
    title: 'LLM Inference — Serving, KV Cache & GPU Memory | TensorLight',
    description:
      'How LLMs are served at scale: latency vs throughput, KV-cache memory math, continuous batching, PagedAttention, speculative decoding and quantization.',
  },
  '/silicon': {
    title: 'AI Chips Beyond the GPU: TPU, Trainium & Prices | TensorLight',
    description:
      'Google TPU, AWS Trainium, OpenAI Jalapeño, Microsoft Maia and desk-side AI boxes like DGX Spark, compared: memory, bandwidth, compute and what each costs.',
  },
  '/models': {
    title: 'Which LLM Fits on Which GPU? Speed & Cost | TensorLight',
    description:
      'Pick an open-weights model and quantization to see which GPUs, TPUs or desk-side machines can run it, how many you need, tokens per second and cost.',
  },
  '/ecosystem': {
    title: 'The AI Silicon Ecosystem — Trends & Bottlenecks | TensorLight',
    description:
      'Who builds AI chips — NVIDIA, AMD, TSMC, Micron, SK hynix, Broadcom, Marvell and more — plus the bottlenecks: HBM, CoWoS packaging, power and interconnect.',
  },
  '/markets': {
    title: 'AI Hardware Stocks — Live Trends | TensorLight',
    description:
      'Live stock trends across the AI silicon stack: GPU designers, HBM memory makers, foundries, interconnect and IP, plus smaller names on the radar.',
  },
  '/glossary': {
    title: 'Glossary — AI GPU Terms | TensorLight',
    description:
      'Short definitions of Streaming Multiprocessor, Tensor Core, tiling and HBM, each linking to the TensorLight section that shows the idea in action.',
  },
  '/glossary/streaming-multiprocessor': {
    title: 'Streaming Multiprocessor — GPU Building Block | TensorLight',
    description:
      'What a Streaming Multiprocessor (SM) is on an NVIDIA GPU: CUDA cores, Tensor Cores, schedulers and on-chip SRAM — and where TensorLight shows SMs tiling a matmul.',
  },
  '/glossary/tensor-core': {
    title: 'Tensor Core — Matrix Multiply Engine | TensorLight',
    description:
      'What a Tensor Core is: a dedicated unit that computes a small matrix multiply-accumulate every clock — the engine behind AI TFLOPS, shown in TensorLight’s anatomy and matmul demos.',
  },
  '/glossary/tiling': {
    title: 'Tiling — GPU Matrix Tiles Explained | TensorLight',
    description:
      'What tiling means on a GPU: cutting a matrix multiply into tiles so threads reuse data in on-chip memory and do more FLOPs per byte read from HBM.',
  },
  '/glossary/hbm': {
    title: 'HBM — High-Bandwidth Memory Glossary | TensorLight',
    description:
      'HBM in one place: stacked DRAM bonded next to the GPU for enormous bandwidth. For generations, makers and the memory wall, continue to TensorLight’s full HBM guide.',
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
