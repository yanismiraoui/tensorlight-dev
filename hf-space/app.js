// Will it fit? — reads a model's config.json and safetensors index from the Hub
// and runs TensorLight's first-order estimator (tensorlight.dev/models) on it.
// No dependencies; everything happens in the browser.

// TensorLight: each checked model and each chip has its own page there
const SITE = 'https://tensorlight.dev'
const HUB = 'https://huggingface.co'
const EXAMPLES = ['openai/gpt-oss-120b', 'Qwen/Qwen3.5-122B-A10B', 'google/gemma-4-31B-it', 'deepseek-ai/DeepSeek-V3.2', 'moonshotai/Kimi-K2.6', 'openai/gpt-oss-20b']
const PRECS = [
  { id: 'native', label: 'As released', bits: null },
  { id: 'bf16', label: 'BF16', bits: 16 },
  { id: 'fp8', label: 'FP8', bits: 8 },
  { id: 'q4', label: '4-bit', bits: 4.5 },
]
const KVS = [
  { id: 'bf16', label: 'BF16', bytes: 2 },
  { id: 'fp8', label: 'FP8', bytes: 1 },
]
const DTYPE_BYTES = { F64: 8, F32: 4, I32: 4, U32: 4, BF16: 2, F16: 2, I16: 2, F8_E4M3: 1, F8_E5M2: 1, F8_E8M0: 1, U8: 1, I8: 1, BOOL: 1 }

const $ = (id) => document.getElementById(id)
const state = { model: null, prec: 'native', kv: 'fp8', ctx: 8192, usersPos: 0 }
let DATA = null

// ---------- formatting ----------
const fmtGB = (b) => (b >= 1e12 ? `${(b / 1e12).toFixed(2)} TB` : b >= 1e11 ? `${Math.round(b / 1e9)} GB` : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`)
const fmtB = (n) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e11 ? 0 : 1)}B` : `${Math.round(n / 1e6)}M`)
const fmtTok = (t) => (t >= 1e6 ? `${(t / 1e6).toFixed(1)}M` : t >= 1024 ? `${Math.round(t / 1024)}K` : `${t}`)
const fmtRate = (r) => (r >= 1000 ? `${(r / 1000).toFixed(1)}k` : r >= 10 ? `${Math.round(r)}` : r.toFixed(1))
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// log sliders: context from 1K to the model's window, users from 1 to 256
const logVal = (pos, lo, hi) => Math.round(lo * Math.pow(hi / lo, pos / 1000))
const ctxHi = (m) => Math.max(2048, m?.maxContext ?? 131072)
const ctxOf = (m) => Math.min(state.ctx, ctxHi(m))
const ctxFromPos = (pos, m) => {
  const v = logVal(pos, 1024, ctxHi(m))
  return Math.min(ctxHi(m), Math.round(v / 1024) * 1024)
}
const posFromCtx = (ctx, m) => Math.round((1000 * Math.log(ctx / 1024)) / Math.log(ctxHi(m) / 1024))
const usersOf = () => Math.max(1, logVal(state.usersPos, 1, 256))

// ---------- reading a model from the Hub ----------
async function getJSON(url, tries = 2) {
  let r
  try {
    r = await fetch(url)
  } catch (e) {
    // a dropped connection: try once more before giving up
    if (tries > 1) return new Promise((ok) => setTimeout(ok, 800)).then(() => getJSON(url, tries - 1))
    throw e
  }
  if ((r.status === 429 || r.status >= 500) && tries > 1) {
    await new Promise((ok) => setTimeout(ok, 1500))
    return getJSON(url, tries - 1)
  }
  if (!r.ok) {
    const e = new Error(`${r.status}`)
    e.status = r.status
    throw e
  }
  return r.json()
}

/** the original a quantized copy was made from: unsloth/Qwen4-35B-A3B-GGUF -> Qwen/Qwen4-35B-A3B */
const quantizedFrom = (info) => (info.tags ?? []).find((t) => t.startsWith('base_model:quantized:'))?.slice('base_model:quantized:'.length) ?? null

