# SILICON — The Anatomy of the AI GPU

An interactive, 3D field guide to the datacenter GPUs that train modern AI. Spin a
procedurally-built GPU, pull it apart layer by layer, and compare the NVIDIA and AMD
lineup — A100 → H100 → H200 → GB200 and MI300X / MI325X.

Retro-futuristic / synthwave aesthetic: neon, scanlines, glow, and a perspective grid horizon.

## Stack

- **React 18 + Vite + TypeScript**, routed with **react-router** (BrowserRouter, clean URLs)
- **react-three-fiber + drei** for WebGL/Three.js
- **framer-motion** for scroll reveals and UI transitions
- Live stock data fetched client-side (no backend, no API key)

## Pages

- **/** Overview — hero, CPU-vs-GPU, an interactive 3D model showcase, and an explore hub
- **/anatomy** — exploded 3D teardown with a slider and per-component deep-dive drawers
- **/memory** — HBM deep dive: a 3D stack, HBM2 → HBM4 generations, and who makes it
- **/lineup** — NVIDIA & AMD models with 3D views, specs, and a comparison matrix
- **/ecosystem** — the value chain (design, memory, interconnect, foundry, IP), trends, bottlenecks
- **/markets** — live 5-year stock trends of the companies across the stack

### Why it's fast

- **One** shared WebGL context for the schematic 3D. Every procedural panel is a drei
  `<View>` that scissors a region of a single shared `<Canvas>` — no per-section canvases.
  (The model showcase on the overview uses its own small canvas so the dark card can sit
  on a lighter backing.)
- Every GPU is **procedural geometry** — no model downloads, no images.
- No post-processing or HDR environment fetches; the neon look comes from emissive
  materials + CSS (grid, scanlines, vignette).
- DPR capped, lights baked into a shared rig, three/r3f split into cacheable chunks.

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

## Search and sharing

Every page's title, description, canonical URL, share card and structured
data come from one place, `src/seo.ts`. The build (`scripts/prerender.mjs`)
writes them into each page's static HTML along with its rendered content, and
generates `sitemap.xml`, `llms.txt` and a noindexed `404.html`;
`src/components/Seo.tsx` keeps the head in step during in-app navigation.

Share cards live in `public/og/` and are drawn from page data with a local
Chrome. Redraw them after adding a page or changing a page's headline or
thesis (the build fails if a page has no card):

```bash
npx vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/og-images.mjs
```

## Visual regression helpers

`shot.mjs` and `interact.mjs` drive headless Chrome (via `puppeteer-core`) to screenshot
each section and exercise the controls. Run the dev server, then `node shot.mjs`.

## A note on the numbers

Specs in `src/data/gpus.ts` are vendor **peak** marketing figures, for relative comparison
only — not procurement. Tensor throughput is quoted **dense** unless marked sparse; GB200
figures are per B200 GPU.
