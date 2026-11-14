// ---------------------------------------------------------------------------
// The serving playbook on /inference: the techniques that turn a model that
// merely runs into one that is cheap and fast to serve.
//
// Source policy (borrowed from wafer-ai/gpu-perf-engineering-resources): every
// number in `payoff` is the one the original paper states, with its baseline
// and hardware in `payoffNote`. Where a paper gives no clean headline number,
// the payoff is described in words instead of inventing one.
// ---------------------------------------------------------------------------

export type PlayGroupId = 'schedule' | 'kv' | 'kernels' | 'weights' | 'decode' | 'long' | 'scale' | 'output'

export interface PlayGroup {
  id: PlayGroupId
  label: string
  /** what this group of techniques attacks */
  attacks: string
  accent: string
}

export const PLAY_GROUPS: PlayGroup[] = [
  { id: 'schedule', label: 'Scheduling', attacks: 'Idle GPU time between and inside requests', accent: '#00e5ff' },
  { id: 'kv', label: 'KV memory', attacks: 'The KV cache that caps how many conversations fit', accent: '#ff2d9b' },
  { id: 'kernels', label: 'Attention kernels', attacks: 'Slow, memory-hungry attention math', accent: '#ffd400' },
  { id: 'weights', label: 'Fewer bits', attacks: 'Bytes streamed per weight on every decode step', accent: '#76ff03' },
  { id: 'decode', label: 'Fewer steps', attacks: 'One full weight read for every single token', accent: '#a855ff' },
  { id: 'long', label: 'Long context', attacks: 'Attention cost that grows with every token of context', accent: '#ff7a00' },
  { id: 'scale', label: 'Many GPUs', attacks: 'Models and traffic too big for one GPU', accent: '#00ffd0' },
  { id: 'output', label: 'Output control', attacks: 'Overhead of forcing valid JSON or code', accent: '#ff6b8b' },
]

export interface ReadLink {
  label: string
  href: string
}

export interface Play {
  id: string
  group: PlayGroupId
  name: string
  /** short kicker under the name */
  tag: string
  /** one-line summary */
  summary: string
  /** the mechanism, 2–4 sentences */
  how: string
  /** headline payoff, numbers only as the source states them */
  payoff: string
  /** where the payoff number comes from: paper, baseline, hardware */
  payoffNote?: string
  /** the trade-off */
  catch: string
  /** engines and systems that ship it */
  where: string[]
  read: ReadLink[]
}