async function readModel(id, via = null) {
  let info
  try {
    info = await getJSON(`${HUB}/api/models/${id}?expand[]=safetensors&expand[]=gated&expand[]=tags`)
  } catch (e) {
    throw new Error(
      e.status === 404 || e.status === 401
        ? `No public model called “${id}” on the Hub.`
        : e.status === 429
          ? 'The Hub is rate-limiting requests from this browser; try again in a minute.'
          : `The Hub didn’t answer (${e.message}). Check your connection and try again.`,
    )
  }
  // a GGUF, MLX or other quantized copy has no config or safetensors of its own: read the model it was made from
  if (!info.safetensors?.total && !via) {
    const base = quantizedFrom(info)
    if (base && base.toLowerCase() !== id.toLowerCase()) {
      const m = await readModel(base, id)
      m.notes.unshift(`${id} is a quantized copy, so this reads its original, ${base}. Pick the precision that matches the copy (4-bit for a Q4 GGUF).`)
      return m
    }
  }
  let cfg
  try {
    cfg = await getJSON(`${HUB}/${id}/resolve/main/config.json`)
  } catch (e) {
    if (info.gated) throw new Error(`${id} is gated: its files need you to accept a licence on the Hub, so a browser page can’t read its config.`)
    throw new Error(`${id} has no readable config.json.`)
  }
  const total = info.safetensors?.total
  if (!total) throw new Error(`${id} has no safetensors weights, so its size isn’t known. For a GGUF or MLX copy, try the original model.`)
  let ckptBytes = null
  try {
    const tree = await getJSON(`${HUB}/api/models/${id}/tree/main?recursive=true`)
    const st = tree.filter((f) => f.type === 'file' && f.path.endsWith('.safetensors'))
    const top = st.filter((f) => !f.path.includes('/'))
    // some repos ship the same weights twice (consolidated.safetensors beside model-0000x shards): count one copy
    const shards = top.filter((f) => /^model(-\d+-of-\d+)?\.safetensors$/.test(f.path))
    const use = shards.length ? shards : top.length ? top : st
    ckptBytes = use.reduce((s, f) => s + (f.lfs?.size ?? f.size ?? 0), 0) || null
  } catch {
    // fall back to the dtype counts below
  }
  if (!ckptBytes) {
    ckptBytes = Object.entries(info.safetensors.parameters ?? {}).reduce((s, [dt, n]) => s + n * (DTYPE_BYTES[dt] ?? 2), 0)
  }
  return parseModel(id, cfg, total, ckptBytes, info.safetensors.parameters ?? {})
}

