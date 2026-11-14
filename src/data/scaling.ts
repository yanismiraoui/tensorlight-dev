// ---------------------------------------------------------------------------
// Distributed-training content for the /scaling page. Grounded in the standard
// references: Megatron-LM (Shoeybi et al. 2019), GPipe (Huang et al. 2018),
// ZeRO (Rajbhandari et al. 2019), the Switch Transformer (Fedus et al. 2021),
// Chinchilla scaling laws (Hoffmann et al. 2022), and Google's PaLM (which
// introduced Model FLOPs Utilization). Current as of November 2026.
// ---------------------------------------------------------------------------

export interface ParallelDim {
  id: string
  name: string
  tag: string
  accent: string
  /** what gets divided across GPUs */
  splits: string
  /** what has to be exchanged, and how often */
  communicates: string
  /** when you reach for it */
  when: string
  blurb: string
}

export const PARALLELISM: ParallelDim[] = [
  {
    id: 'data',
    name: 'Data parallel',
    tag: 'Replicate the model',
    accent: '#00e5ff',
    splits: 'The batch — each GPU holds a full copy of the model and trains on a different slice of data.',
    communicates: 'An all-reduce of gradients every step, so all replicas stay in sync.',
    when: 'Almost always the first axis — simple and scales well until the model no longer fits on one GPU.',
    blurb:
      'The workhorse. Replicate the weights, fan the data out, average the gradients. ZeRO (DeepSpeed) shards the optimizer state, gradients and even parameters across the replicas to claw back the memory the copies waste.',
  },
  {
    id: 'tensor',
    name: 'Tensor parallel',
    tag: 'Split each layer',
    accent: '#ff2d9b',
    splits: 'Individual weight matrices — a single layer’s matmul is partitioned across several GPUs.',
    communicates: 'An all-reduce inside every layer, so it demands the fastest links (kept within an NVLink domain).',
    when: 'When one layer is too big for one GPU, or to cut latency. Megatron-LM popularised it.',
    blurb:
      'Slice the matrices themselves. Each GPU computes part of every layer and they sum the pieces back together — twice per transformer block going forward, twice more on the way back. The chattiest form of parallelism, so it lives inside a node where NVLink is fastest.',
  },
  {
    id: 'pipeline',
    name: 'Pipeline parallel',
    tag: 'Split the layers',
    accent: '#a855ff',
    splits: 'The stack of layers — each GPU (or node) owns a contiguous group of layers.',
    communicates: 'Just the activations handed from one stage to the next — relatively light.',
    when: 'To span a model across many nodes once tensor + data parallel run out of room.',
    blurb:
      'Lay the model out like an assembly line. Micro-batches flow stage to stage to keep every GPU busy; the idle gaps at the start and end of each step are the pipeline “bubble” you fight to minimise (GPipe, PipeDream).',
  },
  {
    id: 'expert',
    name: 'Expert parallel',
    tag: 'Split the experts',
    accent: '#76ff03',
    splits: 'The experts of a Mixture-of-Experts layer — different experts live on different GPUs.',
    communicates: 'An all-to-all that routes each token to its chosen expert(s) and back.',
    when: 'For sparse MoE models, where only a few experts fire per token.',
    blurb:
      'Only used by MoE models. A router sends each token to a small subset of experts, so the parameter count balloons while the compute per token stays flat — Mixtral 8×7B holds 47B parameters but activates ~13B per token.',
  },
]

export interface Fabric {
  id: string
  name: string
  scope: string
  tech: string
  bw: string
  role: string
  accent: string
}

export const FABRICS: Fabric[] = [
  {
    id: 'scaleup',
    name: 'Scale-up',
    scope: 'Inside a node / rack',
    tech: 'NVLink + NVSwitch · AMD Infinity Fabric',
    bw: 'up to ~3–3.6 TB/s per GPU (NVLink 6, UALink)',
    role: 'Tightly couples a handful — up to 72 (GB200 and Vera Rubin NVL72) — GPUs into one shared-memory domain. Carries the chatty tensor-parallel all-reduces.',
    accent: '#00e5ff',
  },
  {
    id: 'scaleout',
    name: 'Scale-out',
    scope: 'Across the datacenter',
    tech: 'InfiniBand · RoCE / Ethernet · NVIDIA Spectrum-X',
    bw: '400–800 Gb/s per GPU',
    role: 'Links thousands of nodes into one cluster. Rail-optimised topologies and RDMA keep the data-parallel gradient all-reduce from becoming the bottleneck.',
    accent: '#ff2d9b',
  },
]

// Scaling-law constants (Chinchilla / "6ND" rule of thumb).
export const SCALING = {
  /** compute-optimal tokens per parameter (Hoffmann et al. 2022) */
  tokensPerParam: 20,
  /** training FLOPs ≈ 6 · N(params) · D(tokens) */
  flopsPerParamToken: 6,
  /** a realistic sustained Model FLOPs Utilization for large runs */
  mfu: 0.4,
  /** H100 SXM dense FP16/BF16 tensor throughput, FLOP/s */
  h100Flops: 989e12,
}
