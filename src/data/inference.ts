// ---------------------------------------------------------------------------
// Inference / serving content for the /inference page. Architecture details are
// from the model technical reports (Llama 3 herd, GPT-3, Mixtral); serving
// techniques are grounded in the standard papers (vLLM/PagedAttention,
// speculative decoding, DistServe/Splitwise, GQA). Current as of June 2026.
// ---------------------------------------------------------------------------

export interface Precision {
  id: string
  label: string
  /** bytes per weight / per KV element */
  bytes: number
}

export const PRECISIONS: Precision[] = [
  { id: 'fp16', label: 'FP16 / BF16', bytes: 2 },
  { id: 'fp8', label: 'FP8 / INT8', bytes: 1 },
  { id: 'int4', label: 'INT4 / NVFP4', bytes: 0.5 },
]

export interface ModelSpec {
  id: string
  name: string
  /** total parameters, billions */
  params: number
  /** active parameters per token (MoE), billions — defaults to params */
  active?: number
  layers: number
  /** key/value heads (1 = MQA, < heads = GQA, = heads = MHA) */
  kvHeads: number
  headDim: number
  attn: 'MHA' | 'GQA' | 'MoE'
  note: string
}

// KV-cache per token = 2 (K+V) · layers · kvHeads · headDim · bytes.
export const MODELS: ModelSpec[] = [
  { id: 'llama8b', name: 'Llama 3.1 8B', params: 8, layers: 32, kvHeads: 8, headDim: 128, attn: 'GQA', note: 'Small, GQA — fits on a single GPU.' },
  { id: 'llama70b', name: 'Llama 3.1 70B', params: 70, layers: 80, kvHeads: 8, headDim: 128, attn: 'GQA', note: 'The workhorse open model; GQA keeps the KV cache lean.' },
  { id: 'mixtral', name: 'Mixtral 8×7B', params: 47, active: 13, layers: 32, kvHeads: 8, headDim: 128, attn: 'MoE', note: 'Sparse MoE — 47B in memory, but only ~13B compute per token.' },
  { id: 'llama405b', name: 'Llama 3.1 405B', params: 405, layers: 126, kvHeads: 8, headDim: 128, attn: 'GQA', note: 'Frontier-scale dense model — weights alone span many GPUs.' },
  { id: 'gpt3', name: 'GPT-3 175B', params: 175, layers: 96, kvHeads: 96, headDim: 128, attn: 'MHA', note: 'Classic multi-head attention (no GQA) — note how its KV cache explodes.' },
]

// GPUs offered in the "will it fit?" calculator (memory pulled from accelerators).
export const FIT_GPU_IDS = ['a100', 'h100', 'h200', 'b200', 'b300', 'mi300x', 'mi325x', 'mi355x']

export interface Technique {
  id: string
  name: string
  tag: string
  accent: string
  /** the headline payoff */
  gain: string
  blurb: string
}

export const TECHNIQUES: Technique[] = [
  {
    id: 'batching',
    name: 'Continuous batching',
    tag: 'Keep the GPU full',
    accent: '#00e5ff',
    gain: 'GPU utilisation ↑',
    blurb:
      'Treat the batch as a pool of slots, not a fixed group — as soon as one request finishes, another takes its place, and new prefills ride alongside ongoing decodes. The single biggest lever on serving throughput.',
  },
  {
    id: 'paged',
    name: 'PagedAttention',
    tag: 'vLLM',
    accent: '#ff2d9b',
    gain: '<4% KV waste (was 60–80%)',
    blurb:
      'Borrow virtual memory from operating systems: store the KV cache in fixed-size blocks that can live anywhere and be shared across requests. Near-zero fragmentation means far larger batches on the same GPU — 2–4× throughput.',
  },
  {
    id: 'speculative',
    name: 'Speculative decoding',
    tag: 'Draft & verify',
    accent: '#a855ff',
    gain: '2–3× faster, identical output',
    blurb:
      'A small draft model guesses several tokens ahead; the big target model checks them all in one parallel pass and keeps the ones it agrees with. Turns memory-bound decode into more useful work per weight load.',
  },
  {
    id: 'quant',
    name: 'Quantization',
    tag: 'Fewer bits',
    accent: '#76ff03',
    gain: '70B: 140 GB → 35 GB',
    blurb:
      'Store weights (and often the KV cache) in FP8 or 4-bit. Methods like AWQ and GPTQ keep accuracy by protecting the few weights that matter most — cutting memory ~2–4× and speeding up the bandwidth-bound decode.',
  },
  {
    id: 'gqa',
    name: 'GQA / MQA',
    tag: 'Shrink the KV cache',
    accent: '#ff7a00',
    gain: 'KV cache ÷ 8 or more',
    blurb:
      'Let groups of query heads share one set of key/value heads. The KV cache — the real limit on batch size and context — shrinks proportionally, with little quality loss. Standard in every modern open model.',
  },
  {
    id: 'disagg',
    name: 'Disaggregated serving',
    tag: 'Split the phases',
    accent: '#00ffd0',
    gain: 'no prefill/decode interference',
    blurb:
      'Run compute-bound prefill and memory-bound decode on separate GPU pools (Splitwise, DistServe), streaming the KV cache between them. Each phase scales independently and stops stalling the other.',
  },
]