/** read the architecture: layers, KV per token, sliding windows, experts */
function parseModel(id, cfg, total, ckptBytes, dtypes) {
  const c = cfg.text_config ?? cfg.llm_config ?? cfg.language_config ?? cfg
  const notes = []
  let exact = true
  const L = c.num_hidden_layers ?? c.n_layer ?? c.num_layers ?? c.n_layers
  if (!L) throw new Error(`Couldn’t find the layer count in ${id}’s config.`)
  const H = c.num_attention_heads ?? c.n_head ?? c.n_heads
  const KVH = c.num_key_value_heads ?? c.multi_query_group_num ?? c.n_kv_heads ?? H
  const hd = c.head_dim ?? (c.hidden_size && H ? c.hidden_size / H : null)

  // what one attention layer stores per token
  let perLayer
  let attn
  if (c.kv_lora_rank) {
    perLayer = c.kv_lora_rank + (c.qk_rope_head_dim ?? 64)
    attn = 'latent attention (MLA)'
    if (c.index_head_dim) {
      perLayer += c.index_head_dim
      attn = 'MLA + sparse-attention indexer'
    }
  } else if (KVH && hd) {
    perLayer = 2 * KVH * hd
    attn = KVH === 1 ? 'multi-query attention' : KVH < H ? `grouped-query attention (${KVH} KV heads)` : 'multi-head attention'
  } else {
    throw new Error(`Couldn’t read ${id}’s attention heads from its config.`)
  }

  // which layers keep a growing cache: full, sliding-window, or a fixed state (linear attention, Mamba)
  let full = L
  let slid = 0
  let window = c.sliding_window ?? c.attention_window ?? 0
  let kvWindowedExtra = 0
  let kvPerToken = null
  if (Array.isArray(c.compress_ratios)) {
    // DeepSeek V4-style compressed attention: each layer caches 1/r of its latent, plus a short window
    const ratios = c.compress_ratios.slice(0, L)
    const latent = c.head_dim ?? c.kv_lora_rank ?? 512
    kvPerToken = ratios.reduce((s, r) => s + (r ? latent / r + (c.index_head_dim && r <= 4 ? c.index_head_dim / r : 0) : 0), 0)
    window = c.sliding_window ?? 128
    kvWindowedExtra = L * latent
    full = ratios.filter(Boolean).length
    attn = 'compressed attention + short window'
    exact = false
  } else if (Array.isArray(c.layer_types)) {
    const types = c.layer_types.slice(0, L)
    slid = types.filter((t) => /slid|local|chunk/i.test(t)).length
    full = types.filter((t) => /^(full|global|attention|full_attention|global_attention)$/i.test(t)).length
    const other = L - slid - full
    if (other > 0) attn = `${attn} on ${full + slid} of ${L} layers; ${other} linear or recurrent`
    if (slid > 0) attn = `${attn}; ${slid} sliding-window (${window})`
    // some models (Gemma 4) give their full-attention layers their own head layout, sometimes with keys equal to values
    if (c.num_global_key_value_heads && c.global_head_dim) {
      kvPerToken = full * (c.attention_k_eq_v ? 1 : 2) * c.num_global_key_value_heads * c.global_head_dim
    }
  } else if (c.full_attention_interval) {
    full = Math.floor(L / c.full_attention_interval)
    attn = `${attn} on ${full} of ${L} layers; the rest linear`
  } else if (typeof c.hybrid_override_pattern === 'string') {
    full = (c.hybrid_override_pattern.match(/\*/g) ?? []).length
    attn = `${attn} on ${full} layers; the rest Mamba or MLP`
  } else if (c.sliding_window && c.use_sliding_window) {
    exact = false
    notes.push('sliding window is set but the layer split isn’t; treated as full attention')
  }
  if (kvPerToken == null) kvPerToken = full * perLayer
  const kvWindowed = kvWindowedExtra || slid * perLayer

  // mixture of experts: estimate the parameters one token actually uses
  const E = c.n_routed_experts ?? c.num_local_experts ?? c.num_experts ?? c.moe_num_experts
  const k = c.num_experts_per_tok ?? c.experts_per_token ?? c.moe_topk ?? c.moe_k
  let active = total
  let moe = null
  if (E && k && E > k) {
    const inter = c.moe_intermediate_size ?? c.expert_intermediate_size ?? c.intermediate_size
    const dense = c.first_k_dense_replace ?? (Array.isArray(c.mlp_only_layers) ? c.mlp_only_layers.length : 0)
    const step = c.decoder_sparse_step && c.decoder_sparse_step > 1 ? c.decoder_sparse_step : 1
    // multi-token-prediction layers ship with the model but sit outside the main pass
    const moeLayers = Math.floor((L - dense) / step) + (c.num_nextn_predict_layers ?? 0)
    const idle = moeLayers * 3 * c.hidden_size * inter * (E - k)
    if (c.hidden_size && inter && idle > 0 && idle < total * 0.98) {
      active = total - idle
      moe = { E, k }
    } else {
      notes.push('mixture-of-experts sizes not readable; speed uses all parameters')
      exact = false
    }
  }

  // many MoE names state the active size: Qwen3.5-122B-A10B, Nemotron-3-Super-120B-A12B
  const named = /(?:^|[-_.])A(\d+(?:\.\d+)?)B(?:$|[-_.])/i.exec(id.split('/')[1] ?? '')
  if (named && +named[1] * 1e9 < total * 0.9) {
    active = +named[1] * 1e9
    moe = moe ?? { E: null, k: null }
  }
  // a repo can store more than the size in its name: Qwen4-35B-A3B also ships 20B of n-gram embeddings and 2B of MTP heads
  const sized = /(?:^|[-_.])(\d+(?:\.\d+)?)B(?:$|[-_.])/i.exec(id.split('/')[1] ?? '')
  if (sized && total > +sized[1] * 1e9 * 1.25) {
    notes.push(
      `Stores ${fmtB(total)} parameters, more than the ${sized[1]}B in its name. The rest is usually embedding tables, multi-token-prediction heads or a vision encoder; all of it has to sit in memory unless your engine offloads it.`,
    )
  }

  // the models TensorLight has checked by hand: their published active size and cache layout
  const known = DATA.known?.[id.toLowerCase()]
  let checked = false
  if (known) {
    checked = true
    exact = known.exact
    if (known.activeB * 1e9 < total * 0.9) {
      active = known.activeB * 1e9
      moe = moe ?? { E: null, k: null }
    }
    return {
      id, total, active, moe, layers: L, attn: known.attention, kvPerToken: known.kvPerToken, kvWindowed: known.kvWindowed,
      window: known.window, exact, checked, notes: [], page: known.page,
      maxContext: c.max_position_embeddings ?? cfg.max_position_embeddings ?? 131072, ckptBytes, dtypes: Object.keys(dtypes).join(' + '),
    }
  }

  return {
    id,
    total,
    active,
    checked,
    moe,
    layers: L,
    attn,
    kvPerToken,
    kvWindowed,
    window,
    exact,
    notes,
    maxContext: c.max_position_embeddings ?? cfg.max_position_embeddings ?? c.seq_length ?? c.max_sequence_length ?? 131072,
    ckptBytes,
    dtypes: Object.keys(dtypes).join(' + '),
  }
}

