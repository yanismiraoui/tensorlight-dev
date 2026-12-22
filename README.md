# TensorLight

**[tensorlight.dev](https://tensorlight.dev)** is an interactive guide to the chips behind AI, and a
calculator for which GPU runs which open-weights model.

- **The guide**, in nine stops: take a datacenter GPU apart in 3D (tensor cores, HBM, the
  interposer, NVLink), then follow it into inference, training at scale, the NVIDIA and AMD
  lineup, custom silicon (TPU, Trainium, Maia...), the industry and its stocks.
- **The calculator** ([/models](https://tensorlight.dev/models)): pick a model, a precision,
  a context length and a number of users, and every chip on the site is ranked by how many it
  takes, tokens per second per user, total throughput and cost per million tokens.
- **A page per model** (41, e.g. [/models/gpt-oss-120b](https://tensorlight.dev/models/gpt-oss-120b))
  with how much VRAM it needs and what runs it, and **a page per chip or machine** (38, e.g.
  [/hardware/dgx-spark](https://tensorlight.dev/hardware/dgx-spark)) with every model it runs.
- **[Will it fit?](https://huggingface.co/spaces/yanismiraoui/tensorlight)**, a Hugging Face
  Space (`hf-space/`) that runs the same estimate on any model on the Hub, read from its
  `config.json`.

Free, no account, no tracking beyond Cloudflare's cookieless page counts.

## How the estimate works

`src/lib/llmfit.ts` is a first-order model, small enough to read in one sitting:

- **Memory:** weights (the checkpoint as released, or parameters × bits) plus each user's
  KV cache, worked out from the model's real attention layout: grouped-query, latent (MLA),
  sliding-window, sparse-indexer and linear-attention layers all store different amounts.
- **Speed:** each decode step reads the weights a batch touches (for mixture-of-experts, the
  share a batch of *b* tokens wakes up) plus every user's cache, against memory bandwidth, or
  does 2 FLOPs per active parameter against compute, whichever is slower, plus a fixed cost per
  layer. Calibrated loosely against public llama.cpp runs.
- **Cost:** hardware price paid off over three years plus power, or the cheapest cloud rental.

It leaves out prefill time, speculative decoding and quantization's effect on quality; the
site says so where it matters. Model architectures are in `src/data/llms.ts`, read from each
model's Hugging Face config and card; chip specs and prices, with sources, in
`src/data/hardware-*.ts`. Corrections with measured numbers are welcome as issues.

## Stack

- React 18, TypeScript and Vite; react-router with clean URLs
- three.js through react-three-fiber and drei, with one shared WebGL canvas for the 3D views
- Every route prerendered to static HTML at build time (`src/entry-server.tsx`,
  `scripts/prerender.mjs`), so pages read in full without JavaScript and search engines get
  real content; titles, descriptions and structured data come from `src/seo.ts`
- Served by Cloudflare Workers static assets; `worker/index.js` adds the analytics beacon,
  canonical and legacy-link redirects, and a small cached proxy for stock prices
  (`/api/quote`)

## Develop

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check, build, prerender every route to dist/
npm run preview:cf   # serve dist/ through the Worker locally (wrangler dev)
```

Share cards in `public/og/` are drawn with a local Chrome; redraw them after adding a page or
changing its headline (the build fails if a page has none):

```bash
npx vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/og-images.mjs
```

`node scripts/hf-space-data.mjs` (after the same SSR build) refreshes the Space's chip list and
checked models from the site's data.

Pushes to `main` deploy through `.github/workflows/deploy.yml`, which needs a
`CLOUDFLARE_API_TOKEN` secret and skips itself without one.

## License

[MIT](LICENSE)
