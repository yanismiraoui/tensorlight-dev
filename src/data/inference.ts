// ---------------------------------------------------------------------------
// Models and precisions for the /inference calculators. Architecture details
// are from the model technical reports (Llama 3 herd, GPT-3, Mixtral). The
// serving techniques live in playbook.ts.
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
  /** MoE: experts per layer, and how many each token is routed to */
  experts?: number
  topK?: number
  layers: number
  /** key/value heads (1 = MQA, < heads = GQA, = heads = MHA) */
  kvHeads: number
  headDim: number
  attn: 'MHA' | 'GQA' | 'MoE'
  /** longest context the model was trained to accept, tokens */
  maxContext: number
  note: string
}

// KV-cache per token = 2 (K+V) · layers · kvHeads · headDim · bytes.
export const MODELS: ModelSpec[] = [
  { id: 'llama8b', name: 'Llama 3.1 8B', params: 8, layers: 32, kvHeads: 8, headDim: 128, attn: 'GQA', maxContext: 131072, note: 'Small, GQA — fits on a single GPU.' },
  { id: 'llama70b', name: 'Llama 3.1 70B', params: 70, layers: 80, kvHeads: 8, headDim: 128, attn: 'GQA', maxContext: 131072, note: 'The workhorse open model; GQA keeps the KV cache lean.' },
  { id: 'mixtral', name: 'Mixtral 8×7B', params: 47, active: 13, experts: 8, topK: 2, layers: 32, kvHeads: 8, headDim: 128, attn: 'MoE', maxContext: 32768, note: 'Sparse MoE — 47B in memory, but only ~13B compute per token.' },
  { id: 'llama405b', name: 'Llama 3.1 405B', params: 405, layers: 126, kvHeads: 8, headDim: 128, attn: 'GQA', maxContext: 131072, note: 'Frontier-scale dense model — weights alone span many GPUs.' },
  { id: 'gpt3', name: 'GPT-3 175B', params: 175, layers: 96, kvHeads: 96, headDim: 128, attn: 'MHA', maxContext: 2048, note: 'Classic multi-head attention (no GQA) — note how its KV cache explodes.' },
]

/**
 * Parameters (billions) one decode step reads at batch b. A dense model reads all
 * of them. A mixture-of-experts reads its shared layers plus every expert that at
 * least one of the b tokens was routed to; with top-k of E experts and routing
 * taken as uniform and independent, an expert sits idle with probability (1 − k/E)^b.
 * Mixtral (top-2 of 8): 13B at batch 1, ~33B at batch 4, all 47B by batch ~16.
 */
export function paramsRead(m: ModelSpec, b: number): number {
  if (!m.experts || !m.topK || !m.active) return m.params
  const perExpert = (m.params - m.active) / (m.experts - m.topK)
  const shared = m.active - m.topK * perExpert
  const used = m.experts * (1 - Math.pow(1 - m.topK / m.experts, b))
  return shared + used * perExpert
}

// GPUs offered in the "will it fit?" calculator (memory pulled from accelerators).
export const FIT_GPU_IDS = ['a100', 'h100', 'h200', 'b200', 'b300', 'mi300x', 'mi325x', 'mi355x']
