// Tickers tracked on the Markets page, grouped by role in the AI-silicon stack.
// `snapshot` is an offline fallback (approximate, ~mid-2026) used only when the
// live fetch fails. `spark` is a coarse multi-year trend (normalized-ish closes)
// just so the UI always has a shape to draw.

export interface Ticker {
  symbol: string
  name: string
  group: string
  desc: string
  snapshot: { price: number; changePct: number; spark: number[] }
}

export const TICKERS: Ticker[] = [
  { symbol: 'NVDA', name: 'NVIDIA', group: 'GPU / platform', desc: 'The default AI platform — GPUs (Hopper, Blackwell, Rubin), NVLink, networking, and the CUDA software moat.', snapshot: { price: 168, changePct: 1.8, spark: [13, 13, 15, 20, 30, 49, 80, 124, 138, 132, 150, 168] } },
  { symbol: 'AMD', name: 'AMD', group: 'GPU / platform', desc: 'The challenger: Instinct MI300/MI325/MI350 GPUs and the open ROCm stack, betting on memory and chiplets.', snapshot: { price: 175, changePct: -0.6, spark: [85, 78, 64, 75, 110, 140, 122, 170, 165, 150, 162, 175] } },
  { symbol: 'AVGO', name: 'Broadcom', group: 'ASIC / networking', desc: 'Co-designs hyperscaler custom XPUs and supplies the switches, SerDes and optics behind AI networks.', snapshot: { price: 245, changePct: 1.1, spark: [48, 55, 60, 58, 92, 115, 140, 165, 180, 200, 225, 245] } },
  { symbol: 'MRVL', name: 'Marvell', group: 'ASIC / optics', desc: 'Custom silicon and electro-optics, including the DSPs inside the optical modules linking racks.', snapshot: { price: 92, changePct: 0.9, spark: [42, 48, 44, 52, 60, 72, 65, 88, 95, 78, 85, 92] } },
  { symbol: 'MU', name: 'Micron', group: 'HBM / memory', desc: 'One of three HBM makers and the only US-headquartered one; power-efficient HBM3E, ramping HBM4.', snapshot: { price: 138, changePct: 2.3, spark: [55, 60, 52, 70, 85, 95, 105, 120, 110, 125, 132, 138] } },
  { symbol: 'TSM', name: 'TSMC (ADR)', group: 'Foundry / packaging', desc: 'Fabricates nearly every leading-edge AI die and owns CoWoS packaging — the industry’s gating capacity.', snapshot: { price: 205, changePct: 0.7, spark: [90, 95, 88, 105, 120, 135, 150, 170, 185, 175, 195, 205] } },
  { symbol: 'CRDO', name: 'Credo', group: 'Connectivity', desc: 'Active Electrical Cables (AECs) and SerDes — reliable, low-power copper links inside the AI rack.', snapshot: { price: 78, changePct: 3.1, spark: [12, 14, 11, 18, 25, 32, 40, 55, 62, 58, 70, 78] } },
  { symbol: 'ALAB', name: 'Astera Labs', group: 'Connectivity', desc: 'PCIe/CXL retimers and fabric switches that keep high-speed links clean across the system.', snapshot: { price: 96, changePct: 2.0, spark: [36, 52, 70, 60, 80, 95, 110, 90, 85, 92, 96, 96] } },
  { symbol: 'RMBS', name: 'Rambus', group: 'Memory IP', desc: 'HBM/memory controller IP, interface PHYs and security IP licensed into accelerators.', snapshot: { price: 72, changePct: 0.4, spark: [22, 25, 28, 32, 40, 48, 55, 60, 65, 62, 70, 72] } },
  { symbol: 'ARM', name: 'Arm', group: 'CPU IP', desc: 'The CPU cores in Grace and most AI host processors; its licensing touches nearly every chip.', snapshot: { price: 148, changePct: 1.2, spark: [52, 68, 90, 110, 130, 120, 140, 155, 145, 150, 146, 148] } },
  { symbol: 'ASML', name: 'ASML (ADR)', group: 'Litho tools', desc: 'Sole maker of EUV lithography machines — no EUV, no leading-edge AI chips.', snapshot: { price: 880, changePct: 0.5, spark: [560, 600, 580, 650, 720, 780, 820, 900, 950, 860, 870, 880] } },
  { symbol: 'INTC', name: 'Intel', group: 'Foundry / packaging', desc: 'EMIB/Foveros packaging and Foundry ambitions; a potential second source for advanced packaging.', snapshot: { price: 24, changePct: -1.4, spark: [50, 48, 42, 36, 30, 28, 32, 26, 22, 25, 23, 24] } },
]

