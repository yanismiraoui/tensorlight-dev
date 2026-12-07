// Writes hf-space/data.json: the chips and estimator constants the Hugging Face
// Space uses, taken from the site's own data so the two never disagree. Run
// after `vite build --ssr src/entry-server.tsx --outDir dist-ssr`.
import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ssr = await import(pathToFileURL(join(ROOT, 'dist-ssr', 'entry-server.js')).href)

const IDS = ['h100', 'h200', 'b200', 'b300', 'mi300x', 'mi355x', 'rtx-pro-6000', 'rtx-5090', 'rtx-4090', 'dgx-spark', 'mac-studio-m5-ultra', 'mac-mini-m5-pro', 'strix-halo']
const KEYS = ['id', 'name', 'segment', 'memGB', 'usable', 'bwTBs', 'bf16', 'fp8', 'fp4', 'scaleUp', 'maxGroup', 'grouping']
const devices = IDS.map((id) => {
  const d = ssr.DEVICES.find((x) => x.id === id)
  if (!d) throw new Error(`no device ${id}`)
  return Object.fromEntries(KEYS.map((k) => [k, d[k] ?? null]))
})
// the models TensorLight has already checked by hand: their active parameters and KV layout win over
// what the Space can infer from a config, and `page` is the id of their own page (tensorlight.dev/models/<id>)
const known = Object.fromEntries(
  ssr.LLMS.map((m) => [
    m.repo.toLowerCase(),
    { page: m.id, activeB: m.activeB, kvPerToken: m.kvPerToken, kvWindowed: m.kvWindowed, window: m.window, attention: m.attention, exact: m.kvExact },
  ]),
)
const data = {
  source: 'https://tensorlight.dev/models',
  generated: new Date().toISOString().slice(0, 10),
  constants: { ETA_BW: ssr.ETA_BW, ETA_C: ssr.ETA_C, LAYER_S: ssr.LAYER_S, LAYER_SYNC_S: ssr.LAYER_SYNC_S, STAGE_HOP_S: ssr.STAGE_HOP_S },
  devices,
  known,
}
writeFileSync(join(ROOT, 'hf-space', 'data.json'), JSON.stringify(data, null, 1) + '\n')
console.log('[hf-space] wrote data.json:', devices.length, 'devices,', Object.keys(known).length, 'checked models')
