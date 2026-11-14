// Editorial content for /silicon. Spec numbers live in hardware.ts; this file
// is the prose around them. Reviewed October 2026.

import type { SourceRef } from './hardware-types'

export const WHY_CUSTOM: { title: string; blurb: string }[] = [
  {
    title: 'Matrix engines, sized to the job',
    blurb:
      'A TPU is built around systolic arrays: grids of multiply-accumulate cells that pass operands to their neighbours, so a matrix multiply needs almost no instruction or register traffic. Google grew them from 128 × 128 to 256 × 256 in Trillium. A GPU instead spreads its tensor cores across many general-purpose SMs.',
  },
  {
    title: 'Only the numbers models use',
    blurb:
      'No FP64 for science codes, no rasterizers or video engines. The die area goes to BF16, FP8 and now FP4 math, and to the scaling formats (MXFP8, MXFP4) that keep low-precision accuracy acceptable.',
  },
  {
    title: 'Memory placed for the dataflow',
    blurb:
      'Inference chips spend area on large on-chip SRAM so weights and activations stay close to the math, and wire HBM in slices next to the cores that use them. Fewer trips to HBM means more tokens per joule.',
  },
  {
    title: 'A network designed with the chip',
    blurb:
      'TPUs link directly to each other in a 3D torus with optical circuit switches; Trainium uses NeuronLink inside an UltraServer. Thousands of chips act as one machine without a separate switch fabric bolted on afterwards.',
  },
  {
    title: 'Cost, supply and leverage',
    blurb:
      'Buying merchant GPUs means paying their margin and queuing for their allocation. Designing with Broadcom, Marvell or MediaTek and booking TSMC capacity directly gives a hyperscaler its own roadmap and a better negotiating position.',
  },
  {
    title: 'The catch: software',
    blurb:
      'CUDA has two decades of kernels, libraries and engineers behind it. Custom chips live or die by their compilers: XLA and JAX for TPUs, the Neuron SDK and NKI for Trainium, PyTorch and Triton backends for the rest. That is why most of them serve the maker’s own models first.',
  },
]

export interface SramRow {
  name: string
  year: number
  memory: string
  bandwidth: string
  compute: string
}

export interface Family {
  id: string
  maker: string
  name: string
  tagline: string
  accent: string
  /** who can use it */
  access: string
  paragraphs: string[]
  distinctive: string[]
  /** device ids from hardware.ts, oldest first */
  chips: string[]
  /** for machines outside the HBM model (wafer-scale, SRAM-only) */
  rows?: SramRow[]
  specNote: string
}

