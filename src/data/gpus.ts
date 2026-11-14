// ---------------------------------------------------------------------------
// GPU dataset — datacenter / AI accelerators.
//
// Figures are vendor "peak" marketing numbers and are meant for relative
// comparison, not procurement. Tensor throughput is quoted DENSE unless the
// label says (sparse). Sources: NVIDIA & AMD product datasheets / whitepapers.
// ---------------------------------------------------------------------------

export type Vendor = 'NVIDIA' | 'AMD'

export interface Spec {
  label: string
  value: string
  /** 0..1 used to size the neon bar in the comparison view. */
  bar?: number
}

export interface Gpu {
  id: string
  name: string
  vendor: Vendor
  /** Marketing tagline shown under the name. */
  tag: string
  arch: string
  die: string
  process: string
  year: string
  /** Accent color used for this card's neon theme. */
  accent: string
  /** Headline numbers shown on the model card. */
  headline: { memory: string; bandwidth: string; compute: string; power: string }
  /** Short paragraph of "why it matters". */
  blurb: string
  /** Full spec rows for the deep-dive + compare table. */
  specs: Spec[]
}

// Normalisation references so bars are comparable across the lineup
// (sized for the 2026 generation so newer parts don't peg the bar).
// Exported so the timeline can recover absolute values from the bar fractions.
export const MAX = {
  memory: 432, // GB
  bandwidth: 23.3, // TB/s
  fp16: 5, // PFLOPS dense
  transistors: 336, // billion
  interconnect: 3.6, // TB/s
  power: 2000, // W
}

/** Physical package form, used to render each GPU's 3D shape realistically. */
export type GpuForm = 'sxm' | 'oam' | 'dual' | 'superchip'

export const GPU_FORM: Record<string, GpuForm> = {
  a100: 'sxm',
  h100: 'sxm',
  h200: 'sxm',
  gb200: 'superchip',
  rubin: 'superchip',
  mi300x: 'oam',
  mi325x: 'oam',
  mi355x: 'oam',
  mi400: 'oam',
}