/** "On the radar" — smaller, less-famous names leveraged to AI's bottlenecks.
 *  Higher-beta, more speculative than the core list. */
export interface WatchTicker extends Ticker {
  angle: string // the bottleneck they play into
  thesis: string // why they could scale up
}

export const WATCH: WatchTicker[] = [
  {
    symbol: 'NVTS',
    name: 'Navitas Semiconductor',
    group: 'Power',
    angle: 'Power delivery',
    thesis: 'GaN & SiC power chips for the 800V, high-density power delivery that 1 kW+ GPUs and 120 kW racks demand.',
    desc: 'Gallium-nitride and silicon-carbide power semiconductors. As GPU racks push past 100 kW, efficient high-voltage power conversion becomes a bottleneck — Navitas is a small, volatile pure-play on it.',
    snapshot: { price: 6, changePct: 0, spark: [7, 9, 6, 4, 3, 2.5, 3.5, 5, 7, 6, 5.5, 6] },
  },
  {
    symbol: 'POET',
    name: 'POET Technologies',
    group: 'Optics',
    angle: 'Co-packaged optics',
    thesis: 'An optical interposer that aims to make co-packaged optics cheap — a micro-cap bet on light replacing copper in the rack.',
    desc: 'Develops the POET Optical Interposer, integrating photonics and electronics on a single platform for AI transceivers. Highly speculative micro-cap leveraged to the shift toward optical interconnect.',
    snapshot: { price: 6, changePct: 0, spark: [3, 4, 2.5, 2, 3, 5, 7, 6, 4, 5, 6, 6] },
  },
  {
    symbol: 'CAMT',
    name: 'Camtek',
    group: 'Packaging',
    angle: 'Advanced packaging',
    thesis: 'Inspection & metrology for advanced packaging and HBM stacking — a picks-and-shovels play on CoWoS and HBM growth.',
    desc: 'Makes inspection and metrology systems used in advanced packaging — exactly the CoWoS and HBM steps that gate AI accelerator supply. Less cyclical exposure to any single chipmaker.',
    snapshot: { price: 110, changePct: 0, spark: [30, 38, 35, 48, 62, 75, 90, 105, 95, 100, 108, 110] },
  },
  {
    symbol: 'SITM',
    name: 'SiTime',
    group: 'Timing',
    angle: 'Precision timing',
    thesis: 'MEMS precision timing — the heartbeat clocks that keep high-speed AI fabrics and optical links in sync.',
    desc: 'MEMS-based precision timing (oscillators/clocks). As interconnect speeds climb to 800G/1.6T, jitter and timing precision matter more — SiTime is the leading non-quartz pure-play.',
    snapshot: { price: 190, changePct: 0, spark: [70, 110, 95, 130, 165, 220, 240, 200, 180, 195, 188, 190] },
  },
  {
    symbol: 'COHR',
    name: 'Coherent',
    group: 'Optics',
    angle: 'Optical transceivers',
    thesis: 'Lasers and optical transceivers for the 800G / 1.6T links that wire AI clusters together.',
    desc: 'A broad photonics supplier — lasers, optical components and datacom transceivers. Directly leveraged to the explosion in AI networking bandwidth between racks.',
    snapshot: { price: 95, changePct: 0, spark: [35, 42, 33, 45, 60, 78, 90, 105, 88, 92, 96, 95] },
  },
  {
    symbol: 'AEHR',
    name: 'Aehr Test Systems',
    group: 'Test',
    angle: 'Test & burn-in',
    thesis: 'Wafer-level test and burn-in — a tiny, volatile name leveraged to rising AI and silicon-carbide chip volumes.',
    desc: 'Supplies wafer-level test and burn-in equipment. A micro-cap, highly volatile play whose fortunes swing with AI accelerator and SiC production ramps.',
    snapshot: { price: 16, changePct: 0, spark: [12, 22, 35, 28, 18, 14, 11, 15, 20, 17, 15, 16] },
  },
  {
    symbol: 'ONTO',
    name: 'Onto Innovation',
    group: 'Packaging',
    angle: 'Metrology',
    thesis: 'Process control and metrology for advanced packaging — measuring the CoWoS and HBM steps that gate accelerator supply.',
    desc: 'Inspection and metrology for advanced packaging and specialty devices. Rides the same CoWoS / HBM ramp as the foundries, with less single-customer exposure.',
    snapshot: { price: 185, changePct: 0, spark: [55, 70, 62, 85, 110, 135, 160, 200, 175, 180, 190, 185] },
  },
  {
    symbol: 'FORM',
    name: 'FormFactor',
    group: 'Test',
    angle: 'HBM / wafer test',
    thesis: 'Probe cards that test chips at the wafer — including the HBM and advanced-logic dies whose yields are a key constraint.',
    desc: 'The leading maker of probe cards used to test semiconductors at wafer level. Tall HBM stacks and chiplets mean more, harder testing — a quiet beneficiary of complexity.',
    snapshot: { price: 48, changePct: 0, spark: [28, 35, 30, 40, 45, 52, 44, 55, 50, 47, 49, 48] },
  },
  {
    symbol: 'KLIC',
    name: 'Kulicke & Soffa',
    group: 'Packaging',
    angle: 'Bonding equipment',
    thesis: 'Bonding and assembly tools — including the hybrid-bonding tech that stacks chiplets and HBM in 3D.',
    desc: 'Supplies wire-, wedge- and advanced (thermocompression / hybrid) bonding equipment. Levered to the shift from monolithic dies to stacked, bonded packages.',
    snapshot: { price: 45, changePct: 0, spark: [42, 55, 48, 60, 52, 46, 50, 58, 47, 44, 46, 45] },
  },
  {
    symbol: 'LITE',
    name: 'Lumentum',
    group: 'Optics',
    angle: 'Datacenter optics',
    thesis: 'Lasers and optical components for the transceivers wiring AI clusters — a second pure-play on light in the datacenter.',
    desc: 'Photonics and lasers, with a growing datacom/AI transceiver business. Benefits from the 800G/1.6T optical interconnect build-out alongside Coherent.',
    snapshot: { price: 95, changePct: 0, spark: [45, 52, 40, 55, 70, 85, 78, 100, 92, 88, 96, 95] },
  },
  {
    symbol: 'MOD',
    name: 'Modine',
    group: 'Cooling',
    angle: 'Liquid cooling',
    thesis: 'Thermal management and coolant-distribution units — the heat-removal plumbing for 100 kW+ AI racks.',
    desc: 'Makes thermal-management systems, including datacenter coolant distribution units (CDUs). A direct, less-obvious beneficiary of the move to liquid-cooled AI racks.',
    snapshot: { price: 110, changePct: 0, spark: [25, 35, 45, 60, 80, 95, 120, 105, 100, 108, 112, 110] },
  },
  {
    symbol: 'MPWR',
    name: 'Monolithic Power',
    group: 'Power',
    angle: 'GPU power delivery',
    thesis: 'High-density power-management chips that sit on the GPU board, converting board power to the hundreds of amps the die draws.',
    desc: 'Power-management ICs, increasingly designed into AI accelerator boards and servers. Larger than the others here, but a clean read on per-GPU power delivery.',
    snapshot: { price: 760, changePct: 0, spark: [300, 420, 380, 500, 620, 720, 680, 820, 760, 740, 770, 760] },
  },
]

export const ALL_TICKERS: Ticker[] = [...TICKERS, ...WATCH]
