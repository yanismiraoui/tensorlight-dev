// ---------------------------------------------------------------------------
// Broad AI-accelerator dataset for the scaling-curve plot. Wider than the GPU
// lineup: it spans a decade and five vendors so the exponential trend is
// visible. Figures are peak DENSE FP16/BF16 tensor/matrix throughput, memory,
// and bandwidth from vendor datasheets / architecture disclosures.
//
// Sources: NVIDIA Volta/Ampere/Hopper/Blackwell whitepapers & datasheets;
// AMD CDNA / CDNA2 / CDNA3 / CDNA4 docs; Google Cloud TPU documentation;
// Intel Gaudi 2/3 briefs; AWS Neuron (Trainium2) docs. Current as of November 2026.
// Transistor counts are null where the vendor doesn't disclose them (TPUs,
// Gaudi, Trainium). Projected = announced, not yet shipping silicon.
// ---------------------------------------------------------------------------

export type AccelVendor = 'NVIDIA' | 'AMD' | 'Google' | 'Intel' | 'AWS'

export interface Accelerator {
  id: string
  name: string
  vendor: AccelVendor
  year: number
  /** peak dense FP16 / BF16 tensor (matrix) throughput, TFLOPS */
  compute: number
  /** on-package memory, GB */
  memory: number
  /** memory bandwidth, TB/s */
  bandwidth: number
  /** transistors in billions, or null when undisclosed */
  transistors: number | null
  /** shown by default in the plot */
  featured?: boolean
  /** announced / projected rather than shipping */
  projected?: boolean
  /** short note shown in the point tooltip */
  note?: string
}

export const VENDOR_ORDER: AccelVendor[] = ['NVIDIA', 'AMD', 'Google', 'Intel', 'AWS']

export const VENDOR_COLOR: Record<AccelVendor, string> = {
  NVIDIA: '#76ff03',
  AMD: '#ff2965',
  Google: '#00b4ff',
  Intel: '#a855ff',
  AWS: '#ff9d00',
}

