// Tickers tracked on the Markets page, grouped by role in the AI-silicon stack.
// `snapshot` is an offline fallback used only when the live fetch fails: the
// price and day change on 12 November 2026, and `spark` the quarterly closes
// over the three years before, so the UI always has a real shape to draw.

export interface Ticker {
  symbol: string
  name: string
  group: string
  desc: string
  snapshot: { price: number; changePct: number; spark: number[] }
}

export const TICKERS: Ticker[] = [
  { symbol: 'NVDA', name: 'NVIDIA', group: 'GPU / platform', desc: 'The default AI platform — GPUs (Hopper, Blackwell, Rubin), NVLink, networking, and the CUDA software moat.', snapshot: { price: 164, changePct: -5.4, spark: [117, 133, 120, 109, 178, 202, 191, 200, 201, 205, 174, 164] } },
  { symbol: 'AMD', name: 'AMD', group: 'GPU / platform', desc: 'The challenger: Instinct MI300 to MI455X GPUs, Helios racks and the open ROCm stack, betting on memory and chiplets.', snapshot: { price: 586, changePct: 5.9, spark: [144, 144, 116, 97, 176, 256, 237, 354, 476, 505, 553, 586] } },
  { symbol: 'AVGO', name: 'Broadcom', group: 'ASIC / networking', desc: 'Co-designs hyperscaler custom XPUs and supplies the switches, SerDes and optics behind AI networks.', snapshot: { price: 363, changePct: 5.3, spark: [161, 170, 221, 192, 294, 370, 331, 417, 389, 326, 345, 363] } },
  { symbol: 'MRVL', name: 'Marvell', group: 'ASIC / optics', desc: 'Custom silicon and electro-optics, including the DSPs inside the optical modules linking racks.', snapshot: { price: 165, changePct: -2.0, spark: [67, 80, 113, 58, 80, 94, 79, 165, 188, 196, 169, 165] } },
  { symbol: 'MU', name: 'Micron', group: 'HBM / memory', desc: 'One of three HBM makers and the only US-headquartered one; power-efficient HBM3E, ramping HBM4.', snapshot: { price: 794, changePct: -2.1, spark: [110, 100, 91, 77, 109, 224, 415, 517, 823, 885, 811, 794] } },
  { symbol: 'TSM', name: 'TSMC (ADR)', group: 'Foundry / packaging', desc: 'Fabricates nearly every leading-edge AI die and owns CoWoS packaging — the industry’s gating capacity.', snapshot: { price: 406, changePct: -1.7, spark: [166, 191, 209, 167, 242, 300, 331, 396, 404, 406, 413, 406] } },
  { symbol: 'CRDO', name: 'Credo', group: 'Connectivity', desc: 'Active Electrical Cables (AECs) and SerDes — reliable, low-power copper links inside the AI rack.', snapshot: { price: 140, changePct: -1.2, spark: [28, 38, 70, 43, 112, 188, 125, 174, 207, 151, 141, 140] } },
  { symbol: 'ALAB', name: 'Astera Labs', group: 'Connectivity', desc: 'PCIe/CXL retimers and fabric switches that keep high-speed links clean across the system.', snapshot: { price: 226, changePct: -2.0, spark: [65, 43, 103, 74, 91, 182, 158, 119, 343, 297, 231, 226] } },
  { symbol: 'RMBS', name: 'Rambus', group: 'Memory IP', desc: 'HBM/memory controller IP, interface PHYs and security IP licensed into accelerators.', snapshot: { price: 85, changePct: -0.8, spark: [51, 48, 62, 49, 74, 103, 114, 115, 91, 85, 85, 85] } },
  { symbol: 'ARM', name: 'Arm', group: 'CPU IP', desc: 'The CPU cores in Grace, Vera and the hyperscalers’ own host CPUs; its licensing touches nearly every chip.', snapshot: { price: 200, changePct: -1.7, spark: [144, 141, 160, 114, 141, 170, 105, 210, 240, 206, 203, 200] } },
  { symbol: 'ASML', name: 'ASML (NY shares)', group: 'Litho tools', desc: 'Sole maker of EUV lithography machines — no EUV, no leading-edge AI chips.', snapshot: { price: 1497, changePct: -2.5, spark: [937, 673, 739, 668, 695, 1059, 1423, 1439, 1629, 1566, 1534, 1497] } },
  { symbol: 'INTC', name: 'Intel', group: 'Foundry / packaging', desc: 'EMIB/Foveros packaging and Foundry ambitions; a potential second source for advanced packaging.', snapshot: { price: 62, changePct: -1.4, spark: [31, 22, 19.4, 20, 19.8, 40, 46, 94, 90, 66, 62, 62] } },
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
    snapshot: { price: 9.6, changePct: -4.8, spark: [3.7, 2.5, 3.0, 1.9, 7.3, 13.5, 8.6, 16.5, 10.9, 8.5, 10.1, 9.6] },
  },
  {
    symbol: 'POET',
    name: 'POET Technologies',
    group: 'Optics',
    angle: 'Co-packaged optics',
    thesis: 'An optical interposer that aims to make co-packaged optics cheap — a small-cap bet on light replacing copper in the rack.',
    desc: 'Develops the POET Optical Interposer, integrating photonics and electronics on a single platform for AI transceivers. Highly speculative small-cap leveraged to the shift toward optical interconnect.',
    snapshot: { price: 5.2, changePct: -6.2, spark: [2.9, 3.8, 4.8, 4.1, 5.5, 6.4, 5.8, 7.1, 7.0, 5.2, 5.6, 5.2] },
  },
  {
    symbol: 'CAMT',
    name: 'Camtek',
    group: 'Packaging',
    angle: 'Advanced packaging',
    thesis: 'Inspection & metrology for advanced packaging and HBM stacking — a picks-and-shovels play on CoWoS and HBM growth.',
    desc: 'Makes inspection and metrology systems used in advanced packaging — exactly the CoWoS and HBM steps that gate AI accelerator supply. Less cyclical exposure to any single chipmaker.',
    snapshot: { price: 105, changePct: -1.9, spark: [105, 80, 95, 65, 94, 124, 147, 192, 132, 117, 107, 105] },
  },
  {
    symbol: 'SITM',
    name: 'SiTime',
    group: 'Timing',
    angle: 'Precision timing',
    thesis: 'MEMS precision timing — the heartbeat clocks that keep high-speed AI fabrics and optical links in sync.',
    desc: 'MEMS-based precision timing (oscillators/clocks). As interconnect speeds climb to 800G/1.6T, jitter and timing precision matter more — SiTime is the leading non-quartz pure-play.',
    snapshot: { price: 473, changePct: 0.1, spark: [142, 169, 204, 147, 203, 290, 363, 562, 535, 447, 473, 473] },
  },
  {
    symbol: 'COHR',
    name: 'Coherent',
    group: 'Optics',
    angle: 'Optical transceivers',
    thesis: 'Lasers and optical transceivers for the 800G / 1.6T links that wire AI clusters together.',
    desc: 'A broad photonics supplier — lasers, optical components and datacom transceivers. Directly leveraged to the explosion in AI networking bandwidth between racks.',
    snapshot: { price: 233, changePct: -0.6, spark: [70, 92, 90, 64, 108, 132, 212, 320, 263, 210, 235, 233] },
  },
  {
    symbol: 'AEHR',
    name: 'Aehr Test Systems',
    group: 'Test',
    angle: 'Test & burn-in',
    thesis: 'Wafer-level test and burn-in — a tiny, volatile name leveraged to rising AI and silicon-carbide chip volumes.',
    desc: 'Supplies wafer-level test and burn-in equipment. A small-cap, highly volatile play whose fortunes swing with AI accelerator and SiC production ramps.',
    snapshot: { price: 61, changePct: -6.8, spark: [18.9, 14.1, 11.3, 8.5, 16.9, 26, 26, 91, 80, 55, 66, 61] },
  },
  {
    symbol: 'ONTO',
    name: 'Onto Innovation',
    group: 'Packaging',
    angle: 'Metrology',
    thesis: 'Process control and metrology for advanced packaging — measuring the CoWoS and HBM steps that gate accelerator supply.',
    desc: 'Inspection and metrology for advanced packaging and specialty devices. Rides the same CoWoS / HBM ramp as the foundries, with less single-customer exposure.',
    snapshot: { price: 209, changePct: -2.7, spark: [191, 198, 205, 122, 95, 135, 202, 295, 259, 202, 215, 209] },
  },
  {
    symbol: 'FORM',
    name: 'FormFactor',
    group: 'Test',
    angle: 'HBM / wafer test',
    thesis: 'Probe cards that test chips at the wafer — including the HBM and advanced-logic dies whose yields are a key constraint.',
    desc: 'The leading maker of probe cards used to test semiconductors at wafer level. Tall HBM stacks and chiplets mean more, harder testing — a quiet beneficiary of complexity.',
    snapshot: { price: 92, changePct: -3.8, spark: [54, 38, 40, 28, 28, 55, 70, 136, 106, 88, 96, 92] },
  },
  {
    symbol: 'KLIC',
    name: 'Kulicke & Soffa',
    group: 'Packaging',
    angle: 'Bonding equipment',
    thesis: 'Bonding and assembly tools, including the thermocompression bonders used to stack chiplets and HBM (hybrid bonding is in development).',
    desc: 'Supplies wire-, wedge- and advanced (thermocompression / hybrid) bonding equipment. Levered to the shift from monolithic dies to stacked, bonded packages.',
    snapshot: { price: 72, changePct: -1.9, spark: [47, 45, 44, 32, 33, 40, 57, 86, 89, 74, 73, 72] },
  },
  {
    symbol: 'LITE',
    name: 'Lumentum',
    group: 'Optics',
    angle: 'Datacenter optics',
    thesis: 'Lasers and optical components for the transceivers wiring AI clusters — a second pure-play on light in the datacenter.',
    desc: 'Photonics and lasers, with a growing datacom/AI transceiver business. Benefits from the 800G/1.6T optical interconnect build-out alongside Coherent.',
    snapshot: { price: 626, changePct: -3.5, spark: [52, 64, 85, 59, 110, 202, 392, 902, 714, 841, 648, 626] },
  },
  {
    symbol: 'MOD',
    name: 'Modine',
    group: 'Cooling',
    angle: 'Liquid cooling',
    thesis: 'Thermal management and coolant-distribution units — the heat-removal plumbing for 100 kW+ AI racks.',
    desc: 'Makes thermal-management systems, including datacenter coolant distribution units (CDUs). A direct, less-obvious beneficiary of the move to liquid-cooled AI racks.',
    snapshot: { price: 106, changePct: -0.7, spark: [118, 118, 101, 82, 135, 153, 185, 255, 201, 130, 107, 106] },
  },
  {
    symbol: 'MPWR',
    name: 'Monolithic Power',
    group: 'Power',
    angle: 'GPU power delivery',
    thesis: 'High-density power-management chips that sit on the GPU board, converting board power to the hundreds of amps the die draws.',
    desc: 'Power-management ICs, increasingly designed into AI accelerator boards and servers. Larger than the others here, but a clean read on per-GPU power delivery.',
    snapshot: { price: 1434, changePct: -2.9, spark: [863, 759, 637, 593, 711, 1005, 1124, 1614, 1426, 1212, 1479, 1434] },
  },
]

export const ALL_TICKERS: Ticker[] = [...TICKERS, ...WATCH]
