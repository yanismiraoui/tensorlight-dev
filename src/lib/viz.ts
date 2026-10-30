// Small shared helpers for the hand-rolled SVG explainers. No chart library:
// every visual on the site is plain SVG so it prerenders and stays tiny.

/** Log-scale mapper: value in [d0, d1] -> pixel in [r0, r1]. */
export function logScale(d0: number, d1: number, r0: number, r1: number) {
  const l0 = Math.log10(d0)
  const l1 = Math.log10(d1)
  const f = (v: number) => r0 + ((Math.log10(Math.max(v, d0 * 1e-6)) - l0) / (l1 - l0)) * (r1 - r0)
  f.invert = (px: number) => Math.pow(10, l0 + ((px - r0) / (r1 - r0)) * (l1 - l0))
  return f
}

/** Linear mapper: value in [d0, d1] -> pixel in [r0, r1]. */
export function linScale(d0: number, d1: number, r0: number, r1: number) {
  return (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)
}

/** Powers of ten between lo and hi inclusive, for log-axis ticks. */
export function decades(lo: number, hi: number): number[] {
  const out: number[] = []
  for (let e = Math.ceil(Math.log10(lo)); e <= Math.floor(Math.log10(hi)); e++) out.push(Math.pow(10, e))
  return out
}

/** Slider position (0..1000) <-> value on a log range. */
export const logSlider = {
  toVal: (s: number, min: number, max: number) => min * Math.pow(max / min, s / 1000),
  toPos: (v: number, min: number, max: number) => (1000 * Math.log(v / min)) / Math.log(max / min),
}

/** 1, 10, 100, 1k, 10k … */
export function fmtCompact(v: number): string {
  if (v >= 1e6) return `${+(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`
  if (v >= 1e3) return `${+(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}k`
  if (v >= 10) return `${Math.round(v)}`
  if (v >= 1) return `${+v.toFixed(1)}`
  return `${+v.toPrecision(2)}`
}

export function fmtTflops(tf: number): string {
  if (tf >= 1000) return `${(tf / 1000).toFixed(tf >= 10000 ? 0 : 1)} PFLOPS`
  if (tf >= 10) return `${Math.round(tf)} TFLOPS`
  return `${tf.toFixed(1)} TFLOPS`
}

export function fmtGB(gb: number): string {
  if (gb >= 1000) return `${(gb / 1000).toFixed(1)} TB`
  if (gb >= 100) return `${Math.round(gb)} GB`
  if (gb >= 1) return `${gb.toFixed(1)} GB`
  return `${Math.round(gb * 1000)} MB`
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

export interface LabelSpot {
  x: number
  y: number
  anchor: 'start' | 'end'
}

/**
 * Greedy point-label placement: try right-above, right-below, left-above and
 * left-below each point, in order of priority, and drop a label (null) when
 * every spot would overlap a placed label, a point, or the plot edge. Text
 * width is estimated from the character count.
 */
export function placeLabels(
  items: { x: number; y: number; text: string }[],
  box: { x0: number; y0: number; x1: number; y1: number },
  charW = 6.4,
  h = 12,
  /** other marks labels must not cover; defaults to the labelled points */
  obstacles: { x: number; y: number }[] = items,
): (LabelSpot | null)[] {
  const placed: { x0: number; y0: number; x1: number; y1: number }[] = []
  const hit = (a: { x0: number; y0: number; x1: number; y1: number }) =>
    placed.some((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) ||
    obstacles.some((p) => p.x > a.x0 - 5 && p.x < a.x1 + 5 && p.y > a.y0 - 5 && p.y < a.y1 + 5) ||
    a.x0 < box.x0 || a.x1 > box.x1 || a.y0 < box.y0 || a.y1 > box.y1
  return items.map((p) => {
    const w = p.text.length * charW
    const tries: [number, number, 'start' | 'end'][] = [
      [p.x + 9, p.y - 8, 'start'],
      [p.x + 9, p.y + 16, 'start'],
      [p.x - 9, p.y - 8, 'end'],
      [p.x - 9, p.y + 16, 'end'],
    ]
    for (const [tx, ty, anchor] of tries) {
      const r = anchor === 'start' ? { x0: tx, x1: tx + w, y0: ty - h + 2, y1: ty + 2 } : { x0: tx - w, x1: tx, y0: ty - h + 2, y1: ty + 2 }
      if (!hit(r)) {
        placed.push(r)
        return { x: tx, y: ty, anchor }
      }
    }
    return null
  })
}

/** log-axis ticks: powers of ten, plus 2× and 5× steps when the range is under three decades */
export function logTicks(lo: number, hi: number): number[] {
  const tens = decades(lo, hi)
  if (Math.log10(hi / lo) >= 3) return tens
  const out: number[] = []
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e
      if (v >= lo && v <= hi) out.push(v)
    }
  return out
}
