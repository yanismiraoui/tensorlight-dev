// What each page of the guide is for: the questions it answers, the three
// things to keep, and one predict-then-check question. PageIntro shows the
// questions, PageOutro the recap and the check. `updated` is the month the
// page's data files were last revised.

export interface Lesson {
  /** "After this page you can answer…" */
  asks: string[]
  /** the short version, shown at the end of the page */
  recap: string[]
  check: { q: string; options: string[]; answer: number; why: string }
  updated: string
}

export const LESSONS: Record<string, Lesson> = {
  '/anatomy': {
    asks: [
      'What are the parts of an AI accelerator, and what does each one do?',
      'Why does the memory sit on the package instead of on the motherboard?',
      'Where does a kilowatt of heat go?',
    ],
    recap: [
      'An accelerator is a package: a compute die, HBM stacks and an interposer wiring them together.',
      'The weights live in HBM, not on the die. Every multiply starts with a trip across the interposer.',
      'Tensor cores do the arithmetic; most of the rest of the package exists to feed and cool them.',
    ],
    check: {
      q: 'Why are the HBM stacks bonded a few millimetres from the die, instead of sitting in sockets on the board like ordinary RAM?',
      options: [
        'It makes the package cheaper to build',
        'Short links allow thousands of wires, which is what gives HBM its bandwidth',
        'The memory needs the die’s heat to work',
      ],
      answer: 1,
      why: 'Bandwidth is wires × speed per wire. Only an interposer inside the package can route a bus over a thousand bits wide, and only across a few millimetres. A socket on a board gets a few hundred wires; even running faster, they carry far less in total.',
    },
    updated: 'November 2026',
  },
  '/memory': {
    asks: [
      'What is HBM, and how is it different from ordinary DRAM?',
      'Why does memory bandwidth, not compute, cap tokens per second?',
      'What is the memory wall, and why has it not gone away?',
    ],
    recap: [
      'HBM stacks DRAM dies vertically and talks to the GPU over a bus a thousand or more bits wide.',
      'Generating a token means reading the weights once, so bandwidth sets the ceiling on speed.',
      'Since 2016 compute grew about 1000× and bandwidth only about 26×. That gap is the memory wall.',
    ],
    check: {
      q: 'The H200 has exactly the H100’s compute (989 TFLOPS) but its memory is faster: 4.8 TB/s instead of 3.35 TB/s. For one user on a model that fits both, what happens to tokens per second?',
      options: ['Nothing, the compute is the same', 'It goes up about 40%', 'It doubles'],
      answer: 1,
      why: 'Decode is memory-bound, so speed follows bandwidth: 4.8 ÷ 3.35 ≈ 1.43. The extra compute an H100 already has was sitting idle.',
    },
    updated: 'November 2026',
  },
  '/inference': {
    asks: [
      'What do TTFT and TPOT measure, and which part of the chip sets each?',
      'Why does batching make serving so much cheaper?',
      'How much memory does a model need once real users show up?',
    ],
    recap: [
      'Prefill is compute-bound and sets time to first token; decode is memory-bound and sets the pace after it.',
      'One pass over the weights can serve a whole batch, so throughput scales with users until something else runs out.',
      'Serving memory is the weights plus a KV cache per conversation. The cache is usually what runs out first.',
    ],
    check: {
      q: 'One user gets about 40 tokens/s from a GPU. You put 16 users on the same GPU in one batch. Roughly what does each of them see?',
      options: ['About 2.5 tokens/s each', 'About 40 tokens/s each', 'About 640 tokens/s each'],
      answer: 1,
      why: 'The same read of the weights now produces 16 tokens instead of one, so the GPU’s total goes up about 16× while each user’s stream barely slows. It ends when KV-cache reads or compute start to dominate.',
    },
    updated: 'November 2026',
  },
  '/scaling': {
    asks: [
      'How much compute does it take to train a model of a given size?',
      'What are the four ways to split one model across many GPUs?',
      'Why does a cluster deliver less than half of its headline FLOPS?',
    ],
    recap: [
      'Training compute is about 6 × parameters × tokens. The rest is how to spread that over hardware.',
      'Real runs combine data, tensor and pipeline parallelism; each one pays in communication or idle time.',
      'Inside a rack NVLink makes 72 GPUs act as one. Between racks the network sets the limit, and 40–50% utilisation is good.',
    ],
    check: {
      q: 'You grow a training cluster from 500 GPUs to 1,000. Why doesn’t the run finish in half the time?',
      options: [
        'The model has to be retrained from scratch',
        'GPUs wait on each other: more time goes to gradient exchange and pipeline bubbles',
        'The extra GPUs run at lower clock speed',
      ],
      answer: 1,
      why: 'Every step ends with all GPUs agreeing on the gradients. The more of them there are, the larger the share of each step spent talking and waiting rather than multiplying.',
    },
    updated: 'November 2026',
  },
  '/lineup': {
    asks: [
      'What changed between Ampere, Hopper and Blackwell, and between AMD’s Instinct generations?',
      'Which numbers on a spec sheet matter for training, and which for serving?',
      'How fast has each of those numbers actually grown?',
    ],
    recap: [
      'Recent generations grew memory and interconnect as much as raw compute.',
      'For serving, read capacity (what fits) and bandwidth (how fast it streams) before TFLOPS.',
      'Power climbed with everything else: from 400 W a chip to more than a kilowatt.',
    ],
    check: {
      q: 'You are choosing a chip to stream tokens to one user as fast as possible. Which single spec predicts it best?',
      options: ['Peak TFLOPS', 'Memory bandwidth (TB/s)', 'Transistor count'],
      answer: 1,
      why: 'Each token needs one full read of the active weights, so tokens per second is bandwidth divided by model size. Peak TFLOPS matter for training and for the prompt, not for the stream.',
    },
    updated: 'November 2026',
  },
  '/silicon': {
    asks: [
      'Why do Google, Amazon, Microsoft and OpenAI design their own chips?',
      'What does a custom chip give up compared with a GPU?',
      'What can a desk-side machine really run?',
    ],
    recap: [
      'A custom chip trades the GPU’s flexibility for lower cost on a workload its owner already knows.',
      'The same two numbers decide what any of them can serve: memory capacity and memory bandwidth.',
      'Unified-memory boxes hold big models but stream them slowly; graphics cards are the reverse.',
    ],
    check: {
      q: 'Why would a company that already buys every GPU it can get also spend years building its own chip?',
      options: [
        'Custom chips are faster at everything',
        'It knows exactly what it runs, so it can drop what it doesn’t need and pay less per token',
        'GPUs cannot run large language models',
      ],
      answer: 1,
      why: 'A GPU has to run every model and every kernel anyone writes. A hyperscaler serving its own models can spend the silicon on what those models need, and stop paying a merchant vendor’s margin.',
    },
    updated: 'November 2026',
  },
  '/models': {
    asks: [
      'Will a given open model fit on a given chip, and how many chips does it need?',
      'How fast will it stream, and for how many users at once?',
      'What does that speed cost in hardware?',
    ],
    recap: [
      'Weights take parameters × bits ÷ 8 bytes. Add a KV cache per user and compare with memory capacity.',
      'Per-user speed is roughly bandwidth ÷ the bytes read per token; batching multiplies the total.',
      'The cheapest hardware that fits is rarely the fastest. The chart shows the trade.',
    ],
    check: {
      q: 'A model has 120 billion parameters. Stored at 4 bits each, about how much memory do the weights alone need?',
      options: ['15 GB', '60 GB', '120 GB', '480 GB'],
      answer: 1,
      why: '120 billion × 4 bits ÷ 8 = 60 billion bytes. At 16 bits the same model needs 240 GB, which is why precision is the first knob to turn.',
    },
    updated: 'November 2026',
  },
  '/ecosystem': {
    asks: [
      'Which companies make each layer of an AI accelerator?',
      'Where are there only two or three suppliers?',
      'What limits how many accelerators ship this year?',
    ],
    recap: [
      'No company makes a GPU alone: design, memory, foundry, packaging and interconnect are separate businesses.',
      'The tightest layers have the fewest suppliers: three HBM makers, and one foundry making nearly all the dies.',
      'The limit has moved off the die, to memory, advanced packaging and power.',
    ],
    check: {
      q: 'Suppose the foundry could print twice as many GPU dies next quarter. Why wouldn’t twice as many accelerators ship?',
      options: [
        'Nobody wants more of them',
        'Each die still needs HBM stacks and a slot on an advanced-packaging line, and both are sold out',
        'Dies can only be made in fixed batches',
      ],
      answer: 1,
      why: 'A die is not a product until it is bonded to memory on an interposer. HBM supply and CoWoS packaging capacity, then power for the datacenter, are what gate shipments.',
    },
    updated: 'November 2026',
  },
  '/markets': {
    asks: [
      'Which public companies sit at each layer of the stack?',
      'How does each one’s business connect to something in this guide?',
      'Which smaller names are tied to the bottlenecks?',
    ],
    recap: [
      'Every layer of the stack has listed companies; the tickers here are grouped the way the guide is.',
      'The link between a company and AI demand is usually a physical part: a die, a memory stack, a cable.',
      'Prices are live and move for many reasons. Nothing here is investment advice.',
    ],
    check: {
      q: 'Why does a memory maker’s results follow AI accelerator shipments so closely?',
      options: [
        'Memory makers own the GPU designers',
        'Every accelerator needs several HBM stacks, and only three companies make them',
        'Memory is the most expensive part to design',
      ],
      answer: 1,
      why: 'Most datacenter accelerators carry four to twelve HBM stacks, and outside China there is no second source beyond SK hynix, Samsung and Micron.',
    },
    updated: 'November 2026',
  },
}
