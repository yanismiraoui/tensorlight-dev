// First-order "what runs where" estimator for the /models page. Pure functions,
// no React, so the numbers can be checked in isolation.
//
// Memory
//   weights   = total params × bytes per param (or the official checkpoint size)
//   KV / user = (kvPerToken · ctx + kvWindowed · min(ctx, window)) × KV bytes
//   A group of n devices fits when n · memory · usable ≥ weights + users · KV/user.
//
// Speed (decode). One pass over the model produces one token for every user in
// the micro-batch. Its time is whichever is slower:
//   memory:  (weight bytes touched + KV bytes read) ÷ (d · bandwidth · ηbw)
//   compute: 2 · active params · batch ÷ (d · peak FLOPs · ηc)
// where d is the number of devices that share a fast scale-up link (NVLink,
// ICI, NeuronLink...). Beyond that domain the group pipelines across servers:
// more total throughput, not a faster pass for any one user.
//
// MoE weights touched: each parameter of a sparse model is used by a given
// token with probability a = active / total, so a batch of b tokens touches
// a fraction 1 − (1 − a)^b of the weights. One user reads only the active
// experts; a big batch ends up streaming nearly the whole model every step.
//
// Every pass also pays fixed per-layer costs (launches, synchronisation; see
// LAYER_S). Treat the result as what a well-tuned engine can approach, not a
// benchmark: real systems land below it, most of all at batch 1 on many GPUs.

import type { LlmSpec } from '../data/llms'

export interface DeviceSpec {
  id: string
  name: string
  memGB: number
  /** fraction of memory a model can use (the rest: OS, runtime, activations) */
  usable: number
  bwTBs: number
  /** dense TFLOPS by format; null when the device lacks it or the vendor doesn't say */
  bf16: number | null
  fp8: number | null
  fp4: number | null
  /** devices that pool bandwidth over a fast scale-up link */
  scaleUp: number
  /** largest group we'll model for this device */
  maxGroup: number
  /** datacenter parts come in powers of two then whole 8-GPU servers; desk-side parts in any count */
  grouping: 'server' | 'any'
  /** board or chip power, null when undisclosed */
  watts: number | null
  /** purchase price per device, USD (midpoint estimate), null if not sold */
  priceUSD: number | null
  /** cheapest public on-demand rental, USD per device-hour */
  rentUSDhr?: number | null
}

export interface WeightPrec {
  id: string
  label: string
  /** bits per parameter including scales; null = use the official checkpoint */
  bits: number | null
  note: string
}

export const WEIGHT_PRECS: WeightPrec[] = [
  { id: 'native', label: 'As released', bits: null, note: 'The official checkpoint, in whatever mix of formats the lab shipped.' },
  { id: 'bf16', label: 'BF16', bits: 16, note: 'Full 16-bit weights: the reference quality.' },
  { id: 'fp8', label: 'FP8', bits: 8, note: 'Near-lossless for most modern models; the default for serving.' },
  { id: 'q4', label: '4-bit', bits: 4.5, note: 'NVFP4, MXFP4, AWQ or GGUF Q4: small quality loss, half of FP8.' },
  { id: 'q3', label: '3-bit', bits: 3.5, note: 'GGUF Q3 / dynamic quants: noticeable loss on harder tasks.' },
  { id: 'q2', label: '2-bit', bits: 2.6, note: 'Last resort for fitting a huge model at home; quality drops clearly.' },
]

export const KV_PRECS = [
  { id: 'bf16', label: 'BF16', bytes: 2 },
  { id: 'fp8', label: 'FP8', bytes: 1 },
]

// Calibrated loosely against public single-user runs, e.g. gpt-oss-120b on DGX Spark
// in llama.cpp (benches/dgx-spark, b7941): about 59 tok/s at empty context and 53 at
// 8K, where this estimate gives about 54.
export const ETA_BW = 0.65
export const ETA_C = 0.5
/** prefill runs long matmuls but also attention, which this model doesn't count */
export const ETA_PREFILL = 0.35
// Fixed costs per transformer block per decode pass, which dominate when a pass
// moves few bytes (small active params, or many GPUs splitting the work):
// kernel launches and small-GEMM inefficiency on one device, plus the
// all-reduce / all-to-all latency every block pays once it spans devices.
export const LAYER_S = 60e-6
export const LAYER_SYNC_S = 40e-6
/** each extra pipeline stage adds a network hop */
export const STAGE_HOP_S = 50e-6
/** 3-year straight-line amortization, running 24/7 */
export const AMORT_HOURS = 3 * 365 * 24
export const POWER_USD_KWH = 0.15

export function weightBytes(m: LlmSpec, p: WeightPrec): number {
  return p.bits == null ? m.ckptGB * 1e9 : ((m.storedB ?? m.totalB) * 1e9 * p.bits) / 8
}

export function bitsPerParam(m: LlmSpec, p: WeightPrec): number {
  return (weightBytes(m, p) * 8) / ((m.storedB ?? m.totalB) * 1e9)
}

export function kvBytesPerUser(m: LlmSpec, ctx: number, kvBytes: number): number {
  return (m.kvPerToken * ctx + m.kvWindowed * Math.min(ctx, m.window)) * kvBytes
}

/** group sizes we consider, smallest first */
export function groupSizes(d: DeviceSpec): number[] {
  const out: number[] = []
  if (d.grouping === 'any') {
    for (let n = 1; n <= d.maxGroup; n++) out.push(n)
  } else {
    for (let n = 1; n <= Math.min(8, d.maxGroup); n *= 2) out.push(n)
    for (let n = 16; n <= d.maxGroup; n += 8) out.push(n)
  }
  return out
}

