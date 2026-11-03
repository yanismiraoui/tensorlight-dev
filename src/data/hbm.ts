// ---------------------------------------------------------------------------
// HBM (High-Bandwidth Memory) deep-dive data.
// Figures are approximate, per-stack, headline JEDEC/vendor numbers — meant for
// relative comparison of generations, not exact part specs.
// ---------------------------------------------------------------------------

export interface HbmGen {
  name: string
  year: string
  pin: string // per-pin data rate
  perStack: string // peak bandwidth per stack
  perStackTBs: number // numeric TB/s for bars
  maxStack: string // max capacity per stack
  bus: string // interface width per stack
  used: string // notable products
  accent: string
}

export const HBM_GENS: HbmGen[] = [
  {
    name: 'HBM2',
    year: '2016',
    pin: '2.0 Gbps',
    perStack: '256 GB/s',
    perStackTBs: 0.256,
    maxStack: '8 GB',
    bus: '1024-bit',
    used: 'Tesla P100 / V100',
    accent: '#39ff14',
  },
  {
    name: 'HBM2E',
    year: '2020',
    pin: '3.6 Gbps',
    perStack: '~460 GB/s',
    perStackTBs: 0.46,
    maxStack: '16 GB',
    bus: '1024-bit',
    used: 'A100',
    accent: '#00e5ff',
  },
  {
    name: 'HBM3',
    year: '2022',
    pin: '6.4 Gbps',
    perStack: '~820 GB/s',
    perStackTBs: 0.82,
    maxStack: '24 GB',
    bus: '1024-bit',
    used: 'H100 / MI300X',
    accent: '#a855ff',
  },
  {
    name: 'HBM3E',
    year: '2024',
    pin: '9.2–9.8 Gbps',
    perStack: '~1.2 TB/s',
    perStackTBs: 1.2,
    maxStack: '36 GB',
    bus: '1024-bit',
    used: 'H200 / B200 / MI325X',
    accent: '#ff2d9b',
  },
  {
    name: 'HBM4',
    year: '2026',
    pin: '~8 Gbps',
    perStack: '~2 TB/s',
    perStackTBs: 2.0,
    maxStack: '48 GB+',
    bus: '2048-bit',
    used: 'Rubin / MI400 era',
    accent: '#ff7a00',
  },
]

export const HBM_MAKERS = [
  {
    name: 'SK hynix',
    ticker: '000660.KS',
    note: 'HBM3E leader and NVIDIA’s lead supplier; first to ship 12-Hi HBM3E.',
  },
  {
    name: 'Micron',
    ticker: 'MU',
    note: 'Fast follower with power-efficient HBM3E; the only US-based maker.',
  },
  {
    name: 'Samsung',
    ticker: '005930.KS',
    note: 'Huge capacity and HBM4 ambitions; racing on qualification.',
  },
]

// Top-to-bottom anatomy of a single HBM stack.
export const HBM_LAYERS: { name: string; note: string }[] = [
  { name: 'DRAM dies × 8–16', note: 'Thinned memory dies stacked vertically — the “Hi” in 8-Hi / 12-Hi / 16-Hi.' },
  { name: 'Through-silicon vias', note: 'Thousands of vertical copper vias (TSVs) carry data straight up through the stack.' },
  { name: 'Base logic die', note: 'The controller at the bottom. In HBM4 it’s custom-built, sometimes on the GPU’s own process.' },
  { name: 'Microbumps', note: 'A dense array of tiny solder bumps connecting the stack down to the interposer.' },
  { name: 'Silicon interposer', note: 'Routes the 1024-bit (HBM4: 2048-bit) bus the few millimetres to the GPU die.' },
  { name: 'Package substrate', note: 'Carries the whole CoWoS assembly — GPU + stacks — out to the board.' },
]

// The "memory wall": compute has outrun bandwidth. Rough relative growth since
// 2016 (P100 → 2026), for illustration.
export const WALL = [
  { label: 'Peak compute (low precision)', mult: '≈ 1000×', frac: 1.0 },
  { label: 'Memory bandwidth', mult: '≈ 50×', frac: 0.18 },
  { label: 'Memory capacity', mult: '≈ 27×', frac: 0.12 },
]

export const HBM_FACTS = [
  { k: 'Why it exists', v: 'LLM inference is memory-bound — weights must stream past the cores for every token.' },
  { k: 'The trick', v: 'Go wide, not fast: a 1024-bit bus per stack at modest clocks beats a narrow fast one on energy/bit.' },
  { k: 'The catch', v: 'Only 3 makers, brutal yields on tall stacks, and demand far above supply — a core AI bottleneck.' },
  { k: 'Next', v: 'HBM4 doubles the interface to 2048-bit and co-designs the base die with the GPU.' },
]

// ---------------------------------------------------------------------------
// The stack explorer's model. Four published inputs per generation, and the
// per-stack numbers above follow from them:
//   bandwidth = bus bits × pin rate ÷ 8      HBM3: 1024 × 6.4 ÷ 8 = 819 GB/s
//   capacity  = dies × die density ÷ 8       HBM3E: 12 × 24 Gb ÷ 8 = 36 GB
// Pin rates are the JEDEC/vendor headline speeds (HBM3E taken at 9.6 Gb/s, the
// middle of shipping parts); die counts and densities are the tallest stacks
// that shipped in volume for each generation.
// ---------------------------------------------------------------------------

export interface HbmModel {
  name: string
  pinGbps: number
  busBits: number
  dies: number
  dieGb: number
  note: string
}

export const HBM_MODEL: HbmModel[] = [
  { name: 'HBM2', pinGbps: 2.0, busBits: 1024, dies: 8, dieGb: 8,
    note: 'The first HBM in a data-centre GPU: Tesla P100 sat four stacks beside its die on one interposer.' },
  { name: 'HBM2E', pinGbps: 3.6, busBits: 1024, dies: 8, dieGb: 16,
    note: 'Twice the die density and a faster pin. A100 80GB reads five of these stacks at once.' },
  { name: 'HBM3', pinGbps: 6.4, busBits: 1024, dies: 12, dieGb: 16,
    note: 'Pin speed nearly doubles and stacks grow to 12 dies. H100 SXM reads five stacks at 3.35 TB/s.' },
  { name: 'HBM3E', pinGbps: 9.6, busBits: 1024, dies: 12, dieGb: 24,
    note: 'Today’s workhorse. B200 carries eight stacks: 192 GB at 8 TB/s.' },
  { name: 'HBM4', pinGbps: 8.0, busBits: 2048, dies: 16, dieGb: 24,
    note: 'The bus doubles to 2048 bits, so bandwidth jumps even at a slower pin. Rubin is the first GPU built around it.' },
]

export function stackAt(m: HbmModel) {
  const gbs = (m.busBits * m.pinGbps) / 8
  const gb = (m.dies * m.dieGb) / 8
  return { gbs, gb, readMs: (gb / gbs) * 1000 }
}
