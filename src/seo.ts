// What search engines and link previews see for each page, in one place. The
// build bakes it into every page's static HTML (lib/seoStatic.ts, run from
// scripts/prerender.mjs) and components/Seo.tsx applies the same tags when the
// visitor moves between pages in the browser.

import { LESSONS } from './data/lessons'
import { guideStep } from './lib/guide'
import { LLMS } from './data/llms'
import { modelMeta, modelPath, modelForPath } from './lib/modelPages'
import { DEVICES } from './data/hardware'
import { hardwareMeta, hardwarePath, deviceForPath } from './lib/hardwarePages'

export const SITE = {
  name: 'TensorLight',
  url: 'https://tensorlight.dev',
  ogImage: 'https://tensorlight.dev/og.png',
  tagline: 'The Anatomy of the AI GPU',
  description:
    'An interactive 3D guide to how AI GPUs work: tensor cores, HBM, inference, training at scale, which model fits which GPU, and the companies behind the chips.',
  author: 'Yanis Miraoui',
  authorUrl: 'https://github.com/yanismiraoui',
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
      'An interactive 3D guide to how AI GPUs work: tensor cores, HBM, inference, training at scale, which model fits which GPU, and the companies behind the chips.',
  },
  '/anatomy': {
    title: 'GPU Anatomy — Teardown of an AI Accelerator | TensorLight',
    description:
      'Tear down a datacenter GPU layer by layer in interactive 3D: the die, tensor cores, HBM memory stacks, the interposer, NVLink, and power & cooling.',
  },
  '/memory': {
    title: 'HBM Explained — High-Bandwidth Memory for AI | TensorLight',
    description:
      'Why memory is the wall for AI. HBM2 to HBM4 generations, per-stack bandwidth, and the SK hynix / Micron / Samsung supply story behind every accelerator.',
  },
  '/lineup': {
    title: 'NVIDIA vs AMD AI GPUs: H100, H200, GB200, MI300X | TensorLight',
    description:
      'The datacenter GPU lineup compared spec for spec: NVIDIA A100, H100, H200, GB200 and Rubin versus AMD Instinct MI300X, MI325X, MI355X and MI455X.',
  },
  '/scaling': {
    title: 'Training at Scale — Parallelism & Scaling Laws | TensorLight',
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
    title: 'LLM VRAM Calculator: Which GPU Runs Which Model | TensorLight',
    description:
      'Free LLM VRAM calculator: pick an open-weights model and a quantization to see how much GPU memory it needs, which GPUs, TPUs or Macs run it, how many, tokens per second and cost.',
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
    title: 'AI GPU Glossary — Hardware Terms A to Z | TensorLight',
    description:
      'Plain-English definitions of AI hardware jargon: HBM, CoWoS, NVLink, KV cache, tensor parallelism, MFU and more, each linked to where the guide shows it.',
  },
  '/glossary/streaming-multiprocessor': {
    title: 'Streaming Multiprocessor — GPU Building Block | TensorLight',
    description:
      'What a Streaming Multiprocessor (SM) is on an NVIDIA GPU: CUDA cores, Tensor Cores, schedulers, on-chip SRAM — and where TensorLight shows SMs tiling a matmul.',
  },
  '/glossary/tensor-core': {
    title: 'Tensor Core — Matrix Multiply Engine | TensorLight',
    description:
      'What a Tensor Core is: the GPU unit that does a small matrix multiply-accumulate every clock, the engine behind AI TFLOPS. See it in TensorLight’s 3D demos.',
  },
  '/glossary/tiling': {
    title: 'Tiling — GPU Matrix Tiles Explained | TensorLight',
    description:
      'What tiling means on a GPU: cutting a matrix multiply into tiles so threads reuse data in on-chip memory and do more FLOPs per byte read from HBM.',
  },
  '/glossary/hbm': {
    title: 'HBM — High-Bandwidth Memory Glossary | TensorLight',
    description:
      'HBM in one place: stacked DRAM bonded next to the GPU for enormous bandwidth. For generations, makers and the memory wall, see TensorLight’s full HBM guide.',
  },
  // one page per model in the catalog (lib/modelPages.ts)
  ...Object.fromEntries(LLMS.map((m) => [modelPath(m.id), modelMeta(m)])),
  // and one per chip or machine (lib/hardwarePages.ts)
  ...Object.fromEntries(DEVICES.map((d) => [hardwarePath(d.id), hardwareMeta(d)])),
}

export const NOT_FOUND_META: PageMeta = {
  title: 'Page not found (404) | TensorLight',
  description: 'That page is off the map. Head back to the AI GPU field guide.',
}

/** Every page we serve and want indexed, in the order the sitemap lists them. */
export const ROUTES = Object.keys(PAGE_SEO)

/** True for routes we actually serve — unknown paths render the 404 + noindex. */
export const isKnownPath = (path: string): boolean => path in PAGE_SEO

export const pageMeta = (path: string): PageMeta => PAGE_SEO[path] ?? NOT_FOUND_META

export const canonicalUrl = (path: string) => SITE.url + (path === '/' ? '/' : path)

/** The page title without the " | TensorLight" suffix. */
export const shortTitle = (path: string) => pageMeta(path).title.split(' | ')[0]

/** The share card for a page (scripts/og-images.mjs draws them into public/og/). */
export const OG_SIZE = { width: 1200, height: 630 }
export const ogFile = (path: string) => (path === '/' ? 'home' : path.slice(1).replace(/\//g, '-'))
export const ogImage = (path: string) => (isKnownPath(path) ? `${SITE.url}/og/${ogFile(path)}.png` : SITE.ogImage)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "November 2026" -> "2026-11" */
const isoMonth = (s: string) => {
  const [m, y] = s.split(' ')
  const i = MONTHS.indexOf(m)
  return i < 0 || !/^\d{4}$/.test(y) ? undefined : `${y}-${String(i + 1).padStart(2, '0')}`
}
const NEWEST = Object.values(LESSONS)
  .map((l) => isoMonth(l.updated))
  .filter((d): d is string => !!d)
  .sort()
  .at(-1)

/**
 * When a page's content was last revised, as "YYYY-MM": the month its data
 * files last changed (data/lessons.ts). Pages without a lesson of their own
 * (home, glossary) take the newest of all, since they summarise every page.
 */
export const lastRevised = (path: string): string | undefined => {
  // a model's or a chip's page changes when the catalog does
  const own = LESSONS[modelForPath(path) ? '/models' : deviceForPath(path) ? '/silicon' : path]?.updated
  return (own && isoMonth(own)) || NEWEST
}

/** What the share card shows, in words, for screen readers and previews. */
export const ogAlt = (path: string) => {
  const step = guideStep(path)
  return step && path !== '/' ? `TensorLight, ${step.label}: ${step.thesis}` : `TensorLight: ${shortTitle(path)}`
}
