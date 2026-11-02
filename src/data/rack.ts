// ---------------------------------------------------------------------------
// GB200 NVL72, the rack the /scaling page takes apart in 3D. Figures from
// NVIDIA's GB200 NVL72 page, NVIDIA's OCP contribution post (trays, NVLink
// cartridges, cables, bus bar, cooling) and ServeTheHome's tour of a DGX
// GB200 rack (slot order, switch chips per tray, copper saving ~20 kW).
// Per-GPU memory and the rack price match hardware-datacenter.ts.
// Current as of June 2026.
// ---------------------------------------------------------------------------

export type RackPart = 'rack' | 'compute' | 'nvlink' | 'cooling' | 'power'

export interface RackLayer {
  id: RackPart
  label: string
  accent: string
  blurb: string
  facts: { k: string; v: string }[]
}

export const RACK_LAYERS: RackLayer[] = [
  {
    id: 'rack',
    label: 'Whole rack',
    accent: '#00e5ff',
    blurb:
      'Seventy-two GPUs that software treats as one. Every GPU can read and write every other GPU’s memory at full NVLink speed, so the rack, not the server, is now the unit NVIDIA sells and the unit that tensor and expert parallelism are planned around.',
    facts: [
      { k: 'Chips', v: '72 Blackwell GPUs · 36 Grace CPUs' },
      { k: 'GPU memory', v: '13.4 TB HBM3e · 576 TB/s' },
      { k: 'FP4 compute', v: '1,440 PFLOPS sparse · 720 dense' },
      { k: 'Rack', v: '~120 kW · $3.0–3.9M' },
    ],
  },
  {
    id: 'compute',
    label: 'Compute trays',
    accent: '#00e5ff',
    blurb:
      'Eighteen 1U trays, ten above the switches and eight below. Each holds two GB200 superchips: a Grace CPU wired to two Blackwell GPUs over NVLink-C2C, so the CPU’s LPDDR5X works as a slower overflow pool for the GPUs.',
    facts: [
      { k: 'Per tray', v: '2 Grace CPUs · 4 Blackwell GPUs' },
      { k: 'Per GPU', v: '186 GB HBM3e · 8 TB/s' },
      { k: 'CPU ↔ GPU', v: 'NVLink-C2C · 900 GB/s' },
      { k: 'CPU memory', v: '17 TB LPDDR5X across the rack' },
    ],
  },
  {
    id: 'nvlink',
    label: 'NVLink spine',
    accent: '#a855ff',
    blurb:
      'Nine switch trays sit in the middle of the rack. Every GPU links to every switch chip, so any two GPUs are one hop apart. The links run over copper cables bundled into four cartridges at the back; skipping optical transceivers saves around 20 kW per rack, NVIDIA says.',
    facts: [
      { k: 'Switch trays', v: '9 × 1U · 2 NVLink Switch chips each' },
      { k: 'Per GPU', v: '1.8 TB/s NVLink' },
      { k: 'All-to-all', v: '130 TB/s across the rack' },
      { k: 'Cabling', v: '5,000+ copper cables · 4 cartridges' },
    ],
  },
  {
    id: 'cooling',
    label: 'Liquid cooling',
    accent: '#4d9bff',
    blurb:
      'Fans can’t move 120 kW of heat out of one rack, so every CPU, GPU and switch chip wears a cold plate. Coolant comes in cold through one manifold, picks up heat at each plate and leaves warm through the other, out to a coolant distribution unit.',
    facts: [
      { k: 'Method', v: 'Direct-to-chip cold plates' },
      { k: 'Heat removed', v: '~120 kW per rack' },
      { k: 'Plumbing', v: 'Blind-mate manifold at the back' },
      { k: 'Trays', v: 'Every tray is 1U and liquid-cooled' },
    ],
  },
  {
    id: 'power',
    label: 'Power',
    accent: '#ff7a00',
    blurb:
      'Power shelves at the top and bottom turn facility AC into DC and feed a bus bar down the back of the rack. Each tray clips onto it as it slides in, along with its coolant and NVLink connections, which takes so much force the frame needs extra steel.',
    facts: [
      { k: 'Draw', v: '~120 kW, a city block of homes' },
      { k: 'Bus bar', v: '1,400 A, twice the usual standard' },
      { k: 'Mating force', v: '6,000 lbs across the rack' },
      { k: 'Frame', v: '100+ lbs of added steel' },
    ],
  },
]