export const GPUS: Gpu[] = [
  {
    id: 'a100',
    name: 'A100',
    vendor: 'NVIDIA',
    tag: 'SXM4 · 80GB',
    arch: 'Ampere',
    die: 'GA100',
    process: 'TSMC 7nm',
    year: '2020',
    accent: '#39ff14',
    headline: {
      memory: '80 GB HBM2e',
      bandwidth: '2.04 TB/s',
      compute: '312 TF FP16',
      power: '400 W',
    },
    blurb:
      'The chip that scaled the transformer era. Ampere introduced 3rd-gen Tensor Cores, TF32, and Multi-Instance GPU (MIG) partitioning — letting one A100 act as up to seven isolated GPUs.',
    specs: [
      { label: 'Architecture', value: 'Ampere (GA100)' },
      { label: 'Transistors', value: '54.2 B', bar: 54.2 / MAX.transistors },
      { label: 'Memory', value: '80 GB HBM2e', bar: 80 / MAX.memory },
      { label: 'Bandwidth', value: '2.04 TB/s', bar: 2.04 / MAX.bandwidth },
      { label: 'FP16 Tensor', value: '312 TFLOPS', bar: 0.312 / MAX.fp16 },
      { label: 'FP8 Tensor', value: '— (unsupported)' },
      { label: 'FP64', value: '9.7 TFLOPS' },
      { label: 'CUDA cores', value: '6,912' },
      { label: 'Tensor cores', value: '432 (3rd gen)' },
      { label: 'Interconnect', value: 'NVLink 3 · 0.6 TB/s', bar: 0.6 / MAX.interconnect },
      { label: 'TDP', value: '400 W', bar: 400 / MAX.power },
    ],
  },
  {
    id: 'h100',
    name: 'H100',
    vendor: 'NVIDIA',
    tag: 'SXM5 · 80GB',
    arch: 'Hopper',
    die: 'GH100',
    process: 'TSMC 4N',
    year: '2022',
    accent: '#00e5ff',
    headline: {
      memory: '80 GB HBM3',
      bandwidth: '3.35 TB/s',
      compute: '989 TF FP16',
      power: '700 W',
    },
    blurb:
      'The workhorse of the LLM boom. Hopper added the FP8 Transformer Engine and 4th-gen Tensor Cores, roughly tripling training throughput per chip over the A100 while debuting 900 GB/s NVLink.',
    specs: [
      { label: 'Architecture', value: 'Hopper (GH100)' },
      { label: 'Transistors', value: '80 B', bar: 80 / MAX.transistors },
      { label: 'Memory', value: '80 GB HBM3', bar: 80 / MAX.memory },
      { label: 'Bandwidth', value: '3.35 TB/s', bar: 3.35 / MAX.bandwidth },
      { label: 'FP16 Tensor', value: '989 TFLOPS', bar: 0.989 / MAX.fp16 },
      { label: 'FP8 Tensor', value: '1,979 TFLOPS' },
      { label: 'FP64', value: '67 TFLOPS' },
      { label: 'CUDA cores', value: '16,896' },
      { label: 'Tensor cores', value: '528 (4th gen)' },
      { label: 'Interconnect', value: 'NVLink 4 · 0.9 TB/s', bar: 0.9 / MAX.interconnect },
      { label: 'TDP', value: '700 W', bar: 700 / MAX.power },
    ],
  },
  {
    id: 'h200',
    name: 'H200',
    vendor: 'NVIDIA',
    tag: 'SXM5 · 141GB',
    arch: 'Hopper',
    die: 'GH100',
    process: 'TSMC 4N',
    year: '2024',
    accent: '#a855ff',
    headline: {
      memory: '141 GB HBM3e',
      bandwidth: '4.8 TB/s',
      compute: '989 TF FP16',
      power: '700 W',
    },
    blurb:
      'Same Hopper compute as the H100, but the first GPU with HBM3e — 76% more memory and 43% more bandwidth. Built for inference on huge models and long context, where memory capacity, not FLOPS, is the wall.',
    specs: [
      { label: 'Architecture', value: 'Hopper (GH100)' },
      { label: 'Transistors', value: '80 B', bar: 80 / MAX.transistors },
      { label: 'Memory', value: '141 GB HBM3e', bar: 141 / MAX.memory },
      { label: 'Bandwidth', value: '4.8 TB/s', bar: 4.8 / MAX.bandwidth },
      { label: 'FP16 Tensor', value: '989 TFLOPS', bar: 0.989 / MAX.fp16 },
      { label: 'FP8 Tensor', value: '1,979 TFLOPS' },
      { label: 'FP64', value: '67 TFLOPS' },
      { label: 'CUDA cores', value: '16,896' },
      { label: 'Tensor cores', value: '528 (4th gen)' },
      { label: 'Interconnect', value: 'NVLink 4 · 0.9 TB/s', bar: 0.9 / MAX.interconnect },
      { label: 'TDP', value: '700 W', bar: 700 / MAX.power },
    ],
  },
  {
    id: 'gb200',
    name: 'GB200',
    vendor: 'NVIDIA',
    tag: 'Grace Blackwell · per-GPU',
    arch: 'Blackwell',
    die: 'B200 (2 dies)',
    process: 'TSMC 4NP',
    year: '2024',
    accent: '#76ff03',
    headline: {
      memory: '186 GB HBM3e',
      bandwidth: '8 TB/s',
      compute: '5 PF FP8',
      power: '~1200 W',
    },
    blurb:
      'Blackwell fuses two reticle-limited dies into one 208-billion-transistor GPU. A GB200 superchip pairs a 72-core Grace CPU with two B200s over 900 GB/s NVLink-C2C, and FP4 unlocks 10 PFLOPS dense (20 sparse) per GPU for inference. Figures below are per GPU, dense unless marked.',
    specs: [
      { label: 'Architecture', value: 'Blackwell (2× die)' },
      { label: 'Transistors', value: '208 B', bar: 208 / MAX.transistors },
      { label: 'Memory', value: '186 GB HBM3e', bar: 186 / MAX.memory },
      { label: 'Bandwidth', value: '8 TB/s', bar: 8 / MAX.bandwidth },
      { label: 'FP16 Tensor', value: '2,500 TFLOPS', bar: 2.5 / MAX.fp16 },
      { label: 'FP8 Tensor', value: '5,000 TFLOPS' },
      { label: 'FP4 Tensor', value: '10 PF dense (20 sparse)' },
      { label: 'CUDA cores', value: '~16,896 ×2 dies' },
      { label: 'Tensor cores', value: '5th gen + TE-2' },
      { label: 'Interconnect', value: 'NVLink 5 · 1.8 TB/s', bar: 1.8 / MAX.interconnect },
      { label: 'TDP', value: '~1200 W', bar: 1200 / MAX.power },
    ],
  },
  {
    id: 'rubin',
    name: 'Rubin',
    vendor: 'NVIDIA',
    tag: 'Vera Rubin · shipping 2026',
    arch: 'Rubin',
    die: 'R100 (dual-die)',
    process: 'TSMC 3nm',
    year: '2026',
    accent: '#00ffd0',
    headline: {
      memory: '288 GB HBM4',
      bandwidth: '19.2 TB/s',
      compute: '17.5 PF FP8',
      power: '~1.8–2.3 kW (est.)',
    },
    blurb:
      'NVIDIA’s post-Blackwell platform: the Rubin GPU (HBM4, dual-die) paired with a new Arm "Vera" CPU as the Vera Rubin superchip, on NVLink 6. Shipping in Vera Rubin NVL72 racks since 2026; NVIDIA hasn’t published a TDP, so that figure is an estimate.',
    specs: [
      { label: 'Architecture', value: 'Rubin (dual-die)' },
      { label: 'Transistors', value: '336 B', bar: 336 / MAX.transistors },
      { label: 'Memory', value: '288 GB HBM4', bar: 288 / MAX.memory },
      { label: 'Bandwidth', value: '19.2 TB/s', bar: 19.2 / MAX.bandwidth },
      { label: 'FP16 Tensor', value: '4,000 TFLOPS', bar: 4 / MAX.fp16 },
      { label: 'FP8 Tensor', value: '17.5 PFLOPS' },
      { label: 'NVFP4', value: '35 PF dense · 50 PF inference' },
      { label: 'CUDA cores', value: 'next-gen SM' },
      { label: 'Tensor cores', value: 'new Transformer Engine' },
      { label: 'Interconnect', value: 'NVLink 6 · 3 TB/s', bar: 3 / MAX.interconnect },
      { label: 'TDP', value: '~1.8–2.3 kW (est.)', bar: 2050 / MAX.power },
    ],
  },
  {
    id: 'mi300x',
    name: 'MI300X',
    vendor: 'AMD',
    tag: 'Instinct · CDNA 3',
    arch: 'CDNA 3',
    die: '8 XCD + 4 IOD chiplets',
    process: 'TSMC 5nm + 6nm',
    year: '2023',
    accent: '#ff2965',
    headline: {
      memory: '192 GB HBM3',
      bandwidth: '5.3 TB/s',
      compute: '1.3 PF FP16',
      power: '750 W',
    },
    blurb:
      "AMD's answer to Hopper, and a chiplet tour-de-force: 8 compute dies stacked on 4 I/O dies via 3D hybrid bonding. It launched with more memory and bandwidth than the H100, making it strong for memory-bound inference.",
    specs: [
      { label: 'Architecture', value: 'CDNA 3 (chiplet)' },
      { label: 'Transistors', value: '153 B', bar: 153 / MAX.transistors },
      { label: 'Memory', value: '192 GB HBM3', bar: 192 / MAX.memory },
      { label: 'Bandwidth', value: '5.3 TB/s', bar: 5.3 / MAX.bandwidth },
      { label: 'FP16 Matrix', value: '1,307 TFLOPS', bar: 1.307 / MAX.fp16 },
      { label: 'FP8 Matrix', value: '2,615 TFLOPS' },
      { label: 'FP64', value: '163 TFLOPS' },
      { label: 'Stream procs', value: '19,456' },
      { label: 'Compute units', value: '304' },
      { label: 'Interconnect', value: 'Infinity Fabric · 0.9 TB/s', bar: 0.9 / MAX.interconnect },
      { label: 'TDP', value: '750 W', bar: 750 / MAX.power },
    ],
  },
  {
    id: 'mi325x',
    name: 'MI325X',
    vendor: 'AMD',
    tag: 'Instinct · CDNA 3',
    arch: 'CDNA 3',
    die: '8 XCD + 4 IOD chiplets',
    process: 'TSMC 5nm + 6nm',
    year: '2024',
    accent: '#ff7a00',
    headline: {
      memory: '256 GB HBM3e',
      bandwidth: '6 TB/s',
      compute: '1.3 PF FP16',
      power: '1000 W',
    },
    blurb:
      'A memory-maxed refresh of the MI300X: same CDNA 3 compute, but 256 GB of HBM3e — the most memory of any GPU when it launched in 2024. Aimed squarely at fitting the biggest models on the fewest chips.',
    specs: [
      { label: 'Architecture', value: 'CDNA 3 (chiplet)' },
      { label: 'Transistors', value: '153 B', bar: 153 / MAX.transistors },
      { label: 'Memory', value: '256 GB HBM3e', bar: 256 / MAX.memory },
      { label: 'Bandwidth', value: '6 TB/s', bar: 6 / MAX.bandwidth },
      { label: 'FP16 Matrix', value: '1,307 TFLOPS', bar: 1.307 / MAX.fp16 },
      { label: 'FP8 Matrix', value: '2,615 TFLOPS' },
      { label: 'FP64', value: '163 TFLOPS' },
      { label: 'Stream procs', value: '19,456' },
      { label: 'Compute units', value: '304' },
      { label: 'Interconnect', value: 'Infinity Fabric · 0.9 TB/s', bar: 0.9 / MAX.interconnect },
      { label: 'TDP', value: '1000 W', bar: 1000 / MAX.power },
    ],
  },
  {
    id: 'mi355x',
    name: 'MI355X',
    vendor: 'AMD',
    tag: 'Instinct · CDNA 4',
    arch: 'CDNA 4',
    die: 'chiplet · 3nm + 6nm',
    process: 'TSMC N3P + N6',
    year: '2025',
    accent: '#ff3b3b',
    headline: {
      memory: '288 GB HBM3e',
      bandwidth: '8 TB/s',
      compute: '~5 PF FP8',
      power: '1400 W',
    },
    blurb:
      'CDNA 4 is AMD’s Blackwell-class answer: native FP6/FP4, a large throughput jump, 288 GB of HBM3e and liquid cooling. Aimed straight at the B200 / GB200 tier.',
    specs: [
      { label: 'Architecture', value: 'CDNA 4 (chiplet)' },
      { label: 'Transistors', value: '~185 B', bar: 185 / MAX.transistors },
      { label: 'Memory', value: '288 GB HBM3e', bar: 288 / MAX.memory },
      { label: 'Bandwidth', value: '8 TB/s', bar: 8 / MAX.bandwidth },
      { label: 'FP16 Matrix', value: '~2,500 TFLOPS', bar: 2.5 / MAX.fp16 },
      { label: 'FP8 Matrix', value: '~5,000 TFLOPS' },
      { label: 'FP6 / FP4', value: '~10 PFLOPS' },
      { label: 'Stream procs', value: '16,384' },
      { label: 'Compute units', value: '256 CUs' },
      { label: 'Interconnect', value: 'Infinity Fabric · ~1.0 TB/s', bar: 1.0 / MAX.interconnect },
      { label: 'TDP', value: '1400 W', bar: 1400 / MAX.power },
    ],
  },
  {
    id: 'mi400',
    name: 'MI455X',
    vendor: 'AMD',
    tag: 'Instinct MI400 · CDNA 5',
    arch: 'CDNA 5',
    die: 'chiplet · 2nm + 3nm',
    process: 'TSMC N2 + N3',
    year: '2026',
    accent: '#ffb000',
    headline: {
      memory: '432 GB HBM4',
      bandwidth: '23.3 TB/s',
      compute: '20 PF FP8',
      power: '~2 kW (est.)',
    },
    blurb:
      'AMD’s 2026 flagship (MI400 series) and the heart of the 72-GPU “Helios” rack: 432 GB of HBM4 at up to 23.3 TB/s, the most memory and bandwidth here. In production since 2026; AMD hasn’t published a TDP, so that figure is an estimate.',
    specs: [
      { label: 'Architecture', value: 'CDNA 5 (chiplet)' },
      { label: 'Transistors', value: '320 B', bar: 320 / MAX.transistors },
      { label: 'Memory', value: '432 GB HBM4', bar: 432 / MAX.memory },
      { label: 'Bandwidth', value: '23.3 TB/s', bar: 23.3 / MAX.bandwidth },
      { label: 'FP16 Matrix', value: '~5,000 TFLOPS', bar: 5 / MAX.fp16 },
      { label: 'FP8 Matrix', value: '20 PFLOPS' },
      { label: 'FP4', value: '40 PFLOPS' },
      { label: 'Stream procs', value: '—' },
      { label: 'Compute units', value: '256 WGPs' },
      { label: 'Interconnect', value: 'UALink over Ethernet · 3.6 TB/s', bar: 3.6 / MAX.interconnect },
      { label: 'TDP', value: '~2 kW (est.)', bar: 2000 / MAX.power },
    ],
  },
]

