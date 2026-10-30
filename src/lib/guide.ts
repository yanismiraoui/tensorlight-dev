// The ordered tour through the field guide. Drives the prev/next page nav,
// the footer "explore" column, and the 404 site map — one source of truth.

export interface GuideStep {
  path: string
  /** Nav label. */
  label: string
  /** One-line description used in prev/next cards and the 404 map. */
  short: string
}

export const GUIDE: GuideStep[] = [
  { path: '/', label: 'Overview', short: 'What a GPU is and why AI runs on it' },
  { path: '/anatomy', label: 'Anatomy', short: 'Tear an accelerator apart, layer by layer' },
  { path: '/memory', label: 'HBM', short: 'High-bandwidth memory and the memory wall' },
  { path: '/lineup', label: 'Lineup', short: 'The NVIDIA & AMD datacenter GPUs, compared' },
  { path: '/scaling', label: 'Scaling', short: 'How thousands of GPUs train one model' },
  { path: '/inference', label: 'Inference', short: 'Serving the model: KV cache, memory & cost' },
  { path: '/silicon', label: 'Silicon', short: 'TPUs, Trainium, Jalapeño, desk-side boxes and what they cost' },
  { path: '/models', label: 'Models', short: 'Which open models fit on which chips, and how fast' },
  { path: '/ecosystem', label: 'Ecosystem', short: 'Who builds the stack, and what limits it' },
  { path: '/markets', label: 'Markets', short: 'The public companies behind the build-out' },
]

/** prev/next neighbours for a path, or null entries at the ends. */
export function guideNeighbours(path: string): { prev: GuideStep | null; next: GuideStep | null } {
  const i = GUIDE.findIndex((s) => s.path === path)
  if (i === -1) return { prev: null, next: null }
  return {
    prev: i > 0 ? GUIDE[i - 1] : null,
    next: i < GUIDE.length - 1 ? GUIDE[i + 1] : null,
  }
}
