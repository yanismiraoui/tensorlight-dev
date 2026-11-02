// SEO glossary pages for a handful of high-signal terms. Copy is drawn from
// src/data/glossary.ts and the interactive sections that already teach these
// ideas — keep these pages short and link out rather than inventing detail.

import { GLOSSARY_BY_ID } from './glossary'

export interface GlossarySeeAlso {
  /** Destination path (may include ?query or #hash). */
  to: string
  label: string
  note: string
}

export interface GlossaryPageDef {
  /** URL segment under /glossary/. */
  slug: string
  /** Matching id in GLOSSARY. */
  glossaryId: string
  /** Page H1 (also used as the keyword-facing headline). */
  headline: string
  eyebrow: string
  /** Unique <title>. */
  title: string
  /** Unique meta description — no fabricated volumes or stats. */
  description: string
  /**
   * Extra paragraphs beyond the one-line glossary definition.
   * Wording should track existing page/deep-dive copy.
   */
  body: string[]
  /** Interactive sections on the site that demonstrate the concept. */
  seeAlso: GlossarySeeAlso[]
  /** Other glossary slugs to cross-link. */
  related: string[]
}

export const GLOSSARY_PAGES: GlossaryPageDef[] = [
  {
    slug: 'streaming-multiprocessor',
    glossaryId: 'sm',
    eyebrow: 'Glossary',
    headline: 'Streaming Multiprocessor',
    title: 'Streaming Multiprocessor — GPU Building Block | TensorLight',
    description:
      'What a Streaming Multiprocessor (SM) is on an NVIDIA GPU: CUDA cores, Tensor Cores, schedulers and on-chip SRAM — and where TensorLight shows SMs tiling a matmul.',
    body: [
      'A GPU die is partitioned into Streaming Multiprocessors on NVIDIA, or Compute Units on AMD. Each SM bundles CUDA cores, Tensor Cores, register files, warp schedulers, and a slice of fast on-chip SRAM (shared memory / L1).',
      'That organization is what makes a GPU a GPU: not a few fast cores, but a sea of simple ones running thousands of threads in parallel under the SIMT model.',
      'In TensorLight’s matrix-multiply walkthrough, the output is cut into tiles and each tile is handed to its own Streaming Multiprocessor so they compute at once.',
    ],
    seeAlso: [
      {
        to: '/#matmul',
        label: 'Tiled matmul on the overview',
        note: 'Watch tiles land on SMs as a matrix multiply runs across the chip.',
      },
      {
        to: '/anatomy?part=die',
        label: 'Die deep dive in Anatomy',
        note: 'Open the GPU die layer for how SMs and CUs partition the silicon.',
      },
    ],
    related: ['tensor-core', 'tiling', 'hbm'],
  },
  {
    slug: 'tensor-core',
    glossaryId: 'tensor-core',
    eyebrow: 'Glossary',
    headline: 'Tensor Core',
    title: 'Tensor Core — Matrix Multiply Engine | TensorLight',
    description:
      'What a Tensor Core is: a dedicated unit that computes a small matrix multiply-accumulate every clock — the engine behind AI TFLOPS, shown in TensorLight’s anatomy and matmul demos.',
    body: [
      'Deep learning is mostly matrix math, so these cores — running at lower precisions such as FP16, FP8 and FP4 — deliver the headline “AI TFLOPS”. NVIDIA’s Transformer Engine dynamically picks precision to keep them saturated.',
      'A Tensor Core performs a fused matrix multiply-accumulate (D = A×B + C) on small tiles every cycle. Stacking thousands of them is what turns a GPU into an AI engine: a transformer’s forward and backward passes are overwhelmingly dense matmuls.',
      'In the overview matmul, each Streaming Multiprocessor feeds blocks of A and B into its Tensor Cores as it marches along the shared dimension.',
    ],
    seeAlso: [
      {
        to: '/anatomy?part=tensor',
        label: 'Tensor / Matrix Cores in Anatomy',
        note: 'Open the tensor-core layer for how matrix engines sit on the die.',
      },
      {
        to: '/#matmul',
        label: 'Tiled matmul on the overview',
        note: 'See tiles feeding Tensor Cores as the multiply steps through K.',
      },
    ],
    related: ['streaming-multiprocessor', 'tiling', 'hbm'],
  },
  {
    slug: 'tiling',
    glossaryId: 'tile',
    eyebrow: 'Glossary',
    headline: 'Tiling',
    title: 'Tiling — GPU Matrix Tiles Explained | TensorLight',
    description:
      'What tiling means on a GPU: cutting a matrix multiply into tiles so threads reuse data in on-chip memory and do more FLOPs per byte read from HBM.',
    body: [
      'Nearly all of a transformer’s work is matrix multiplication. Every output value is a dot product of one row and one column, and none depends on another — so a GPU can cut the output into tiles and compute them in parallel.',
      'Loading inputs once into on-chip memory and reusing them across the tile is what lets a kernel do many FLOPs per byte read from HBM. Bigger tiles mean more reuse; the overview demo lets you change tile size and watch the traffic trade-off.',
    ],
    seeAlso: [
      {
        to: '/#matmul',
        label: 'Interactive tiled matmul',
        note: 'Pick a tile size, play the K-steps, and hover a tile to see which slices of A and B it needs.',
      },
    ],
    related: ['streaming-multiprocessor', 'tensor-core', 'hbm'],
  },
  {
    slug: 'hbm',
    glossaryId: 'hbm',
    eyebrow: 'Glossary',
    headline: 'HBM',
    title: 'HBM — High-Bandwidth Memory Glossary | TensorLight',
    description:
      'HBM in one place: stacked DRAM bonded next to the GPU for enormous bandwidth. For generations, makers and the memory wall, continue to TensorLight’s full HBM guide.',
    body: [
      'Modern AI is rarely starved of math — it is starved of bandwidth. Every token a model generates must stream its weights past the cores. HBM answers by stacking DRAM vertically, sitting it next to the GPU, and talking over a very wide bus.',
      'This glossary entry is the short definition. The interactive HBM guide covers stack anatomy, HBM2 → HBM4 generations, the memory wall, and the supply story — without repeating that material here.',
    ],
    seeAlso: [
      {
        to: '/memory',
        label: 'HBM Explained',
        note: 'Full guide: stack anatomy, generations, roofline and the memory wall.',
      },
      {
        to: '/anatomy?part=hbm',
        label: 'HBM stacks in Anatomy',
        note: 'See the memory towers beside the die in the interactive teardown.',
      },
    ],
    related: ['tiling', 'streaming-multiprocessor', 'tensor-core'],
  },
]

export const GLOSSARY_PAGE_BY_SLUG: Record<string, GlossaryPageDef> = Object.fromEntries(
  GLOSSARY_PAGES.map((p) => [p.slug, p]),
)

export const glossaryDefFor = (page: GlossaryPageDef): string =>
  GLOSSARY_BY_ID[page.glossaryId]?.def ?? ''

export const GLOSSARY_INDEX = {
  title: 'Glossary — AI GPU Terms | TensorLight',
  description:
    'Short definitions of Streaming Multiprocessor, Tensor Core, tiling and HBM, each linking to the TensorLight section that shows the idea in action.',
}
