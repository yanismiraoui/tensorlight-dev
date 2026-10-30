// Every device the /models calculator and the /silicon page know about.
// Datacenter parts in hardware-datacenter.ts, desk-side ones in hardware-personal.ts.

import { DATACENTER } from './hardware-datacenter'
import { PERSONAL } from './hardware-personal'

export type { Device, Segment, SourceRef } from './hardware-types'
export { SEGMENT_COLOR } from './hardware-types'

export const DEVICES = [...DATACENTER, ...PERSONAL]