// ---------- the estimator (tensorlight.dev/models, src/lib/llmfit.ts) ----------
function groupSizes(d) {
  const out = []
  if (d.grouping === 'any') for (let n = 1; n <= d.maxGroup; n++) out.push(n)
  else {
    for (let n = 1; n <= Math.min(8, d.maxGroup); n *= 2) out.push(n)
    for (let n = 16; n <= d.maxGroup; n += 8) out.push(n)
  }
  return out
}
function computeTF(d, bits) {
  const bf16 = d.bf16 ?? (d.fp8 ? d.fp8 / 2 : d.fp4 ? d.fp4 / 4 : 0)
  if (bits <= 4.6 && d.fp4) return d.fp4
  if (bits <= 8.4 && d.fp8) return d.fp8
  if (bits <= 8.4 && !d.bf16 && d.fp4) return d.fp4 / 2
  return bf16
}
function weightBytes(m, prec) {
  return prec.bits == null ? m.ckptBytes : (m.total * prec.bits) / 8
}
function kvPerUser(m, ctx, bytes) {
  return (m.kvPerToken * ctx + m.kvWindowed * Math.min(ctx, m.window || 0)) * bytes
}
function estimate(d, m, prec, kvBytes, ctx, users) {
  const K = DATA.constants
  const w = weightBytes(m, prec)
  const kv = kvPerUser(m, ctx, kvBytes)
  const need = w + users * kv
  const cap = (n) => n * d.memGB * 1e9 * d.usable
  const sizes = groupSizes(d)
  const n = sizes.find((s) => cap(s) >= need)
  if (n == null) return { fits: false, need }
  const dn = Math.min(n, d.scaleUp)
  const stages = Math.ceil(n / dn)
  const b = Math.max(1, users / stages)
  const bits = (w * 8) / m.total
  const tf = computeTF(d, bits)
  const a = Math.min(1, m.active / m.total)
  const touched = w * (1 - Math.pow(1 - a, b))
  const tMem = (touched + b * kv) / (dn * d.bwTBs * 1e12 * K.ETA_BW)
  const tCmp = (2 * m.active * b) / (dn * tf * 1e12 * K.ETA_C)
  const t = Math.max(tMem, tCmp) + m.layers * (K.LAYER_S + (dn > 1 ? K.LAYER_SYNC_S : 0)) + (stages - 1) * K.STAGE_HOP_S
  return { fits: true, n, dn, need, perUser: 1 / t, throughput: users / t, memBound: tMem >= tCmp, maxUsers: Math.floor((cap(n) - w) / kv) }
}

