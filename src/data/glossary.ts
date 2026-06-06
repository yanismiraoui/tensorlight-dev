// Glossary of the jargon that gets thrown around across the guide. Each entry
// can list aliases so the <Gloss> auto-linker matches phrasing variants.
// Keep definitions to one or two tight sentences — they render in a tooltip.

export interface GlossaryEntry {
  /** Stable key. */
  id: string
  /** Canonical term shown as the tooltip heading. */
  term: string
  /** Surface forms the auto-linker should match (in addition to `term`). */
  aliases?: string[]
  def: string
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'hbm',
    term: 'HBM',
    aliases: ['High-Bandwidth Memory', 'High Bandwidth Memory'],
    def: 'High-Bandwidth Memory — DRAM dies stacked vertically and bonded next to the GPU, trading a very wide bus for enormous bandwidth at low energy per bit.',
  },
  {
    id: 'tsv',
    term: 'TSV',
    aliases: ['through-silicon vias', 'through-silicon via', 'TSVs'],
    def: 'Through-Silicon Via — a vertical copper channel drilled through a chip so stacked dies (e.g. HBM layers) can talk to each other directly.',
  },
  {
    id: 'cowos',
    term: 'CoWoS',
    aliases: ['Chip-on-Wafer-on-Substrate'],
    def: "TSMC's Chip-on-Wafer-on-Substrate advanced packaging: the GPU die and its HBM stacks sit on a silicon interposer. Its capacity, not wafers, often gates GPU output.",
  },
  {
    id: 'interposer',
    term: 'interposer',
    def: 'A silicon (or organic) baseplate carrying tens of thousands of ultra-dense traces that wire the GPU die to its HBM stacks — finer than any PCB can route.',
  },
  {
    id: 'simt',
    term: 'SIMT',
    aliases: ['Single Instruction, Multiple Threads'],
    def: 'Single Instruction, Multiple Threads — the GPU execution model where one instruction drives a whole group of threads (a warp/wavefront) in lockstep.',
  },
  {
    id: 'warp',
    term: 'warp',
    aliases: ['wavefront'],
    def: 'The smallest scheduled bundle of threads that execute together — 32 on NVIDIA (a "warp"), 64 on AMD (a "wavefront").',
  },
  {
    id: 'sm',
    term: 'Streaming Multiprocessor',
    aliases: ['Streaming Multiprocessors', 'SM'],
    def: "NVIDIA's core building block: a cluster of CUDA cores, Tensor Cores, schedulers, registers and on-chip SRAM. AMD's equivalent is a Compute Unit (CU).",
  },
  {
    id: 'nvlink',
    term: 'NVLink',
    def: "NVIDIA's high-speed GPU-to-GPU interconnect — up to 1.8 TB/s, far faster than PCIe — letting a rack of GPUs behave like one big accelerator.",
  },
  {
    id: 'infinity-fabric',
    term: 'Infinity Fabric',
    def: "AMD's on-package and chip-to-chip interconnect, its answer to NVLink for linking compute dies and GPUs into a shared fabric.",
  },
  {
    id: 'tensor-core',
    term: 'Tensor Core',
    aliases: ['Tensor Cores', 'matrix cores', 'Matrix Cores'],
    def: 'A dedicated unit that computes a small matrix multiply-accumulate every clock — the engine behind the headline "AI TFLOPS".',
  },
  {
    id: 'transformer-engine',
    term: 'Transformer Engine',
    def: "NVIDIA hardware+software that dynamically picks numeric precision (e.g. FP8) per layer to keep Tensor Cores saturated without hurting model quality.",
  },
  {
    id: 'fp8',
    term: 'FP8',
    aliases: ['FP4', 'FP16', 'low precision', 'lower precision'],
    def: 'Low-precision floating-point formats (8-, 4-bit…). Fewer bits per number roughly doubles throughput each generation, with care taken to preserve accuracy.',
  },
  {
    id: 'chiplet',
    term: 'chiplet',
    aliases: ['chiplets'],
    def: 'A smaller die combined with others in one package instead of building a single giant chip — improves yield and sidesteps the reticle limit.',
  },
  {
    id: 'reticle',
    term: 'reticle limit',
    aliases: ['reticle-limited', 'reticle'],
    def: 'The maximum area (~800 mm²) a lithography scanner can pattern in one shot — the hard ceiling on single-die size that pushes designs to chiplets and dual-die.',
  },
  {
    id: 'cuda',
    term: 'CUDA',
    def: "NVIDIA's parallel-programming platform and the software moat behind its dominance; AMD's open equivalent is ROCm.",
  },
  {
    id: 'rocm',
    term: 'ROCm',
    def: "AMD's open GPU compute software stack — its alternative to CUDA for running AI workloads on Instinct accelerators.",
  },
  {
    id: 'tdp',
    term: 'TDP',
    def: 'Thermal Design Power — the sustained heat (in watts) a chip’s cooling must remove; a proxy for how much power it draws under load.',
  },
  {
    id: 'memory-wall',
    term: 'memory wall',
    def: 'The widening gap between how fast cores compute and how fast memory can feed them — for LLM inference, bandwidth, not FLOPS, is usually the bottleneck.',
  },
  {
    id: 'serdes',
    term: 'SerDes',
    def: 'Serializer/Deserializer — the circuitry that turns parallel data into fast serial links (and back), the basis of every high-speed interconnect.',
  },
  {
    id: 'mig',
    term: 'MIG',
    aliases: ['Multi-Instance GPU'],
    def: 'Multi-Instance GPU — NVIDIA partitioning that splits one physical GPU into several isolated instances, each with its own memory and compute slice.',
  },
]

export const GLOSSARY_BY_ID: Record<string, GlossaryEntry> = Object.fromEntries(
  GLOSSARY.map((g) => [g.id, g]),
)
