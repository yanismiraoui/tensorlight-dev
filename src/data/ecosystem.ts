// ---------------------------------------------------------------------------
// The AI-silicon ecosystem: who builds what, the trends, and the bottlenecks.
// Descriptions reflect the landscape as of 2026 and are intentionally concise.
// ---------------------------------------------------------------------------

export interface Company {
  name: string
  ticker?: string
  role: string
  blurb: string
}

export interface Segment {
  id: string
  title: string
  tagline: string
  accent: string
  companies: Company[]
}

export const SEGMENTS: Segment[] = [
  {
    id: 'design',
    title: 'GPU & accelerator design',
    tagline: 'The chips themselves',
    accent: '#00e5ff',
    companies: [
      { name: 'NVIDIA', ticker: 'NVDA', role: 'GPU + platform', blurb: 'The default AI platform — Hopper, Blackwell, Rubin — and crucially CUDA, the software moat. Also NVLink, networking (Mellanox), and full racks.' },
      { name: 'AMD', ticker: 'AMD', role: 'GPU', blurb: 'Instinct MI300 through MI355X, now the MI400 series (MI455X) in 72-GPU Helios racks, plus the open ROCm stack. Bets on memory capacity and chiplets to challenge NVIDIA.' },
      { name: 'Google', ticker: 'GOOGL', role: 'Custom ASIC', blurb: 'TPU — the longest-running custom AI accelerator, powering Gemini and Google Cloud.' },
      { name: 'Amazon', ticker: 'AMZN', role: 'Custom ASIC', blurb: 'Trainium and Inferentia, designed in-house by its Annapurna Labs team to cut dependence on merchant GPUs.' },
      { name: 'Broadcom', ticker: 'AVGO', role: 'Custom ASIC partner', blurb: 'Co-designs the custom XPUs for hyperscalers (incl. Google TPU) — the quiet giant of AI silicon.' },
    ],
  },
  {
    id: 'memory',
    title: 'Memory (HBM)',
    tagline: 'The bandwidth that feeds the cores',
    accent: '#ff2d9b',
    companies: [
      { name: 'SK hynix', ticker: '000660.KS', role: 'HBM leader', blurb: 'The largest HBM maker, about half of supply in mid-2026, and NVIDIA’s lead HBM3E supplier.' },
      { name: 'Micron', ticker: 'MU', role: 'HBM', blurb: 'Power-efficient HBM3E and the only US-headquartered maker; now ramping HBM4.' },
      { name: 'Samsung', ticker: '005930.KS', role: 'HBM + foundry', blurb: 'First to mass-ship HBM4 (February 2026), back to about a third of HBM supply, and its own foundry for vertical integration.' },
    ],
  },
  {
    id: 'interconnect',
    title: 'Interconnect, SerDes & optics',
    tagline: 'Wiring thousands of GPUs into one',
    accent: '#a855ff',
    companies: [
      { name: 'Broadcom', ticker: 'AVGO', role: 'Switching + optics', blurb: 'Tomahawk/Jericho switches, custom SerDes, and co-packaged optics — the backbone of AI networks.' },
      { name: 'Marvell', ticker: 'MRVL', role: 'Custom + optics', blurb: 'Custom silicon, electro-optics, and the DSPs inside optical modules linking racks.' },
      { name: 'Credo', ticker: 'CRDO', role: 'Connectivity', blurb: 'Active Electrical Cables (AECs) and SerDes — cheap, reliable copper links inside the rack.' },
      { name: 'Astera Labs', ticker: 'ALAB', role: 'Connectivity', blurb: 'PCIe/CXL retimers and fabric switches that keep high-speed links clean across the system.' },
    ],
  },
  {
    id: 'foundry',
    title: 'Foundry & advanced packaging',
    tagline: 'Where silicon and stacks become a chip',
    accent: '#76ff03',
    companies: [
      { name: 'TSMC', ticker: 'TSM', role: 'Foundry + CoWoS', blurb: 'Fabricates nearly every leading-edge AI die and owns CoWoS packaging — the gating capacity for the whole industry.' },
      { name: 'ASML', ticker: 'ASML', role: 'Litho tools', blurb: 'Sole maker of EUV lithography machines — no EUV, no leading-edge AI chips.' },
      { name: 'Intel', ticker: 'INTC', role: 'Foundry + packaging', blurb: 'EMIB/Foveros packaging and Foundry ambitions; a potential second source for advanced packaging.' },
    ],
  },
  {
    id: 'ip',
    title: 'IP & design enablement',
    tagline: 'The building blocks and tools',
    accent: '#ff7a00',
    companies: [
      { name: 'Arm', ticker: 'ARM', role: 'CPU IP', blurb: 'The CPU cores in Grace, Vera and the hyperscalers’ own host CPUs (Graviton, Axion, Cobalt); licensing model touches nearly every chip.' },
      { name: 'Rambus', ticker: 'RMBS', role: 'Memory IP', blurb: 'HBM/memory controller IP, interface PHYs, and security IP licensed into accelerators.' },
      { name: 'Synopsys', ticker: 'SNPS', role: 'EDA + IP', blurb: 'The EDA software and IP libraries used to design and verify the chips themselves.' },
      { name: 'Cadence', ticker: 'CDNS', role: 'EDA + IP', blurb: 'The other EDA pillar — simulation, place-and-route, and high-speed interface IP.' },
    ],
  },
]

