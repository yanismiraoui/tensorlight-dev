// Post-build: write a static index.html per route with that route's title /
// description / canonical / OG / Twitter / TechArticle baked in. Pure Node (no
// headless browser), so it runs anywhere including CI. Social
// scrapers and crawlers that don't run JS then get correct per-page metadata.
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SITE = 'https://tensorlight.dev'
const OG = `${SITE}/og.png`

// Keep in sync with src/seo.ts
const PAGES = {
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
    title: 'NVIDIA vs AMD AI GPUs — A100, H100, H200, GB200, MI300X | TensorLight',
    description:
      'The datacenter GPU lineup compared spec for spec: NVIDIA A100, H100, H200, GB200 and Rubin versus AMD Instinct MI300X, MI325X, MI355X and MI400.',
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

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

function variant(html, route, { title, description }) {
  const url = SITE + route
  const t = esc(title)
  const d = esc(description)
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta name="twitter:image:alt" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/<meta property="og:type" content="website"/, '<meta property="og:type" content="article"')
    // static pre-render shell inside #root (replaced by React on mount) so
    // non-JS crawlers see a real per-page <h1>
    .replace(/(<h1 class="prerender__title">)[^<]*(<\/h1>)/, `$1${esc(title.split(' | ')[0])}$2`)
    .replace(/(<p class="prerender__lede">)[^<]*(<\/p>)/, `$1${d}$2`)

  // per-page TechArticle structured data
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: title.split(' | ')[0],
    description,
    url,
    inLanguage: 'en',
    image: OG,
    isPartOf: { '@type': 'WebSite', name: 'TensorLight', url: SITE + '/' },
    publisher: { '@type': 'Organization', name: 'TensorLight', url: SITE + '/' },
  }
  out = out.replace('</head>', `  <script id="ld-article" type="application/ld+json">${JSON.stringify(ld)}</script>\n  </head>`)
  return out
}

const index = readFileSync(join(ROOT, 'dist', 'index.html'), 'utf8')
for (const [route, meta] of Object.entries(PAGES)) {
  const dir = join(ROOT, 'dist', route.slice(1))
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), variant(index, route, meta))
  console.log('[seo-pages] wrote', route)
}
// generic SPA fallback for unknown routes
writeFileSync(join(ROOT, 'dist', '404.html'), index)
console.log('[seo-pages] done')
