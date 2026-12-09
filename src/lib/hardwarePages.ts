// One page per chip or machine the calculator knows, at /hardware/<id>: which
// open-weights models it runs, how fast and at what cost. This file holds what
// the router, the <head> tags and the sitemap need to know about them.

import { DEVICES, type Device } from '../data/hardware'
import { LLMS } from '../data/llms'
import { estimate, WEIGHT_PRECS } from './llmfit'

const PREFIX = '/hardware/'
const BY_ID: Record<string, Device> = Object.fromEntries(DEVICES.map((d) => [d.id, d]))

export const hardwarePath = (id: string) => PREFIX + id

/** the device a /hardware/<id> path is about, if it is one */
export const deviceForPath = (path: string): Device | undefined =>
  path.startsWith(PREFIX) ? BY_ID[path.slice(PREFIX.length)] : undefined

/** "NVIDIA H100", "NVIDIA GeForce RTX 5090", "Apple Mac Studio M3 Ultra (512 GB)" */
export const fullName = (d: Device) => (d.name.startsWith(d.vendor) ? d.name : `${d.vendor} ${d.name}`)

export const fmtBW = (tbs: number) => (tbs >= 1 ? `${+tbs.toPrecision(3)} TB/s` : `${Math.round(tbs * 1000)} GB/s`)

/** Title and description that answer "what llm can I run on X": how many models fit, and the largest. */
export function hardwareMeta(d: Device): { title: string; description: string } {
  const fitsOne = (id: string) =>
    LLMS.filter((m) => {
      const e = estimate(d, { m, p: WEIGHT_PRECS.find((p) => p.id === id)!, kvBytes: 1, ctx: Math.min(32768, m.maxContext), users: 1 })
      return e.fits && e.n === 1
    }).sort((a, b) => (b.storedB ?? b.totalB) - (a.storedB ?? a.totalB))
  const nat = fitsOne('native')
  const q4 = fitsOne('q4')
  const largest = (q4[0] ?? nat[0])?.name
  return {
    title: `${fullName(d)} for LLMs: Which Models Fit in ${d.memGB} GB | TensorLight`,
    description: `${nat.length} of ${LLMS.length} open LLMs fit in the ${d.name}'s ${d.memGB} GB as released, ${q4.length} at 4-bit${
      largest ? `, up to ${largest}` : ''
    }. Tokens per second and cost per token for each.`,
  }
}