export interface Trend {
  title: string
  blurb: string
}

export const TRENDS: Trend[] = [
  { title: 'Precision keeps shrinking', blurb: 'FP16 → FP8 → FP4. Each step roughly doubles throughput by spending fewer bits per number — microscaling formats make it safe for inference.' },
  { title: 'The package is the chip', blurb: 'Reticle limits are here, so progress comes from chiplets, 3D hybrid bonding, and dual-die GPUs — assembled, not etched.' },
  { title: 'Memory is the product', blurb: 'HBM capacity and bandwidth, not FLOPS, increasingly define a chip. HBM4 doubles the interface to 2048-bit.' },
  { title: 'Scale-up gets an open rival', blurb: 'NVLink made the rack a single GPU; UALink and Ethernet for scale-up (OCP’s ESUN) are the industry’s open answer, with Ultra Ethernet covering scale-out.' },
  { title: 'Light enters the rack', blurb: 'Co-packaged optics move fiber next to the switch ASIC to beat the power and reach limits of copper.' },
  { title: 'Liquid by default', blurb: 'At 1 kW+ per GPU and 120 kW+ per rack, direct-to-chip liquid cooling becomes standard, not exotic.' },
  { title: 'Custom silicon rises', blurb: 'Hyperscalers (TPU, Trainium, MTIA) co-design XPUs with Broadcom/Marvell to escape merchant-GPU margins.' },
  { title: 'Software is the moat', blurb: 'CUDA’s maturity is NVIDIA’s deepest advantage; ROCm, Triton, and compilers are the real battleground.' },
]

export interface Bottleneck {
  title: string
  severity: number // 0..1
  blurb: string
}

export const BOTTLENECKS: Bottleneck[] = [
  { title: 'HBM supply', severity: 0.95, blurb: 'Only three makers, brutal yields on tall stacks, and demand far above supply. Often the gating part of a GPU.' },
  { title: 'CoWoS packaging', severity: 0.9, blurb: 'Advanced packaging capacity at TSMC has repeatedly capped how many accelerators can ship — not wafer starts.' },
  { title: 'Power & cooling', severity: 0.82, blurb: 'Grid interconnects, substation lead-times, and heat removal increasingly limit how fast clusters can grow.' },
  { title: 'Interconnect bandwidth', severity: 0.7, blurb: 'At scale, GPU-to-GPU communication — not compute — bounds training efficiency. SerDes and optics are strategic.' },
  { title: 'The memory wall', severity: 0.68, blurb: 'Compute has outrun bandwidth for years; inference is throttled by how fast weights stream from HBM.' },
  { title: 'Software portability', severity: 0.55, blurb: 'CUDA lock-in makes switching vendors costly; the open stacks are catching up but aren’t at parity.' },
]
