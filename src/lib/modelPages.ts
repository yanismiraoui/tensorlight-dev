// One page per model in the /models catalog, at /models/<id>. This file holds
// what the router, the <head> tags and the sitemap need to know about them;
// it depends only on the model list, so it stays light enough for the entry chunk.

import { LLMS, type LlmSpec } from '../data/llms'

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

export function modelMeta(m: LlmSpec): { title: string; description: string } {
  return {
    title: `${m.name} GPU Requirements: VRAM, Speed & Cost | TensorLight`,
    description: `${m.name} (${sizeLine(m)}) ships as a ${fmtGB(m.ckptGB)} checkpoint (${m.native}). Which GPUs and desk-side machines run it, how many you need, tokens per second and cost.`,
  }
}
