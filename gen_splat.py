#!/usr/bin/env python3
"""Generate a 3D Gaussian splat of a GPU via the VAST-AI/TripoSplat HF Space.

Sources a freely-licensed GPU photo from Wikimedia Commons, sends it to the
space, and writes the resulting .splat into public/splats/gpu.splat so drei's
<Splat> can render it. Best-effort: if anything fails we just log and exit 1
(the site falls back to the procedural model)."""
import json
import os
import shutil
import sys
import urllib.parse
import urllib.request

OUT_DIR = os.path.join(os.path.dirname(__file__), "public", "splats")
os.makedirs(OUT_DIR, exist_ok=True)

UA = {"User-Agent": "gpu-showcase/1.0 (splat-gen)"}


def commons_image(query):
    """Return a direct image URL for a Commons bitmap matching query."""
    api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrsearch": f"filetype:bitmap {query}",
        "gsrnamespace": "6",
        "gsrlimit": "8",
        "prop": "imageinfo",
        "iiprop": "url|mime|size",
        "iiurlwidth": "1024",
        "format": "json",
    })
    req = urllib.request.Request(api, headers=UA)
    data = json.load(urllib.request.urlopen(req, timeout=30))
    pages = data.get("query", {}).get("pages", {})
    best = None
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]
        mime = ii.get("mime", "")
        if mime in ("image/jpeg", "image/png") and ii.get("thumburl"):
            w = ii.get("width", 0)
            score = w if w else 0
            if best is None or score > best[0]:
                best = (score, ii["thumburl"])
    return best[1] if best else None


def main():
    candidates = [
        "Nvidia GeForce RTX graphics card",
        "graphics card white background",
        "Nvidia graphics card",
        "graphics card GPU",
        "video card PCB",
    ]
    img_url = None
    for q in candidates:
        try:
            img_url = commons_image(q)
            if img_url:
                print(f"[splat] using image: {img_url}", flush=True)
                break
        except Exception as e:  # noqa
            print(f"[splat] commons query failed for '{q}': {e}", flush=True)
    if not img_url:
        print("[splat] no source image found", flush=True)
        return 1

    in_path = "/tmp/gpu_input.jpg"
    req = urllib.request.Request(img_url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r, open(in_path, "wb") as f:
        shutil.copyfileobj(r, f)
    print(f"[splat] downloaded {os.path.getsize(in_path)} bytes", flush=True)

    from gradio_client import Client, handle_file

    print("[splat] connecting to VAST-AI/TripoSplat ...", flush=True)
    client = Client("VAST-AI/TripoSplat")
    print("[splat] generating (this can take a couple minutes) ...", flush=True)
    result = client.predict(
        image=handle_file(in_path),
        seed=42,
        steps=30,
        guidance_scale=3.0,
        num_gaussians="262144",
        output_format="splat",
        api_name="/generate",
    )
    print("[splat] raw result:", result, flush=True)

    # result is a tuple: (preprocessed_img, viewer_html, download_filepath, md)
    dl = None
    if isinstance(result, (list, tuple)):
        for item in result:
            if isinstance(item, str) and item.endswith((".splat", ".ply")):
                dl = item
                break
            if isinstance(item, dict) and isinstance(item.get("value"), str) and item["value"].endswith((".splat", ".ply")):
                dl = item["value"]
                break
    if not dl or not os.path.exists(dl):
        print(f"[splat] could not locate output file in result", flush=True)
        return 1

    ext = ".splat" if dl.endswith(".splat") else ".ply"
    out = os.path.join(OUT_DIR, "gpu" + ext)
    shutil.copyfile(dl, out)
    # also save the preprocessed preview image if present
    for item in (result if isinstance(result, (list, tuple)) else []):
        if isinstance(item, str) and item.endswith((".png", ".jpg", ".webp")):
            try:
                shutil.copyfile(item, os.path.join(OUT_DIR, "preview" + os.path.splitext(item)[1]))
            except Exception:
                pass
            break
    print(f"[splat] WROTE {out} ({os.path.getsize(out)} bytes)", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