// ---------- rendering ----------
function segButtons(el, items, key) {
  el.innerHTML = items.map((p) => `<button type="button" data-id="${p.id}" aria-pressed="${state[key] === p.id}">${p.label}</button>`).join('')
  el.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    state[key] = b.dataset.id
    segButtons(el, items, key)
    render()
  }
}

function render() {
  const m = state.model
  const ctx = ctxOf(m)
  const users = usersOf()
  $('ctxv').textContent = `${fmtTok(ctx)} tokens`
  $('ctx').value = posFromCtx(ctx, m)
  $('usersv').textContent = users
  if (!m) return
  const prec = PRECS.find((p) => p.id === state.prec)
  const kvb = KVS.find((k) => k.id === state.kv).bytes
  const w = weightBytes(m, prec)
  const kv = kvPerUser(m, ctx, kvb)

  $('model-card').hidden = false
  $('model-card').innerHTML = `
    <div class="mc-head">
      <a class="mc-name" href="${HUB}/${esc(m.id)}" target="_blank" rel="noopener">${esc(m.id)} ↗</a>
      ${m.page ? `<a class="tag tag--ok tag--link" href="${SITE}/models/${esc(m.page)}" target="_blank" rel="noopener">checked by TensorLight · full answers ↗</a>` : m.checked ? '<span class="tag tag--ok">checked by TensorLight</span>' : ''}
      ${m.exact ? '' : '<span class="tag tag--warn">approximate layout</span>'}
    </div>
    <dl class="mc-facts">
      <div><dt>Parameters</dt><dd>${fmtB(m.total)}${m.moe ? ` <small>${m.checked ? '' : '≈'}${fmtB(m.active)} active per token${m.moe.k ? ` · ${m.moe.k} of ${m.moe.E} experts` : ''}</small>` : ' <small>dense</small>'}</dd></div>
      <div><dt>Weights</dt><dd>${fmtGB(w)} <small>${prec.bits == null ? `as released · ${esc(m.dtypes)}` : prec.label}</small></dd></div>
      <div><dt>KV cache</dt><dd>${fmtGB(kv)} <small>per user at ${fmtTok(ctx)} tokens</small></dd></div>
      <div><dt>Attention</dt><dd><small>${esc(m.attn)} · ${m.layers} layers · up to ${fmtTok(m.maxContext)}</small></dd></div>
    </dl>
    ${m.notes.length ? `<p class="mc-note">${m.notes.map(esc).join(' · ')}</p>` : ''}`

  const rows = DATA.devices.map((d) => ({ d, e: estimate(d, m, prec, kvb, ctx, users) }))
  rows.sort((a, b) => (b.e.fits - a.e.fits) || (b.e.fits ? b.e.perUser - a.e.perUser : 0))
  const top = Math.max(...rows.filter((r) => r.e.fits).map((r) => r.e.perUser), 1)
  $('results').hidden = false
  $('results').innerHTML = `
    <div class="r-head"><span>Chip</span><span>How many</span><span>Each user</span><span>All ${users} user${users > 1 ? 's' : ''}</span></div>
    ${rows
      .map(({ d, e }) =>
        e.fits
          ? `<div class="r-row">
               <span class="r-chip"><a href="${SITE}/hardware/${esc(d.id)}" target="_blank" rel="noopener" title="Everything the ${esc(d.name)} runs, on TensorLight">${esc(d.name)}</a><small>${d.memGB} GB · ${d.bwTBs} TB/s</small></span>
               <span class="r-n">${e.n}×</span>
               <span class="r-speed"><b>${fmtRate(e.perUser)}</b> tok/s<i style="width:${Math.max(2, (e.perUser / top) * 100)}%"></i></span>
               <span class="r-all">${fmtRate(e.throughput)} tok/s<small>${e.memBound ? 'memory-bound' : 'compute-bound'}</small></span>
             </div>`
          : `<div class="r-row r-row--no">
               <span class="r-chip"><a href="${SITE}/hardware/${esc(d.id)}" target="_blank" rel="noopener" title="Everything the ${esc(d.name)} runs, on TensorLight">${esc(d.name)}</a><small>${d.memGB} GB · ${d.bwTBs} TB/s</small></span>
               <span class="r-n">—</span>
               <span class="r-speed">won’t fit</span>
               <span class="r-all"><small>needs ${fmtGB(e.need)}</small></span>
             </div>`,
      )
      .join('')}`

  // the maths, live, for the fastest chip that fits
  const best = rows.find((r) => r.e.fits)
  $('maths').hidden = false
  const perTok = (m.active / m.total) * w + kv
  $('maths-body').innerHTML = `
    <p><code>weights = ${fmtB(m.total)} params × ${prec.bits == null ? `${((w * 8) / m.total).toFixed(1)} bits (as released)` : `${prec.bits} bits`} ÷ 8 = ${fmtGB(w)}</code></p>
    <p><code>KV per user = (${Math.round(m.kvPerToken).toLocaleString('en-US')} values × ${fmtTok(ctx)} tokens${m.kvWindowed ? ` + ${Math.round(m.kvWindowed).toLocaleString('en-US')} × ${Math.min(ctx, m.window)} window` : ''}) × ${kvb} B = ${fmtGB(kv)}</code></p>
    <p><code>memory needed = ${fmtGB(w)} + ${users} × ${fmtGB(kv)} = ${fmtGB(w + users * kv)}</code></p>
    <p><code>read per token, one user ≈ ${m.moe ? `${fmtB(m.active)} active of ${fmtB(m.total)} → ` : ''}${fmtGB((m.active / m.total) * w)} of weights + ${fmtGB(kv)} of cache = ${fmtGB(perTok)}</code></p>
    ${
      best
        ? `<p><code>${esc(best.d.name)}: ${best.e.dn > 1 ? `${best.e.dn} × ` : ''}${best.d.bwTBs} TB/s × 65% ÷ ${fmtGB(perTok)} ≈ ${fmtRate((best.e.dn * best.d.bwTBs * 1e12 * DATA.constants.ETA_BW) / perTok)} tok/s, ${fmtRate(best.e.perUser)} after ${m.layers} layers of fixed cost</code></p>`
        : ''
    }
    <p class="m-note">More users share each weight read, so total throughput climbs while each user slows only a little, until their caches or the maths take over. A mixture-of-experts batch wakes up more experts as it grows.</p>`
}