export const ACCELERATORS: Accelerator[] = [
  // ---- NVIDIA -------------------------------------------------------------
  { id: 'p100', name: 'P100', vendor: 'NVIDIA', year: 2016, compute: 21, memory: 16, bandwidth: 0.73, transistors: 15.3, note: 'Pascal — first HBM2 GPU, no Tensor Cores (FP16 vector).' },
  { id: 'v100', name: 'V100', vendor: 'NVIDIA', year: 2017, compute: 125, memory: 16, bandwidth: 0.9, transistors: 21.1, featured: true, note: 'Volta — the first Tensor Cores (32 GB version from 2018).' },
  { id: 'a100', name: 'A100', vendor: 'NVIDIA', year: 2020, compute: 312, memory: 80, bandwidth: 2.04, transistors: 54.2, featured: true, note: 'Ampere — scaled the transformer era.' },
  { id: 'h100', name: 'H100', vendor: 'NVIDIA', year: 2022, compute: 989, memory: 80, bandwidth: 3.35, transistors: 80, featured: true, note: 'Hopper — FP8 Transformer Engine.' },
  { id: 'h200', name: 'H200', vendor: 'NVIDIA', year: 2024, compute: 989, memory: 141, bandwidth: 4.8, transistors: 80, featured: true, note: 'Hopper refresh — first HBM3e.' },
  { id: 'b200', name: 'B200', vendor: 'NVIDIA', year: 2024, compute: 2250, memory: 180, bandwidth: 8, transistors: 208, featured: true, note: 'Blackwell — two reticle-sized dies as one GPU (HGX B200, usable memory).' },
  { id: 'b300', name: 'B300', vendor: 'NVIDIA', year: 2025, compute: 2250, memory: 270, bandwidth: 8, transistors: 208, note: 'Blackwell Ultra — 12-high HBM3e, 13.5 PF dense FP4 (HGX B300, usable memory).' },
  { id: 'rubin', name: 'Rubin', vendor: 'NVIDIA', year: 2026, compute: 4000, memory: 288, bandwidth: 19.2, transistors: 336, note: 'Vera Rubin — HBM4, NVLink 6.' },

  // ---- AMD ----------------------------------------------------------------
  { id: 'mi100', name: 'MI100', vendor: 'AMD', year: 2020, compute: 185, memory: 32, bandwidth: 1.23, transistors: 25.6, note: 'CDNA — AMD’s first Matrix Cores.' },
  { id: 'mi250x', name: 'MI250X', vendor: 'AMD', year: 2021, compute: 383, memory: 128, bandwidth: 3.2, transistors: 58, featured: true, note: 'CDNA 2 — dual-die, powered Frontier.' },
  { id: 'mi300x', name: 'MI300X', vendor: 'AMD', year: 2023, compute: 1307, memory: 192, bandwidth: 5.3, transistors: 153, featured: true, note: 'CDNA 3 — 8 compute dies hybrid-bonded on 4 I/O dies.' },
  { id: 'mi325x', name: 'MI325X', vendor: 'AMD', year: 2024, compute: 1307, memory: 256, bandwidth: 6, transistors: 153, note: 'CDNA 3 — memory-maxed refresh, 256 GB HBM3e.' },
  { id: 'mi355x', name: 'MI355X', vendor: 'AMD', year: 2025, compute: 2516, memory: 288, bandwidth: 8, transistors: 185, featured: true, note: 'CDNA 4 — native FP6/FP4, Blackwell-class.' },
  { id: 'mi400', name: 'MI455X', vendor: 'AMD', year: 2026, compute: 5000, memory: 432, bandwidth: 23.3, transistors: 320, note: 'CDNA 5 (MI400 series) — HBM4, heart of the Helios rack. BF16 is an estimate; AMD publishes FP8/FP4.' },

  // ---- Google TPU (transistor counts undisclosed) -------------------------
  { id: 'tpu-v4', name: 'TPU v4', vendor: 'Google', year: 2021, compute: 275, memory: 32, bandwidth: 1.2, transistors: null, featured: true, note: 'BF16 MXU, 3D-torus pods.' },
  { id: 'tpu-v5e', name: 'TPU v5e', vendor: 'Google', year: 2023, compute: 197, memory: 16, bandwidth: 0.82, transistors: null, note: 'Cost-efficient inference TPU.' },
  { id: 'tpu-v5p', name: 'TPU v5p', vendor: 'Google', year: 2023, compute: 459, memory: 95, bandwidth: 2.77, transistors: null, featured: true, note: 'Flagship training TPU.' },
  { id: 'tpu-v6e', name: 'TPU v6e', vendor: 'Google', year: 2024, compute: 918, memory: 32, bandwidth: 1.64, transistors: null, note: 'Trillium — 256×256 MXU, 4.7× v5e.' },
  { id: 'ironwood', name: 'Ironwood', vendor: 'Google', year: 2025, compute: 2307, memory: 192, bandwidth: 7.37, transistors: null, note: 'TPU v7 — inference-first, 192 GB HBM3e.' },

  // ---- Intel --------------------------------------------------------------
  { id: 'gaudi2', name: 'Gaudi 2', vendor: 'Intel', year: 2022, compute: 432, memory: 96, bandwidth: 2.45, transistors: null, note: 'Habana BF16 MME.' },
  { id: 'gaudi3', name: 'Gaudi 3', vendor: 'Intel', year: 2024, compute: 1835, memory: 128, bandwidth: 3.7, transistors: null, note: '128 GB HBM2e — 4× BF16 over Gaudi 2.' },

  // ---- AWS ----------------------------------------------------------------
  { id: 'trainium2', name: 'Trainium2', vendor: 'AWS', year: 2024, compute: 667, memory: 96, bandwidth: 2.9, transistors: null, note: 'Amazon’s in-house training chip (8 NeuronCores).' },
]
