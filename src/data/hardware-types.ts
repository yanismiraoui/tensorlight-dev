import type { DeviceSpec } from '../lib/llmfit'

export type Segment = 'datacenter' | 'personal'

export interface SourceRef {
  label: string
  href: string
}

/** One chip, card or box, with what the /models estimator needs plus what /silicon shows. */
export interface Device extends DeviceSpec {
  vendor: string
  segment: Segment
  /** GPU, TPU, Trainium, inference ASIC, mini PC, graphics card, Mac... */
  family: string
  year: number
  status: 'shipping' | 'announced' | 'internal'
  memType: string
  /** how the price reads in tables, e.g. "$30–40k reported" */
  priceLabel: string
  priceKind: 'list' | 'street' | 'reported' | 'estimate' | 'not public' | 'cloud only' | 'not sold'
  /** the system it usually ships in, with its price */
  system?: { name: string; price: string }
  /** typical on-demand rental, e.g. "$2.99/GPU-hr" */
  cloud?: string
  note: string
  sources: SourceRef[]
}

export const SEGMENT_COLOR: Record<Segment, string> = {
  datacenter: 'var(--cyan)',
  personal: 'var(--magenta)',
}