async function check(id) {
  id = id.trim().replace(/^https?:\/\/huggingface\.co\//, '').replace(/\/(tree|blob)\/.*$/, '').replace(/\/$/, '')
  if (!/^[\w.-]+\/[\w.-]+$/.test(id)) {
    $('status').textContent = 'Use the form org/model, as in openai/gpt-oss-120b.'
    return
  }
  $('model').value = id
  $('status').textContent = `Reading ${id} from the Hub…`
  try {
    state.model = await readModel(id)
    $('status').textContent = ''
    const url = new URL(location.href)
    url.searchParams.set('model', id)
    history.replaceState(null, '', url)
    render()
  } catch (e) {
    state.model = null
    $('model-card').hidden = $('results').hidden = $('maths').hidden = true
    $('status').textContent = e.message
  }
}

// ---------- finding models on the Hub ----------
const LLM_TASKS = new Set(['text-generation', 'image-text-to-text', 'any-to-any'])
const DAY = 864e5
// vision-language models built for one job (OCR, SVG drawing, safety filtering) rather than chat
const NOT_CHAT = /ocr|svg|guard|embed|rerank/i
/** an original release, not a fine-tune, merge or quantized copy of one */
const original = (m) => !(m.tags ?? []).some((t) => t.startsWith('base_model:'))

/** the language models people are downloading this week: original releases from the last four months with a following */
async function trending() {
  const list = await getJSON(`${HUB}/api/models?filter=safetensors&sort=trendingScore&limit=200&expand[]=tags&expand[]=pipeline_tag&expand[]=likes&expand[]=createdAt`)
  return list
    .filter((m) => original(m) && LLM_TASKS.has(m.pipeline_tag) && !NOT_CHAT.test(m.id) && (m.likes ?? 0) >= 300 && Date.now() - Date.parse(m.createdAt) < 120 * DAY)
    .slice(0, 8)
    .map((m) => m.id)
}

function chips(ids, label) {
  $('examples').innerHTML =
    `<span class="ex-k">${label}</span>` + ids.map((x) => `<button type="button" data-id="${esc(x)}">${esc(x.split('/')[1])}</button>`).join('')
}

// suggestions while typing: weights in safetensors (what this page can read), originals before their copies
let suggestTimer = 0
let suggestFor = ''
function suggest(q) {
  clearTimeout(suggestTimer)
  q = q.trim().replace(/^https?:\/\/huggingface\.co\//, '')
  if (q.length < 2 || q === suggestFor) return
  suggestTimer = setTimeout(async () => {
    suggestFor = q
    try {
      const list = await getJSON(`${HUB}/api/models?search=${encodeURIComponent(q)}&filter=safetensors&sort=downloads&limit=30&expand[]=tags&expand[]=pipeline_tag`, 1)
      const ids = list
        .filter((m) => !m.pipeline_tag || LLM_TASKS.has(m.pipeline_tag))
        .sort((a, b) => original(b) - original(a))
        .slice(0, 10)
        .map((m) => m.id)
      if (suggestFor === q) $('hub-models').innerHTML = ids.map((x) => `<option value="${esc(x)}"></option>`).join('')
    } catch {
      // no suggestions; typing the full id still works
    }
  }, 250)
}

async function main() {
  DATA = await (await fetch('data.json')).json()
  segButtons($('prec'), PRECS, 'prec')
  segButtons($('kv'), KVS, 'kv')
  chips(EXAMPLES, 'Try')
  trending()
    .then((ids) => ids.length >= 3 && chips(ids, 'Trending on the Hub'))
    .catch(() => {})
  $('model').oninput = (e) => {
    const v = e.target.value.trim()
    // picking a suggestion fills in a full id: check it straight away
    if ([...$('hub-models').options].some((o) => o.value === v)) return check(v)
    suggest(v)
  }
  $('examples').onclick = (e) => {
    const b = e.target.closest('button')
    if (b) check(b.dataset.id)
  }
  $('ask').onsubmit = (e) => {
    e.preventDefault()
    check($('model').value)
  }
  $('ctx').oninput = (e) => {
    state.ctx = ctxFromPos(+e.target.value, state.model)
    render()
  }
  $('users').oninput = (e) => {
    state.usersPos = +e.target.value
    render()
  }
  render()
  check(new URLSearchParams(location.search).get('model') || EXAMPLES[0])
}

main()