export const FAMILIES: Family[] = [
  {
    id: 'tpu',
    maker: 'Google',
    name: 'Tensor Processing Unit',
    tagline: 'A decade of systolic arrays, now split in two',
    accent: '#00b4ff',
    access: 'Google Cloud only',
    paragraphs: [
      'Google designed the first TPU in 2015 for its own inference and has trained every Gemini on TPUs since. Each chip is built around matrix units (MXUs): systolic arrays where operands flow cell to cell, so a matrix multiply costs almost no instruction overhead. Chips talk to each other directly over the inter-chip interconnect (ICI) in a 3D torus, with optical circuit switches that rewire the pod in software.',
      'Ironwood (TPU7x, 2025) was the first TPU built for inference first: 192 GB of HBM at 7.4 TB/s and native FP8, in pods of 9,216 chips that pool about 1.77 PB of HBM. In 2026 Google split the eighth generation in two: TPU 8t for training and TPU 8i for serving.',
    ],
    distinctive: [
      'TPU 8i carries 384 MB of on-chip SRAM, three times the 8t’s, to keep KV caches and activations close to the math.',
      'TPU 8i swaps the torus for a low-diameter “Boardfly” network of up to 1,152 chips, at most 7 hops apart, because inference cares about latency more than bisection bandwidth.',
      'Ironwood rents for $12 per chip-hour on demand, or $5.40 with a 3-year commitment. Anthropic and others have signed for large TPU capacity.',
    ],
    chips: ['tpu-v5e', 'tpu-v5p', 'tpu-v6e', 'ironwood', 'tpu-8t', 'tpu-8i'],
    specNote: 'Google publishes only the FP4 peak for TPU 8t and 8i, which are not yet generally available. Power is not disclosed for any TPU.',
  },
  {
    id: 'trainium',
    maker: 'Amazon Web Services',
    name: 'Trainium',
    tagline: 'Amazon’s chip, rented by the rack',
    accent: '#ff9d00',
    access: 'AWS only',
    paragraphs: [
      'Annapurna Labs, the Israeli chip team Amazon bought in 2015, designs Trainium for training and Inferentia for serving. Each chip holds several NeuronCores with their own matrix, vector and scalar engines, programmed through the Neuron SDK or, for hand-written kernels, the NKI language.',
      'Trainium2 is the chip behind Project Rainier, Anthropic’s cluster of about half a million of them. Trainium3, AWS’s first 3 nm chip, raised memory to 144 GB at 4.9 TB/s and joins 144 chips into one Trn3 UltraServer through NeuronSwitch.',
    ],
    distinctive: [
      'Trainium3 runs MXFP4 at the same rate as MXFP8, 2.5 PF: the 4-bit format saves memory and bandwidth, not math.',
      'A Trn3 UltraServer holds 20.7 TB of HBM3e across 144 chips, enough for a trillion-parameter model in FP8 with room for KV cache.',
      'Trainium4 is announced to support NVIDIA’s NVLink Fusion, among the first custom accelerators committed to it.',
    ],
    chips: ['inferentia2', 'trainium2', 'trainium3'],
    specNote: 'Trainium2 rents for $2.24 per chip-hour through Capacity Blocks; Trainium3 has no public price yet.',
  },
  {
    id: 'jalapeno',
    maker: 'OpenAI × Broadcom',
    name: 'Jalapeño',
    tagline: 'OpenAI’s first chip, built only for inference',
    accent: '#10a37f',
    access: 'OpenAI’s own fleet',
    paragraphs: [
      'OpenAI announced Jalapeño with Broadcom on 24 June 2026 as the first step of a plan to deploy 10 GW of its own accelerators, and detailed it at Hot Chips in August. It does one thing: serve large language models. OpenAI says it went from design to tape-out in nine months, with volume production due in 2027, with its own models helping the engineers.',
      'The headline is bandwidth per watt. 216 GiB of HBM4 deliver 15.4 TB/s, nearly twice a Blackwell GPU, from a chip rated at 700 W and measured at or below 550 W. The die is cut into core slices, each paired with its own slice of HBM, so most memory traffic never crosses the chip.',
    ],
    distinctive: [
      'Racks of 128 chips with 600 GB/s each between them, and pods of 2,048 chips on Broadcom Tomahawk 6 switches at 200 GB/s each.',
      'OpenAI compared it against GB200 NVL72 on gpt-oss-120b and GB300 NVL72 on DeepSeek-R1 and Kimi K2.5, claiming more tokens per watt and faster responses.',
      'Only the 13.4 PF MXFP4 rate is public; the process node is unconfirmed, with press reports pointing to TSMC 3 nm.',
    ],
    chips: ['jalapeno'],
    specNote: 'Figures from OpenAI’s Hot Chips 2026 talk as reported by ServeTheHome, The Register and SemiWiki. OpenAI quotes memory in GiB.',
  },
  {
    id: 'maia',
    maker: 'Microsoft',
    name: 'Maia 200',
    tagline: 'Azure’s inference chip, on Ethernet',
    accent: '#a855ff',
    access: 'Microsoft’s own fleet',
    paragraphs: [
      'Maia 200, launched in January 2026 on TSMC 3 nm with about 140 billion transistors, serves OpenAI and Microsoft models on Azure. Microsoft claims 30% better performance per dollar than the rest of its fleet.',
      'It pairs 216 GB of HBM3e at 7 TB/s with 272 MB of on-chip SRAM, and builds scale-up from plain Ethernet with an integrated NIC: four chips link directly on a tray, and clusters reach 6,144 chips.',
    ],
    distinctive: [
      '10 PF of FP4 and 5 PF of FP8 on tensor units. BF16 runs on the vector units at 1.3 PF, so the chip is built for low-precision serving, not training.',
      '2.8 TB/s of bidirectional chip-to-chip bandwidth over Ethernet rather than a proprietary link.',
    ],
    chips: ['maia-200'],
    specNote: 'Figures from Microsoft’s launch post and its published table.',
  },
  {
    id: 'mtia',
    maker: 'Meta',
    name: 'MTIA',
    tagline: 'From recommendation models to LLMs',
    accent: '#ff2965',
    access: 'Meta’s own fleet',
    paragraphs: [
      'Meta’s Training and Inference Accelerator started as a chip for the ranking and recommendation models behind its feeds. MTIA 400, from Meta’s 2026 roadmap, is the first built for generative AI: two compute chiplets, 288 GB of HBM at 9.2 TB/s and 72 chips per rack on a switched backplane.',
    ],
    distinctive: [
      'The roadmap continues with MTIA 450 at 18.4 TB/s in early 2027, and MTIA 500 at 27.6 TB/s with up to 512 GB at about 1,700 W.',
      'Specifications come from press coverage of Meta’s roadmap presentation, not a Meta datasheet.',
    ],
    chips: ['mtia-400'],
    specNote: 'Reported figures; Meta does not label them dense or sparse.',
  },
  {
    id: 'sram',
    maker: 'Cerebras · NVIDIA (Groq)',
    name: 'The SRAM machines',
    tagline: 'No HBM at all: everything on chip',
    accent: '#76ff03',
    access: 'Sold, and rented as an API',
    paragraphs: [
      'A different bet: skip HBM and hold the model in on-chip SRAM, which is far faster per byte but far smaller. Cerebras builds one chip from an entire wafer, 46,225 mm² with 44 GB of SRAM. Groq’s LPU spreads a model across hundreds of small SRAM chips; after a roughly $20 billion licensing deal in December 2025, NVIDIA sells the Groq 3 LPU in LPX racks alongside Vera Rubin.',
      'Per-user speed is spectacular, often thousands of tokens per second. The cost is capacity: a 1T-parameter model needs dozens of wafers or thousands of LPUs, so these systems shine at fast decode for models that can be spread thin. They sit outside the HBM model in our calculator.',
    ],
    distinctive: [
      'An LPX rack of 256 LPUs holds 128 GB of SRAM in total, less than one Blackwell GPU’s HBM, but streams it at about 40 PB/s.',
      'NVIDIA positions LPX as a decode accelerator next to Rubin GPUs, which keep handling prefill and long-context memory.',
    ],
    chips: [],
    rows: [
      { name: 'Cerebras WSE-3', year: 2024, memory: '44 GB SRAM', bandwidth: '21 PB/s', compute: '125 PF (sparse FP16)' },
      { name: 'Groq 3 LPU', year: 2026, memory: '≈0.5 GB SRAM', bandwidth: '≈150 TB/s', compute: '1.2 PF FP8' },
    ],
    specNote: 'Cerebras quotes its peak with sparsity; Groq 3 figures are as reported. These systems are not in the calculator, which models HBM-based chips.',
  },
]