/**
 * The math format the tensor units run at for these weights. Weights narrower
 * than the chip supports are widened to the next format it has. When a vendor
 * publishes only a low-precision figure (some ASICs quote FP4 alone), the wider
 * rates are assumed at the usual 2× step per format and flagged.
 */
export function computeTFLOPS(d: DeviceSpec, bits: number): { tf: number; fmt: string } {
  const bf16 = d.bf16 ?? (d.fp8 ? d.fp8 / 2 : d.fp4 ? d.fp4 / 4 : 0)
  const guessed = d.bf16 == null
  if (bits <= 4.6 && d.fp4) return { tf: d.fp4, fmt: 'FP4' }
  if (bits <= 8.4 && d.fp8) return { tf: d.fp8, fmt: 'FP8' }
  if (bits <= 8.4 && !d.bf16 && d.fp4) return { tf: d.fp4 / 2, fmt: 'FP8 (assumed)' }
  return { tf: bf16, fmt: guessed ? 'BF16 (assumed)' : 'BF16' }
}

export interface Estimate {
  fits: boolean
  n: number
  /** devices that pool bandwidth for a single pass */
  d: number
  weightsGB: number
  kvGB: number
  capacityGB: number
  /** most users that fit at this context on this group */
  maxUsers: number
  /** decode speed one user sees, tokens/s */
  perUser: number
  /** total decode tokens/s across all users */
  throughput: number
  /** prompt tokens/s when prefilling one long prompt */
  prefill: number
  memBound: boolean
  fmt: string
  costUSD: number | null
  /** USD per million output tokens: owned hardware amortized + power, or rented by the hour */
  usdPerM: number | null
  perMBasis: 'own' | 'rent' | null
}

export interface Inputs {
  m: LlmSpec
  p: WeightPrec
  kvBytes: number
  ctx: number
  users: number
}

function pass(m: LlmSpec, wBytes: number, kvUser: number, d: DeviceSpec, dn: number, stages: number, b: number, tf: number) {
  // first-order: every weight is treated as routed, so a step at batch b touches the share of the
  // model that b independent picks of activeB/totalB would cover (shared layers make it a little more)
  // stored-only weights (an n-gram embedding table, say) are looked up a row at a time, never streamed
  const streamed = wBytes * (m.totalB / (m.storedB ?? m.totalB))
  const a = Math.min(1, m.activeB / m.totalB)
  const touched = streamed * (1 - Math.pow(1 - a, b))
  // a user reads the KV cache it attends to: full layers up to ctx, windowed ones up to the window
  const tMem = (touched + b * kvUser) / (dn * d.bwTBs * 1e12 * ETA_BW)
  const tCmp = (2 * m.activeB * 1e9 * b) / (dn * tf * 1e12 * ETA_C)
  const tFixed = m.layers * (LAYER_S + (dn > 1 ? LAYER_SYNC_S : 0)) + (stages - 1) * STAGE_HOP_S
  return { t: Math.max(tMem, tCmp) + tFixed, memBound: tMem >= tCmp }
}

export function estimate(dev: DeviceSpec, { m, p, kvBytes, ctx, users }: Inputs): Estimate {
  const w = weightBytes(m, p)
  const kvUser = kvBytesPerUser(m, ctx, kvBytes)
  const need = w + users * kvUser
  const cap = (n: number) => n * dev.memGB * 1e9 * dev.usable
  const sizes = groupSizes(dev)
  const n = sizes.find((s) => cap(s) >= need)
  const bits = bitsPerParam(m, p)
  const { tf, fmt } = computeTFLOPS(dev, bits)

  if (n == null) {
    const nMax = sizes[sizes.length - 1]
    return {
      fits: false, n: nMax, d: Math.min(nMax, dev.scaleUp), weightsGB: w / 1e9, kvGB: (users * kvUser) / 1e9,
      capacityGB: cap(nMax) / 1e9, maxUsers: Math.max(0, Math.floor((cap(nMax) - w) / kvUser)),
      perUser: 0, throughput: 0, prefill: 0, memBound: true, fmt, costUSD: null, usdPerM: null, perMBasis: null,
    }
  }

  const d = Math.min(n, dev.scaleUp)
  const stages = Math.ceil(n / d)
  const b = Math.max(1, users / stages)
  const { t, memBound } = pass(m, w, kvUser, dev, d, stages, b, tf)
  const throughput = users / t
  const costUSD = dev.priceUSD == null ? null : n * dev.priceUSD
  const own = costUSD == null ? null : costUSD / AMORT_HOURS + (n * (dev.watts ?? 0) * POWER_USD_KWH) / 1000
  const rent = dev.rentUSDhr ? n * dev.rentUSDhr : null
  const perHour = own ?? rent
  return {
    fits: true,
    n,
    d,
    weightsGB: w / 1e9,
    kvGB: (users * kvUser) / 1e9,
    capacityGB: cap(n) / 1e9,
    maxUsers: Math.floor((cap(n) - w) / kvUser),
    perUser: 1 / t,
    throughput,
    prefill: (d * tf * 1e12 * ETA_PREFILL) / (2 * m.activeB * 1e9),
    memBound,
    fmt,
    costUSD,
    usdPerM: perHour == null ? null : (perHour / 3600 / throughput) * 1e6,
    perMBasis: own != null ? 'own' : rent != null ? 'rent' : null,
  }
}
