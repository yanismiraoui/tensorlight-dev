---
title: Will it fit? · TensorLight
emoji: 🧮
colorFrom: indigo
colorTo: pink
sdk: static
pinned: false
license: mit
short_description: Paste any model id; see which GPUs can run it, how fast
tags:
  - gpu
  - inference
  - kv-cache
  - hardware
---

# Will it fit?

Paste any model id from the Hub. The Space reads that model's `config.json` and safetensors index straight from Hugging Face, works out its weights, how many parameters each token uses and how big its KV cache grows, then ranks 13 chips, from an H100 to a Mac mini, by how many you need and how fast each user's answer streams.

Everything runs in your browser; nothing is uploaded. The estimates are first-order (bytes per token against memory bandwidth, FLOPs against compute, plus a fixed cost per layer), the same model as [TensorLight's /models page](https://tensorlight.dev/models), where the full guide explains every number.

**What it reads from the config:** layer count, attention heads and KV heads, head size, latent attention (`kv_lora_rank`), sliding-window and linear-attention layers (`layer_types`, `full_attention_interval`, `hybrid_override_pattern`), and mixture-of-experts sizes. Active parameters for MoE models are estimated from the expert sizes; new attention designs are flagged as approximate.

Made by [TensorLight](https://tensorlight.dev) — an interactive 3D guide to how AI GPUs work.
