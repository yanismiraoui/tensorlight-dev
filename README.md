# SILICON — The Anatomy of the AI GPU

An interactive, 3D field guide to the datacenter GPUs that train modern AI. Spin a
procedurally-built GPU, pull it apart layer by layer, and compare the NVIDIA and AMD
lineup — A100 → H100 → H200 → GB200 and MI300X / MI325X.

Retro-futuristic / synthwave aesthetic: neon, scanlines, glow, and a perspective grid horizon.

## Stack

- **React 18 + Vite + TypeScript**, routed with **react-router** (BrowserRouter, clean URLs)
- **react-three-fiber + drei** for WebGL/Three.js (incl. `<Splat>` for Gaussian splatting)
- **framer-motion** for scroll reveals and UI transitions
- Live stock data fetched client-side (no backend, no API key)

## Pages

- **/** Overview — hero, CPU-vs-GPU, the Gaussian-splat showcase, and an explore hub
- **/anatomy** — exploded 3D teardown with a slider and per-component deep-dive drawers
- **/memory** — HBM deep dive: a 3D stack, HBM2 → HBM4 generations, and who makes it
- **/lineup** — NVIDIA & AMD models with 3D views, specs, and a comparison matrix
- **/ecosystem** — the value chain (design, memory, interconnect, foundry, IP), trends, bottlenecks
- **/markets** — live 5-year stock trends of the companies across the stack

### Why it's fast

- **One** shared WebGL context for the schematic 3D. Every procedural panel is a drei
  `<View>` that scissors a region of a single shared `<Canvas>` — no per-section canvases.
  (The Gaussian-splat showcase uses its own small canvas so the dark scanned card can sit
  on a lighter backing.)
- The schematic GPU is **procedural geometry** — no model downloads. The splat is a
  one-off 4 MB `.splat`, lazy and cached.
- No post-processing or HDR environment fetches; the neon look comes from emissive
  materials + CSS (grid, scanlines, vignette).
- DPR capped, lights baked into a shared rig, three/r3f split into cacheable chunks.

## The Gaussian splat

`public/splats/gpu.splat` is a real graphics card reconstructed from a single photo via the
**VAST-AI/TripoSplat** HF Space (131,072 gaussians). Regenerate it with:

```bash
pip install gradio_client
python gen_splat.py   # sources a GPU photo from Wikimedia, writes public/splats/gpu.splat
```

If the file is missing or fails to load, the showcase falls back to the procedural model.

## Live stock data

`src/lib/stocks.ts` fetches 5-year price history from Yahoo Finance through a free public
CORS proxy, caches it in `localStorage` for an hour, and falls back to a bundled snapshot in
`src/data/stocks.ts` when the network blocks it. The displayed % is the multi-year trend, so
it always matches the sparkline. No API key, no backend.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run preview  # serve the build
```

## Visual regression helpers

`shot.mjs` and `interact.mjs` drive headless Chrome (via `puppeteer-core`) to screenshot
each section and exercise the controls. Run the dev server, then `node shot.mjs`.

## A note on the numbers

Specs in `src/data/gpus.ts` are vendor **peak** marketing figures, for relative comparison
only — not procurement. Tensor throughput is quoted **dense** unless marked sparse; GB200
figures are per B200 GPU.
