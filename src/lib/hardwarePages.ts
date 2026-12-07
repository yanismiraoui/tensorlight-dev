// One page per chip or machine the calculator knows, at /hardware/<id>: which
// open-weights models it runs, how fast and at what cost. This file holds what
// the router, the <head> tags and the sitemap need to know about them.

import { DEVICES, type Device } from '../data/hardware'

const PREFIX = '/hardware/'
const BY_ID: Record<string, Device> = Object.fromEntries(DEVICES.map((d) => [d.id, d]))

export const hardwarePath = (id: string) => PREFIX + id

/** the device a /hardware/<id> path is about, if it is one */
export const deviceForPath = (path: string): Device | undefined =>
  path.startsWith(PREFIX) ? BY_ID[path.slice(PREFIX.length)] : undefined

/** "NVIDIA H100", "NVIDIA GeForce RTX 5090", "Apple Mac Studio M3 Ultra (512 GB)" */
export const fullName = (d: Device) => (d.name.startsWith(d.vendor) ? d.name : `${d.vendor} ${d.name}`)

export const fmtBW = (tbs: number) => (tbs >= 1 ? `${+tbs.toPrecision(3)} TB/s` : `${Math.round(tbs * 1000)} GB/s`)

export function hardwareMeta(d: Device): { title: string; description: string } {
  return {
    title: `Which LLMs Run on the ${fullName(d)}? Speed & Cost | TensorLight`,
    description: `The ${fullName(d)} has ${d.memGB} GB of ${d.memType} at ${fmtBW(d.bwTBs)}. Which open-weights LLMs fit on one, how many you need for the rest, tokens per second and cost per token.`,
  }
}
