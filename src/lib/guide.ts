// The guide's reading order. Nav, the home route map, the pager and the footer
// are all generated from this list, so a page added here shows up everywhere.

export type GuideGroup = 'How it works' | 'What exists' | 'The industry'

export interface GuideStep {
  path: string
  label: string
  short: string
  /** the one idea the page argues, shown on the home route map */
  thesis: string
  group: GuideGroup | null
}

export const GUIDE: GuideStep[] = [
  {
    path: '/',
    label: 'Overview',
    short: 'What a GPU is and why AI runs on it',
    thesis: 'AI is matrix multiplication, and memory sets its speed.',
    group: null,
  },
  {
    path: '/anatomy',
    label: 'Anatomy',
    short: 'Take an accelerator apart, layer by layer',
    thesis: 'An AI chip is a package: compute, memory and wiring bonded together.',
    group: 'How it works',
  },
  {
    path: '/memory',
    label: 'HBM',
    short: 'High-bandwidth memory and the memory wall',
    thesis: 'Tokens per second is capped by how fast weights can be read.',
    group: 'How it works',
  },
  {
    path: '/inference',
    label: 'Inference',
    short: 'Serving the model: KV cache, memory and cost',
    thesis: 'Serving is a memory budget: weights, plus a cache per user.',
    group: 'How it works',
  },
  {
    path: '/scaling',
    label: 'Scaling',
    short: 'How thousands of GPUs train one model',
    thesis: 'Past one GPU, the network decides how much of the hardware you get.',
    group: 'How it works',
  },
  {
    path: '/lineup',
    label: 'Lineup',
    short: 'The NVIDIA and AMD datacenter GPUs, compared',
    thesis: 'Each generation buys more memory and bandwidth, and more watts.',
    group: 'What exists',
  },
  {
    path: '/silicon',
    label: 'Silicon',
    short: 'TPUs, Trainium, Jalapeño, desk-side boxes and what they cost',
    thesis: 'Not every AI chip is a GPU, and the alternatives trade flexibility for cost.',
    group: 'What exists',
  },
  {
    path: '/models',
    label: 'Models',
    short: 'Which open models fit on which chips, and how fast',
    thesis: 'Whether a model fits, and how fast it runs, is arithmetic you can do.',
    group: 'What exists',
  },
  {
    path: '/ecosystem',
    label: 'Ecosystem',
    short: 'Who builds the stack, and what limits it',
    thesis: 'Shipments are gated by memory and packaging, not by transistors.',
    group: 'The industry',
  },
  {
    path: '/markets',
    label: 'Markets',
    short: 'The public companies behind the build-out',
    thesis: 'Every layer of the stack is a company you can follow.',
    group: 'The industry',
  },
]

export const GUIDE_GROUPS: { name: GuideGroup; blurb: string; accent: string }[] = [
  { name: 'How it works', blurb: 'The physics, from one chip to a datacenter.', accent: '#00e5ff' },
  { name: 'What exists', blurb: 'The hardware you can buy or rent today.', accent: '#a855ff' },
  { name: 'The industry', blurb: 'Who builds it and what holds it back.', accent: '#76ff03' },
]

/** the stops after the overview, in order */
export const STOPS = GUIDE.filter((s) => s.group)

export function stepsIn(group: GuideGroup): GuideStep[] {
  return GUIDE.filter((s) => s.group === group)
}

export function guideStep(path: string): GuideStep | undefined {
  return GUIDE.find((s) => s.path === path)
}

export function guideNeighbours(path: string): { prev: GuideStep | null; next: GuideStep | null } {
  const i = GUIDE.findIndex((s) => s.path === path)
  if (i === -1) return { prev: null, next: null }
  return { prev: GUIDE[i - 1] ?? null, next: GUIDE[i + 1] ?? null }
}