export const PLAYS: Play[] = [
  // ---- scheduling -----------------------------------------------------------
  {
    id: 'batching',
    group: 'schedule',
    name: 'Continuous batching',
    tag: 'Iteration-level scheduling',
    summary: 'Treat the batch as a pool of slots that refills every decode step, not a fixed group that waits for its slowest member.',
    how:
      'Static batching starts a group of requests together and returns them together, so short answers sit idle while the longest one finishes. Continuous batching, introduced by Orca, schedules at the level of single decode iterations: the moment one request emits its last token, a waiting request takes its slot. New prompts join a running batch instead of waiting for it to drain.',
    payoff: 'Up to 36.9× throughput at the same latency',
    payoffNote: 'Orca (OSDI 2022), GPT-3 175B, against NVIDIA FasterTransformer.',
    catch:
      'A newcomer’s prefill now shares GPU steps with everyone else’s decode, which can stall token streams. That is the problem chunked prefill solves. It also needs a KV cache that can grow and shrink per request, which is why it pairs with PagedAttention.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM', 'Hugging Face TGI'],
    read: [
      { label: 'Orca: iteration-level scheduling (OSDI ’22)', href: 'https://www.usenix.org/conference/osdi22/presentation/yu' },
      { label: 'vLLM and PagedAttention (SOSP ’23)', href: 'https://arxiv.org/html/2309.06180' },
    ],
  },
  {
    id: 'chunked-prefill',
    group: 'schedule',
    name: 'Chunked prefill',
    tag: 'Sarathi-Serve',
    summary: 'Cut long prompts into slices and mix one slice into each decode step, so a big prompt never freezes everyone else’s stream.',
    how:
      'Prefill is compute-bound and decode is memory-bound, so a step that does a little of each uses the GPU better than either alone. Sarathi-Serve splits each prompt into fixed-size chunks and builds every iteration from all the ongoing decodes plus one prefill chunk, sized to a token budget. Running decodes are never paused for a newcomer, which removes the generation stalls continuous batching otherwise causes.',
    payoff: '2.6× serving capacity for Mistral-7B, up to 3.7× for Yi-34B',
    payoffNote: 'Sarathi-Serve (OSDI 2024): serving capacity under tail-latency limits versus vLLM, on one and two A100s respectively.',
    catch:
      'Smaller chunks protect time per output token but lengthen time to first token, and each chunk re-reads the KV cache of the chunks before it. The chunk size is a tuning knob, not a free win.',
    where: ['vLLM (on by default in recent versions)', 'SGLang', 'TensorRT-LLM'],
    read: [{ label: 'Sarathi-Serve (OSDI ’24)', href: 'https://www.usenix.org/system/files/osdi24-agrawal.pdf' }],
  },

  // ---- KV memory --------------------------------------------------------------
  {
    id: 'paged',
    group: 'kv',
    name: 'PagedAttention',
    tag: 'Virtual memory for the KV cache',
    summary: 'Store each conversation’s KV cache in small fixed-size blocks that can live anywhere, like pages in an operating system.',
    how:
      'Earlier servers reserved one contiguous slab of memory per request, sized for the longest possible answer. Most of it was never used, and the gaps between slabs could not be reused. vLLM splits the KV cache into blocks of a few tokens and keeps a per-request block table, so memory is allocated as tokens are generated. Blocks can also be shared, so parallel samples or beams from one prompt point at the same physical prompt cache.',
    payoff: 'Under 4% KV memory waste, 2–4× throughput',
    payoffNote:
      'vLLM paper (SOSP 2023): existing systems used only 20–38% of their KV memory for actual tokens. Throughput is versus FasterTransformer and Orca at the same latency.',
    catch:
      'Attention kernels must gather keys and values through the block table instead of reading one contiguous array, which needs custom kernels. Block size trades a little internal waste against lookup overhead.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM (paged KV)', 'Hugging Face TGI'],
    read: [{ label: 'Efficient Memory Management for LLM Serving with PagedAttention', href: 'https://arxiv.org/html/2309.06180' }],
  },
  {
    id: 'prefix-caching',
    group: 'kv',
    name: 'Prefix caching',
    tag: 'RadixAttention',
    summary: 'Keep the KV cache of prompts you have already seen, so a shared system prompt or chat history is computed once, not per request.',
    how:
      'Many requests start with the same tokens: a long system prompt, few-shot examples, a document being questioned, or the earlier turns of a chat. SGLang stores finished KV blocks in a radix tree keyed by token sequence. A new request walks the tree, reuses the longest matching prefix, and only prefills what is new. Eviction is least-recently-used over the tree’s leaves.',
    payoff: 'Up to 6.4× throughput',
    payoffNote: 'SGLang paper, across agent, reasoning, extraction and multi-turn chat workloads versus other inference systems. Gains depend entirely on how much prefix your traffic shares.',
    catch:
      'It only helps when prefixes repeat exactly, token for token, so prompts should put the stable part first. Cached prefixes compete with live conversations for KV memory, and routing a user to a different server loses the cache, which is why KV-aware routers exist.',
    where: ['SGLang', 'vLLM (automatic prefix caching)', 'TensorRT-LLM (KV reuse)', 'API “prompt caching” discounts'],
    read: [{ label: 'SGLang: efficient execution of structured LM programs', href: 'https://arxiv.org/html/2312.07104' }],
  },
  {
    id: 'gqa',
    group: 'kv',
    name: 'GQA and MQA',
    tag: 'Share key/value heads',
    summary: 'Let groups of query heads share one key/value head, so the KV cache shrinks by the group size.',
    how:
      'Standard multi-head attention keeps separate keys and values for every head. Multi-query attention (MQA) shares one key/value head across all query heads; grouped-query attention (GQA) is the middle ground, with a few key/value heads each serving a group. The KV cache, and the bytes read for it every decode step, shrink by heads ÷ KV heads.',
    payoff: 'KV cache ÷ 8 for Llama 3 70B',
    payoffNote: '64 query heads share 8 KV heads. The GQA paper shows quality close to full multi-head attention at speed close to MQA, and converts existing checkpoints using about 5% of the original pre-training compute.',
    catch:
      'MQA can cost quality and training stability, which is why GQA won. It is an architecture choice made before training; a server cannot switch it on for an existing model.',
    where: ['Llama 3', 'Qwen', 'Mistral', 'Gemma', 'most open models since 2023'],
    read: [{ label: 'GQA: training generalized multi-query models', href: 'https://arxiv.org/abs/2305.13245' }],
  },
  {
    id: 'mla',
    group: 'kv',
    name: 'Multi-head latent attention',
    tag: 'DeepSeek’s compressed KV',
    summary: 'Cache one small compressed vector per token instead of full keys and values, and expand it on the fly.',
    how:
      'MLA projects each token’s keys and values down into a shared low-rank latent vector and caches only that, plus a small slice for positional encoding. At attention time the up-projection can be folded into the query and output matrices, so the full keys and values are never materialised in memory. It keeps every head distinct, unlike MQA, while caching less than GQA.',
    payoff: 'KV cache −93.3%, max generation throughput 5.76×',
    payoffNote: 'DeepSeek-V2 technical report, versus the dense DeepSeek 67B.',
    catch:
      'Decode attention does more math per byte, which suits GPUs well but needs dedicated kernels such as FlashMLA. Like GQA, it is baked in at training time.',
    where: ['DeepSeek V2, V3 and R1', 'Kimi K2', 'models built on the DeepSeek-V3 architecture'],
    read: [{ label: 'DeepSeek-V2 technical report', href: 'https://arxiv.org/abs/2405.04434' }],
  },
  {
    id: 'kv-quant',
    group: 'kv',
    name: 'KV-cache quantization',
    tag: 'FP8 and 2-bit KV',
    summary: 'Store cached keys and values in 8, 4 or even 2 bits, so twice or more conversations fit in the same memory.',
    how:
      'Once the weights are small, the KV cache dominates memory at long context and large batch. FP8 KV, a per-tensor scaled format, is the common production setting. KIVI goes further: keys have outlier channels, so it quantizes keys per channel and values per token, keeping the most recent tokens in full precision.',
    payoff: '2.6× less peak memory, up to 4× larger batch, 2.35–3.47× throughput',
    payoffNote: 'KIVI (ICML 2024), 2-bit KV on Llama, Falcon and Mistral with near-unchanged quality. FP8 KV halves the cache relative to BF16 by construction.',
    catch:
      'Errors in the KV cache compound across long generations, and long-context retrieval tasks are the first to suffer. Production systems usually stop at FP8.',
    where: ['vLLM, SGLang and TensorRT-LLM (FP8 KV)', 'research engines (2-bit and 4-bit)'],
    read: [{ label: 'KIVI: tuning-free asymmetric 2-bit KV cache quantization', href: 'https://proceedings.mlr.press/v235/liu24bz.html' }],
  },

  // ---- attention kernels --------------------------------------------------------
  {
    id: 'flashattention',
    group: 'kernels',
    name: 'FlashAttention',
    tag: 'IO-aware exact attention',
    summary: 'Compute attention tile by tile in on-chip memory, never writing the giant score matrix out to HBM.',
    how:
      'Naive attention writes an N × N score matrix to HBM, reads it back for the softmax, and reads it again to weight the values: memory traffic that grows with the square of the sequence. FlashAttention loads blocks of queries, keys and values into on-chip SRAM, uses an online softmax to keep running statistics, and writes only the final output. The result is exact, not an approximation. Versions 2, 3 and 4 re-tune the work split for each GPU generation, including Hopper’s asynchronous copies and FP8 and Blackwell’s tensor memory.',
    payoff: 'FA2 ≈ 2× FA1; FA3 1.5–2× FA2 at up to 740 TFLOP/s',
    payoffNote: 'FlashAttention-2 reached 50–73% of A100 peak. FlashAttention-3 numbers are FP16 on H100 (75% utilisation), with FP8 close to 1.2 PFLOP/s.',
    catch:
      'Each GPU generation needs a new, hand-tuned kernel, and new attention variants (sliding windows, MLA, sparse patterns) need their own versions.',
    where: ['PyTorch scaled_dot_product_attention', 'vLLM', 'SGLang', 'TensorRT-LLM', 'nearly every training stack'],
    read: [
      { label: 'FlashAttention (2022)', href: 'https://arxiv.org/abs/2205.14135' },
      { label: 'FlashAttention-3 (2024)', href: 'https://arxiv.org/abs/2407.08608' },
      { label: 'FlashAttention-4 (MLSys 2026)', href: 'https://proceedings.mlsys.org/paper_files/paper/2026/file/ae8b0b5838ba510daff1198474e7b984-Paper-Conference.pdf' },
    ],
  },
  {
    id: 'flashinfer',
    group: 'kernels',
    name: 'Serving attention kernels',
    tag: 'FlashInfer',
    summary: 'A kernel library built for serving’s messy reality: paged caches, ragged batches and many attention variants.',
    how:
      'Serving batches are ragged: every request has a different context length, cached prefix and page layout. FlashInfer represents all KV layouts as block-sparse formats, compiles attention variants just in time from templates, and balances work across the GPU’s SMs ahead of each step so the launch stays compatible with CUDA Graphs.',
    payoff: 'Lower inter-token latency in production engines',
    payoffNote: 'The FlashInfer paper (MLSys 2025) reports latency reductions against compiler-generated and earlier hand-written backends; exact gains vary by workload.',
    catch: 'Another layer of kernels to keep in step with every new GPU and model architecture.',
    where: ['SGLang', 'vLLM', 'MLC-LLM'],
    read: [{ label: 'FlashInfer (MLSys 2025)', href: 'https://proceedings.mlsys.org/paper_files/paper/2025/hash/dbf02b21d77409a2db30e56866a8ab3a-Abstract-Conference.html' }],
  },

  // ---- fewer bits ----------------------------------------------------------------
  {
    id: 'quant',
    group: 'weights',
    name: 'Weight-only quantization',
    tag: 'GPTQ, AWQ',
    summary: 'Store weights in 4 bits while keeping the math in 16, so every decode step streams a quarter of the bytes.',
    how:
      'Decode is memory-bound, so reading fewer bytes per weight speeds it up almost proportionally. GPTQ quantizes one layer at a time and uses second-order information to adjust the remaining weights to cancel the error. AWQ notices that about 1% of weight channels matter most, identified by activation size, and scales them up before quantizing to protect them. Weights are expanded back to 16-bit inside the matmul kernel.',
    payoff: '70B: 140 GB → about 35 GB; GPTQ ≈ 3.25× faster on A100',
    payoffNote: 'Memory is simple arithmetic at 4 bits per weight. GPTQ reports 3.25× on A100 and 4.5× on A6000 over FP16; AWQ’s TinyChat reports over 3× over the Hugging Face FP16 implementation.',
    catch:
      'Compute stays at 16-bit, so it helps small-batch decode far more than large-batch serving. Quality loss is small at 4 bits and grows quickly below that.',
    where: ['llama.cpp (GGUF)', 'vLLM', 'TensorRT-LLM', 'most local-inference tools'],
    read: [
      { label: 'GPTQ (2022)', href: 'https://arxiv.org/abs/2210.17323' },
      { label: 'AWQ (MLSys 2024)', href: 'https://proceedings.mlsys.org/paper_files/paper/2024/file/42a452cbafa9dd64e9ba4aa95cc1ef21-Paper-Conference.pdf' },
    ],
  },
  {
    id: 'lowp',
    group: 'weights',
    name: 'FP8 and FP4 end to end',
    tag: 'SmoothQuant, NVFP4, MXFP4',
    summary: 'Quantize weights and activations together so the tensor cores themselves run at 8 or 4 bits.',
    how:
      'To use FP8 or FP4 tensor cores, activations must be quantized too, and activations have large outlier channels. SmoothQuant moves that difficulty from activations into the weights with a per-channel scale, making 8-bit weights and activations work. FP4 needs finer scaling: microscaling formats give every small block of values its own scale (32 values with a power-of-two scale in OCP MXFP4, 16 values with an FP8 scale in NVIDIA’s NVFP4). Rotation methods like QuaRot remove outliers so even the KV cache can run in 4 bits.',
    payoff: 'SmoothQuant: up to 1.56× faster, 2× less memory',
    payoffNote: 'SmoothQuant (ICML 2023), W8A8 versus FP16 with negligible accuracy loss. FP4 doubles tensor-core throughput again over FP8 on Blackwell.',
    catch:
      'Needs hardware support: FP8 from Ada, Hopper and MI300, FP4 from Blackwell and MI355X. Calibration matters, and some layers usually stay in higher precision.',
    where: ['TensorRT-LLM and Model Optimizer', 'vLLM', 'SGLang', 'NVIDIA Transformer Engine'],
    read: [
      { label: 'SmoothQuant (ICML 2023)', href: 'https://proceedings.mlr.press/v202/xiao23c.html' },
      { label: 'OCP Microscaling (MX) formats spec', href: 'https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf/' },
      { label: 'NVIDIA: introducing NVFP4', href: 'https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/' },
    ],
  },

  // ---- fewer steps -----------------------------------------------------------------
  {
    id: 'speculative',
    group: 'decode',
    name: 'Speculative decoding',
    tag: 'Draft and verify',
    summary: 'A small draft model guesses several tokens ahead; the big model checks them all in one parallel pass.',
    how:
      'A decode step reads every weight to produce one token, leaving the GPU’s compute mostly idle. A cheap draft model proposes k tokens, and the target model scores all k + 1 positions in a single forward pass, which costs about the same as producing one token. A rejection-sampling rule accepts the longest run the target agrees with, so the output distribution is exactly the target model’s.',
    payoff: '2–3× faster with identical outputs',
    payoffNote: 'Leviathan et al. (ICML 2023) on T5-XXL. DeepMind’s speculative sampling reports 2–2.5× on Chinchilla 70B.',
    catch:
      'Speed depends on how often the draft is right, which varies by task. At large batch sizes the GPU is no longer idle, so the gain shrinks. The draft model also needs memory.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM', 'llama.cpp'],
    read: [
      { label: 'Fast inference via speculative decoding (ICML 2023)', href: 'https://proceedings.mlr.press/v202/leviathan23a.html' },
      { label: 'Speculative sampling (DeepMind, 2023)', href: 'https://arxiv.org/abs/2302.01318' },
    ],
  },
  {
    id: 'self-draft',
    group: 'decode',
    name: 'Self-drafting heads',
    tag: 'Medusa, EAGLE-3',
    summary: 'Skip the separate draft model: bolt small prediction heads onto the target model itself.',
    how:
      'Medusa adds several extra decoding heads that each predict a token further ahead, and verifies a tree of candidates in one pass. EAGLE drafts at the feature level, predicting the model’s next hidden state rather than the token. EAGLE-3 fuses features from several layers and trains the drafter on its own multi-step outputs, which keeps acceptance high as drafts get longer.',
    payoff: 'Medusa-2: 2.3–3.6×; EAGLE-3: up to 6.5×',
    payoffNote: 'Peak speedups as reported in each paper. EAGLE-3 is about 1.4× faster than EAGLE-2, and gives 1.38× throughput at batch size 64 in SGLang.',
    catch: 'The heads must be trained for each target model, and like any speculation the benefit fades at large batch sizes.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM'],
    read: [
      { label: 'Medusa (2024)', href: 'https://arxiv.org/html/2401.10774' },
      { label: 'EAGLE (ICML 2024)', href: 'https://proceedings.mlr.press/v235/li24bt.html' },
      { label: 'EAGLE-3 (NeurIPS 2025)', href: 'https://proceedings.neurips.cc/paper_files/paper/2025/hash/c7b5a35ea98b62512a869c19ea7b03cb-Abstract-Conference.html' },
    ],
  },

  // ---- long context ------------------------------------------------------------------
  {
    id: 'sparse-attention',
    group: 'long',
    name: 'Sparse attention',
    tag: 'NSA, DeepSeek Sparse Attention',
    summary: 'Let each new token attend to a selected subset of the context instead of all of it.',
    how:
      'Full attention reads every cached token for every new token, so cost grows with context length. Native Sparse Attention trains the model with a hierarchy of compressed blocks, selected blocks and a local window, laid out to match GPU memory access. DeepSeek-V3.2’s sparse attention adds a lightweight learned indexer that scores past tokens and passes only the top-k to full attention.',
    payoff: 'Attention cost tied to the selected budget, not the full context',
    payoffNote: 'Both papers report large speedups at long context (64K tokens and beyond) with quality matching full attention; the exact factor depends on context length.',
    catch:
      'The model has to be trained or adapted for it; you cannot sparsify an arbitrary dense model for free. The KV cache still has to be stored, even if most of it is not read every step.',
    where: ['DeepSeek V3.2 and later', 'vLLM and SGLang support for those models'],
    read: [
      { label: 'Native Sparse Attention (2025)', href: 'https://arxiv.org/abs/2502.11089' },
      { label: 'DeepSeek-V3.2 (2025)', href: 'https://arxiv.org/abs/2512.02556' },
    ],
  },
  {
    id: 'ring-attention',
    group: 'long',
    name: 'Ring attention',
    tag: 'Context parallelism',
    summary: 'Spread one very long sequence across GPUs and pass the KV blocks around a ring.',
    how:
      'When one sequence’s KV cache is too big for a GPU, split the sequence into blocks, one per device. Each device keeps its queries and passes its key/value block to its neighbour, overlapping the transfer with computing attention on the block it just received. After a full lap every query has seen every key, exactly.',
    payoff: 'Maximum context grows with the number of devices',
    payoffNote: 'Ring Attention (2023): exact attention, with communication hidden behind computation when blocks are large enough.',
    catch: 'Needs a fast interconnect, and it helps prefill of huge contexts far more than ordinary decode.',
    where: ['Long-context training stacks', 'context parallelism in Megatron and TensorRT-LLM'],
    read: [{ label: 'Ring Attention with blockwise transformers', href: 'https://arxiv.org/abs/2310.01889' }],
  },

  // ---- many GPUs ------------------------------------------------------------------------
  {
    id: 'tensor-parallel',
    group: 'scale',
    name: 'Tensor parallelism',
    tag: 'Split every layer',
    summary: 'Split each weight matrix across GPUs so they share both the memory and the bandwidth of every decode step.',
    how:
      'Megatron-style tensor parallelism splits the first matrix of each MLP and attention block by columns and the second by rows, so each GPU computes its slice independently and one all-reduce per block combines the results. Each GPU stores 1/N of the weights and streams 1/N of the bytes, so per-token latency drops as well as memory.',
    payoff: 'Fits models no single GPU can hold, and cuts per-token latency',
    payoffNote: 'Mechanism from Megatron-LM (2019). The speedup depends on how fast the all-reduce is.',
    catch:
      'Two all-reduces per layer on every token make it latency-sensitive, so it is kept inside one NVLink or Infinity Fabric domain, typically 8 GPUs or one NVL72 rack. Beyond that, pipeline or expert parallelism take over.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM', 'every multi-GPU engine'],
    read: [{ label: 'Megatron-LM (2019)', href: 'https://arxiv.org/abs/1909.08053' }],
  },
  {
    id: 'expert-parallel',
    group: 'scale',
    name: 'Expert parallelism',
    tag: 'Serving mixture-of-experts',
    summary: 'Put different experts on different GPUs and send each token only to the experts it was routed to.',
    how:
      'A mixture-of-experts model stores hundreds of expert networks but uses only a few per token. Expert parallelism spreads the experts over many GPUs and moves tokens with two all-to-all exchanges per MoE layer: dispatch to the chosen experts, then combine the results. DeepEP provides kernels for those exchanges, and EPLB replicates the most popular experts and rebalances placement from measured load.',
    payoff: 'Lets huge, sparse models run at large batch with small per-GPU memory',
    payoffNote: 'DeepSeek-V3 describes the full model-and-system design; gains depend on routing balance and interconnect.',
    catch:
      'All-to-all traffic is bursty and unbalanced, and one overloaded expert slows the whole layer. It needs big batches to keep every expert busy, so it suits large deployments rather than a single server.',
    where: ['SGLang', 'vLLM', 'TensorRT-LLM', 'DeepSeek’s own inference system'],
    read: [
      { label: 'DeepSeek-V3 technical report', href: 'https://arxiv.org/html/2412.19437' },
      { label: 'DeepEP: expert-parallel communication', href: 'https://github.com/deepseek-ai/DeepEP' },
      { label: 'EPLB: expert load balancer', href: 'https://github.com/deepseek-ai/EPLB' },
    ],
  },
  {
    id: 'disagg',
    group: 'scale',
    name: 'Disaggregated serving',
    tag: 'Split prefill from decode',
    summary: 'Run compute-bound prefill and memory-bound decode on separate GPU pools and stream the KV cache between them.',
    how:
      'Prefill and decode want different things: prefill wants compute and a small batch for a fast first token, decode wants bandwidth and a big batch. On shared GPUs they interfere. Disaggregation gives each phase its own pool, with its own parallelism and size, and ships the KV cache from prefill to decode workers over NVLink or RDMA. Mooncake builds the whole system around a distributed KV cache pool.',
    payoff: 'DistServe: 7.4× more requests or 12.6× tighter latency targets',
    payoffNote: 'DistServe (OSDI 2024), versus colocated serving while meeting latency targets for over 90% of requests. Splitwise reports 1.4× throughput at 20% lower cost.',
    catch:
      'Moving the KV cache costs bandwidth and adds a hop, so it pays off at scale with a fast network. Two pools also mean twice the capacity planning.',
    where: ['NVIDIA Dynamo', 'llm-d', 'SGLang', 'vLLM', 'Mooncake (Kimi)'],
    read: [
      { label: 'DistServe (OSDI ’24)', href: 'https://arxiv.org/html/2401.09670' },
      { label: 'Splitwise (ISCA ’24)', href: 'https://www.microsoft.com/en-us/research/publication/splitwise-efficient-generative-llm-inference-using-phase-splitting/' },
      { label: 'Mooncake (FAST ’25)', href: 'https://www.usenix.org/conference/fast25/presentation/qin' },
    ],
  },

  // ---- output control -------------------------------------------------------------------
  {
    id: 'structured',
    group: 'output',
    name: 'Structured decoding',
    tag: 'Grammar-constrained output',
    summary: 'Mask out every token that would break a JSON schema or grammar, so the output is valid by construction.',
    how:
      'At each step the engine works out which vocabulary tokens keep the output inside the grammar and sets the others’ probabilities to zero. Outlines compiles regular expressions into a finite-state index over the vocabulary. XGrammar handles full context-free grammars by precomputing masks for the tokens that do not depend on parser state and checking only the rest at runtime, overlapping that work with the GPU.',
    payoff: 'XGrammar: up to 100× faster mask generation',
    payoffNote: 'XGrammar (MLSys 2025) versus earlier grammar engines, with near-zero overhead in end-to-end serving.',
    catch:
      'Forcing a format can change what the model says, not just how; careful implementations aim to keep the intended distribution. Complex grammars still cost CPU time per token.',
    where: ['vLLM', 'SGLang', 'TensorRT-LLM', 'API “structured outputs” modes'],
    read: [
      { label: 'XGrammar (MLSys 2025)', href: 'https://proceedings.mlsys.org/paper_files/paper/2025/file/5c20ca4b0b20b0bd2f1d839dc605e70f-Paper-Conference.pdf' },
      { label: 'Efficient guided generation (Outlines)', href: 'https://arxiv.org/abs/2307.09702' },
    ],
  },
]

export const PLAYBOOK_FURTHER_READING = {
  label: 'AI Performance Engineering, wafer-ai',
  href: 'https://github.com/wafer-ai/gpu-perf-engineering-resources',
}