export const BY_VENDOR: Record<Vendor, Gpu[]> = {
  NVIDIA: GPUS.filter((g) => g.vendor === 'NVIDIA'),
  AMD: GPUS.filter((g) => g.vendor === 'AMD'),
}

// Rows used by the comparison matrix (label -> per-gpu value lookup key index).
export const COMPARE_ROWS: { label: string; key: number }[] = [
  { label: 'Architecture', key: 0 },
  { label: 'Transistors', key: 1 },
  { label: 'Memory', key: 2 },
  { label: 'Bandwidth', key: 3 },
  { label: 'FP16 / matrix', key: 4 },
  { label: 'Low-precision', key: 5 },
  { label: 'Interconnect', key: 9 },
  { label: 'TDP', key: 10 },
]

// Anatomy hotspots — the "what is it built of" layer.
export interface Part {
  id: string
  name: string
  short: string
  detail: string
  /** Extended deep-dive shown in the drawer. */
  deep: string[]
  /** Quick facts for the deep-dive sidebar. */
  facts: { k: string; v: string }[]
  /** Optional link to a fuller page. */
  more?: string
}

export const PARTS: Part[] = [
  {
    id: 'die',
    name: 'The Die (GPU)',
    short: 'Thousands of cores on one slab of silicon',
    detail:
      'The processor itself — billions of transistors etched onto silicon. It is organized into Streaming Multiprocessors (NVIDIA) or Compute Units (AMD), each packed with cores that run thousands of threads in parallel. This is what makes a GPU a GPU: not a few fast cores, but a sea of simple ones.',
    deep: [
      'A GPU die is partitioned into Streaming Multiprocessors (SMs) on NVIDIA, or Compute Units (CUs) on AMD. Each SM bundles CUDA cores, Tensor Cores, register files, warp schedulers, and a slice of fast on-chip SRAM (shared memory / L1).',
      'Execution follows the SIMT model — Single Instruction, Multiple Threads. Threads are grouped into warps (32) or wavefronts (64) that march in lockstep, so one instruction fetch drives dozens of lanes. This is why GPUs sip control-logic overhead and spend their transistor budget on arithmetic.',
      'Reticle limits cap a single die at ~858 mm² (26 × 33 mm). Blackwell broke past this by fusing two reticle-sized dies into one GPU over a 10 TB/s die-to-die link, and AMD’s CDNA 3 spreads compute across eight stacked chiplets.',
    ],
    facts: [
      { k: 'Org. unit', v: 'SM / CU' },
      { k: 'Model', v: 'SIMT (warp = 32)' },
      { k: 'Reticle limit', v: '~858 mm²' },
      { k: 'On-die SRAM', v: 'L1 / L2 / register file' },
    ],
  },
  {
    id: 'tensor',
    name: 'Tensor / Matrix Cores',
    short: 'Dedicated matrix-multiply engines',
    detail:
      'Specialized units that compute a small matrix multiply-accumulate every clock. Deep learning is mostly matrix math, so these cores — running at FP16, FP8 and now FP4 — deliver the headline "AI TFLOPS". The Transformer Engine dynamically picks precision to keep them saturated.',
    deep: [
      'A Tensor Core performs a fused matrix multiply-accumulate (D = A×B + C) on small tiles every cycle. Stacking thousands of them is what turns a GPU into an AI engine: a transformer’s forward and backward passes are overwhelmingly dense matmuls.',
      'The story of each generation is lower precision. Volta did FP16, Ampere added TF32/BF16, Hopper introduced the FP8 Transformer Engine, and Blackwell added FP4 with a second-gen engine — roughly doubling throughput each step by spending fewer bits per number.',
      'Lower precision only works with care: scaling factors, stochastic rounding, and keeping accumulation in higher precision preserve model quality. Microscaling (MXFP) formats attach a shared exponent to small blocks to make FP4/FP6 usable for inference.',
    ],
    facts: [
      { k: 'Operation', v: 'Matrix multiply-accumulate' },
      { k: 'Precisions', v: 'FP16 → FP8 → FP4' },
      { k: 'NVIDIA', v: 'Transformer Engine' },
      { k: 'Trend', v: '~2× per generation' },
    ],
  },
  {
    id: 'hbm',
    name: 'HBM Memory Stacks',
    short: 'Vertical DRAM towers beside the die',
    detail:
      'High-Bandwidth Memory: DRAM dies stacked vertically and bonded right next to the GPU on a silicon interposer. Short, wide links give multi-terabyte-per-second bandwidth — essential because feeding the cores, not the math itself, is usually the bottleneck.',
    deep: [
      'HBM stacks 8–16 DRAM dies vertically, connected by thousands of through-silicon vias (TSVs), and places them millimetres from the GPU on a silicon interposer. Instead of a few fast wires, it uses a very wide (1024-bit per stack) but slower bus — enormous bandwidth at low energy-per-bit.',
      'Memory bandwidth, not compute, is usually the wall for LLM inference: every generated token must stream the model’s weights past the cores. That is why the H200 (more HBM than H100, same compute) and the memory-maxed MI325X exist.',
      'HBM is made by just three companies — SK Hynix, Samsung, Micron — and demand massively outstrips supply, making it one of the AI build-out’s tightest bottlenecks. HBM4 doubles the interface to 2048-bit and is co-designed with the GPU’s base logic die.',
    ],
    facts: [
      { k: 'Bus width', v: '1024-bit/stack (2048 in HBM4)' },
      { k: 'Per stack', v: 'up to ~1.2 TB/s (HBM3E)' },
      { k: 'Makers', v: 'SK Hynix · Samsung · Micron' },
      { k: 'Bonding', v: 'TSV + interposer' },
    ],
    more: '/memory',
  },
  {
    id: 'interposer',
    name: 'Interposer & Package',
    short: 'The silicon baseplate wiring it together',
    detail:
      'A silicon (or organic) interposer carries tens of thousands of microscopic traces linking the die to its HBM stacks with extreme density. The whole assembly — die, memory, interposer — is one package, often built with TSMC CoWoS advanced packaging.',
    deep: [
      'Advanced packaging is the unsung hero of AI silicon. TSMC’s CoWoS (Chip-on-Wafer-on-Substrate) places the GPU die and its HBM stacks on a silicon interposer that routes the ultra-dense 1024-bit-per-stack memory bus that no PCB could carry.',
      'Packaging is now a primary bottleneck: CoWoS capacity, not wafer starts, has gated H100/H200/Blackwell output. TSMC has repeatedly multiplied CoWoS capacity, and rivals (Intel EMIB/Foveros, Samsung) are racing to add supply.',
      'Chiplets push this further — AMD’s MI300 hybrid-bonds compute dies onto I/O dies in 3D, and Blackwell links two dies as one. The package, not the die, is increasingly the real “chip”.',
    ],
    facts: [
      { k: 'Tech', v: 'TSMC CoWoS' },
      { k: 'Routes', v: 'die ↔ HBM (1000s of traces)' },
      { k: 'Bottleneck', v: 'packaging capacity' },
      { k: '3D', v: 'hybrid bonding (MI300)' },
    ],
  },
  {
    id: 'nvlink',
    name: 'NVLink / Infinity Fabric',
    short: 'High-speed GPU-to-GPU highways',
    detail:
      'One GPU is never enough. Proprietary interconnects (NVIDIA NVLink, AMD Infinity Fabric) link GPUs at up to 3–3.6 TB/s on the 2026 parts (1.8 TB/s on Blackwell) — far faster than PCIe — so a rack of GPUs behaves like one giant accelerator with a shared memory fabric.',
    deep: [
      'Training a frontier model needs thousands of GPUs acting as one. Two fabrics make that possible: scale-up (NVLink / Infinity Fabric) tightly couples GPUs inside a node or rack with shared memory semantics, and scale-out (InfiniBand / Ethernet) links nodes across the datacenter.',
      'NVLink 5 moves 1.8 TB/s per GPU and NVLink 6 (Rubin) 3 TB/s; an NVLink Switch turns a 72-GPU rack into a single memory domain. UALink, which AMD’s Helios rack runs over Ethernet, is the open answer for scale-up; Ultra Ethernet is the open standard for scale-out.',
      'Bandwidth here directly limits how big a model you can train efficiently — communication, not compute, often dominates at scale. This is why SerDes, retimers, copper cables, and co-packaged optics (Credo, Astera Labs, Broadcom, Marvell) are suddenly strategic.',
    ],
    facts: [
      { k: 'Scale-up', v: 'NVLink / Infinity Fabric' },
      { k: 'Scale-out', v: 'InfiniBand / Ethernet' },
      { k: 'NVLink 5 / 6', v: '1.8 / 3 TB/s per GPU' },
      { k: 'Open rivals', v: 'UALink (scale-up) · Ultra Ethernet (scale-out)' },
    ],
    more: '/ecosystem',
  },
  {
    id: 'power',
    name: 'Power & Cooling',
    short: '700–2000 W of heat to move',
    detail:
      'Voltage regulators (VRMs) convert board power into the hundreds of amps the die draws. At 700 W+ per GPU, air no longer suffices — modern datacenter GPUs move to direct liquid cooling, with cold plates pressed onto the package.',
    deep: [
      'A modern accelerator draws 700 W to about 2 kW, and a full GB200 NVL72 rack pulls ~120 kW — as much as about 100 homes. Voltage regulators step board voltage down to ~0.7 V at hundreds of amps, inches from the die.',
      'Air cooling has run out of road. Direct-to-chip liquid cooling presses cold plates onto the package; the next step is immersion. Power delivery and heat removal now shape datacenter design as much as the chips themselves.',
      'Efficiency is the real metric: performance-per-watt and tokens-per-joule decide cost at scale. Lower precision, better packaging, and liquid cooling are all, ultimately, ways to move more useful work per watt.',
    ],
    facts: [
      { k: 'Per GPU', v: '700 W – ~2 kW' },
      { k: 'Per rack', v: '~120 kW (NVL72)' },
      { k: 'Cooling', v: 'direct liquid → immersion' },
      { k: 'Metric', v: 'tokens / joule' },
    ],
  },
]
