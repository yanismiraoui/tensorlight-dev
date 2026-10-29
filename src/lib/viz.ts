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
