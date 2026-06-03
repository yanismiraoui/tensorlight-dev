---
name: VAST-AI-TripoSplat
description: Use the VAST-AI/TripoSplat Gradio Space via API. Provides Python, JavaScript, and cURL usage examples.
---

# VAST-AI/TripoSplat

This skill describes how to use the VAST-AI/TripoSplat Gradio Space programmatically.

## API Endpoints

### `/generate`

**Parameters:**

- `image` [Image]: `filepath` (required)
- `seed` [Number]: `int`, default: `42`
- `steps` [Slider]: `float`, default: `20`
- `guidance_scale` [Slider]: `float`, default: `3.0`
- `num_gaussians` [Dropdown]: `Literal['32768', '65536', '131072', '262144']`, default: `262144`
- `output_format` [Dropdown]: `Literal['ply', 'splat']`, default: `ply`

**Returns:**

- `Preprocessed input` [Image]: `filepath`
- `Spark.js viewer` [Html]: `str`
- `Download` [Downloadbutton]: `filepath`
- `value_16` [Markdown]: `str`

**Python:**

```python
from gradio_client import Client, handle_file

client = Client("VAST-AI/TripoSplat")
result = client.predict(
	image=handle_file('https://raw.githubusercontent.com/gradio-app/gradio/main/test/test_files/bus.png'),
	seed=42,
	steps=20,
	guidance_scale=3.0,
	num_gaussians="262144",
	output_format="ply",
	api_name="/generate",
)
print(result)
```

**JavaScript:**

```javascript
import { Client } from "@gradio/client";

const response_0 = await fetch("https://raw.githubusercontent.com/gradio-app/gradio/main/test/test_files/bus.png");
const exampleImage = await response_0.blob();

const client = await Client.connect("VAST-AI/TripoSplat");
const result = await client.predict("/generate", {
		image: exampleImage,
		seed: 42,
		steps: 20,
		guidance_scale: 3.0,
		num_gaussians: "262144",
		output_format: "ply",
});

console.log(result.data);
```

**cURL:**

```bash
FILE_PATH=$(curl -s -X POST https://vast-ai-triposplat.hf.space/upload -F 'files=@/path/to/your/file' | tr -d '[]" ')

curl -X POST https://vast-ai-triposplat.hf.space/call/v2/generate -s -H "Content-Type: application/json" \
  -d '{"image": {"path": "'$FILE_PATH'", "meta": {"_type": "gradio.FileData"}}, "seed": 42, "steps": 20, "guidance_scale": 3.0, "num_gaussians": "262144", "output_format": "ply"}' \
  | awk -F'"' '{ print $4}' \
  | read EVENT_ID; curl -N https://vast-ai-triposplat.hf.space/call/generate/$EVENT_ID
```