export const SILICON_NOTE =
  'Specifications researched 30 October 2026 and re-checked 14 November 2026 from vendor pages, documentation and Hot Chips coverage. Compute is dense peak TFLOPS; vendor figures quoted with sparsity are halved. Datacenter chip and rack prices are not published by any vendor: they are press reports or analyst estimates, and rack-scale GPUs are priced as the rack estimate divided by 72. Rentals are the cheapest public on-demand list price per chip-hour. Desk-side prices are October 2026 retail, after the 2026 memory shortage pushed many to 1.5–3× their launch price.'

export const SILICON_SOURCES: SourceRef[] = [
  { label: 'Google Cloud: TPU 8t and TPU 8i technical deep dive', href: 'https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive' },
  { label: 'Google Cloud: TPU7x (Ironwood) and Cloud TPU pricing', href: 'https://cloud.google.com/tpu/pricing' },
  { label: 'AWS Neuron: Trainium3 architecture', href: 'https://awsdocs-neuron.readthedocs-hosted.com/en/latest/about-neuron/arch/neuron-hardware/trainium3.html' },
  { label: 'ServeTheHome: OpenAI Jalapeño at Hot Chips 2026', href: 'https://www.servethehome.com/openai-jalapeno-asic-at-hot-chips-2026/' },
  { label: 'OpenAI and Broadcom: Jalapeño announcement', href: 'https://openai.com/index/openai-broadcom-jalapeno-inference-chip/' },
  { label: 'Microsoft: Maia 200', href: 'https://blogs.microsoft.com/blog/2026/01/26/maia-200-the-ai-accelerator-built-for-inference/' },
  { label: 'ServeTheHome: Meta MTIA roadmap', href: 'https://www.servethehome.com/meta-outlines-new-mtia-accelerator-roadmap-for-its-next-gen-ai-compute-mix/' },
  { label: 'The Register: NVIDIA LPX (Groq 3) deep dive', href: 'https://www.theregister.com/special-features/2026/03/19/a-closer-look-at-nvidias-groq-powered-lpx-rack-systems/5223364' },
  { label: 'NVIDIA Vera Rubin NVL72 and HGX specifications', href: 'https://www.nvidia.com/en-us/data-center/vera-rubin-nvl72/' },
  { label: 'AMD Instinct MI455X and Helios', href: 'https://www.amd.com/en/products/accelerators/instinct/mi400/mi455x.html' },
  { label: 'NVIDIA DGX Spark and DGX Station', href: 'https://www.nvidia.com/en-us/products/workstations/dgx-spark/' },
  { label: 'Apple: Mac Studio with M5 Max and M5 Ultra', href: 'https://www.apple.com/newsroom/2026/08/apple-introduces-new-mac-studio-with-m5-max-and-m5-ultra/' },
  { label: 'Wing VC: what an NVL72 rack costs', href: 'https://www.wing.vc/content/how-much-does-an-nvidia-nvl72-cost' },
]
