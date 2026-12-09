// One page per model in the /models catalog, at /models/<id>. This file holds
// what the router, the <head> tags and the sitemap need to know about them;
// it needs the model and chip lists and the estimator, all small enough for the entry chunk.

import { LLMS, type LlmSpec } from '../data/llms'
import { DEVICES } from '../data/hardware'
import { estimate, kvBytesPerUser, weightBytes, WEIGHT_PRECS } from './llmfit'

const PREFIX = '/models/'
const BY_ID: Record<string, LlmSpec> = Object.fromEntries(LLMS.map((m) => [m.id, m]))

export const modelPath = (id: string) => PREFIX + id

/** the model a /models/<id> path is about, if it is one */
export const modelForPath = (path: string): LlmSpec | undefined =>
  path.startsWith(PREFIX) ? BY_ID[path.slice(PREFIX.length)] : undefined

export const fmtB = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(b % 1000 ? 1 : 0)}T` : `${b}B`)
export const fmtGB = (gb: number) =>
  gb >= 1000 ? `${(gb / 1000).toFixed(gb >= 10000 ? 0 : 1)} TB` : gb >= 10 ? `${Math.round(gb)} GB` : gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(gb * 1000)} MB`

/** context length the way model cards write it: 32K, 128K, 1M */
export const fmtCtx = (t: number) => (t >= 1048576 ? `${+(t / 1048576).toFixed(1)}M` : `${Math.round(t / 1024)}K`)

/** "117B parameters, 5.1B active" or "32B parameters, dense" */
export const sizeLine = (m: LlmSpec) =>
  `${fmtB(m.totalB)} parameters, ${m.activeB < m.totalB ? `${fmtB(m.activeB)} active` : 'dense'}`

const PREC = (id: string) => WEIGHT_PRECS.find((p) => p.id === id)!
/** the datacenter GPUs most readers know, smallest memory first */
const WELL_KNOWN = ['h100', 'mi300x', 'h200', 'b200', 'mi355x', 'b300']

/**
 * Title and description that answer the search ("how much vram to run X") on
 * the results page itself: the memory it takes and what holds it, worked out
 * with the calculator's defaults (one user, 32K tokens, FP8 KV cache).
 */
export function modelMeta(m: LlmSpec): { title: string; description: string } {
  const p = PREC('native')
  const nat = weightBytes(m, p) / 1e9
  const q4 = weightBytes(m, PREC('q4')) / 1e9
  const ctx = Math.min(32768, m.maxContext)
  const kv = kvBytesPerUser(m, ctx, 1) / 1e9
  const fits = DEVICES.map((d) => ({ d, e: estimate(d, { m, p, kvBytes: 1, ctx, users: 1 }) })).filter((x) => x.e.fits)
  const one = fits.filter((x) => x.e.n === 1).sort((a, b) => (a.e.costUSD ?? Infinity) - (b.e.costUSD ?? Infinity))
  const known = WELL_KNOWN.map((id) => one.find((x) => x.d.id === id)).find(Boolean)
  const smallest = [...fits].sort((a, b) => a.e.n - b.e.n || (a.e.costUSD ?? Infinity) - (b.e.costUSD ?? Infinity))[0]
  const at4 = q4 < nat * 0.9 ? `, ${fmtGB(q4)} at 4-bit` : ''
  const holds = one.length
    ? `Fits on one ${(known ?? one[0]).d.name}`
    : smallest
      ? `Smallest setup: ${smallest.e.n}× ${smallest.d.name}`
      : 'Too big for any setup we model'
  return {
    title: `${m.name} VRAM Requirements: ${fmtGB(nat)}${at4} | TensorLight`,
    description: `${m.name} needs ${fmtGB(nat)} of VRAM as released${at4}, plus ${fmtGB(kv)} per user at ${fmtCtx(ctx)} context. ${holds}. Speed and cost on ${DEVICES.length} chips.`,
  }
}
