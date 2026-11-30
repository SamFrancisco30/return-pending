r"""Still images from Google's Gemini image model (gemini-3-pro-image), with optional reference images.
   python tools/gemini_image.py --prompt prompt.txt --out frame.png [--ref a.png --ref b.png] [--aspect 16:9] [--size 2K] [--model gemini-3-pro-image]
Key: the user's Windows environment variable GEMINI_API_KEY (HKCU fallback). Never printed. Each call is logged to concepts/log.jsonl.
References go in before the prompt text, in the order given; the prompt can call them "image 1", "image 2"."""
import argparse, base64, json, mimetypes, os, sys, time, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemini_video import key, ROOT

PRICE = {"gemini-3-pro-image": 0.134, "gemini-3.1-flash-image": 0.067}      # rough $ per 1K-2K image, for the log only

def main():
    a = argparse.ArgumentParser(); a.add_argument("--prompt", required=True); a.add_argument("--out", required=True); a.add_argument("--ref", action="append", default=[])
    a.add_argument("--aspect", default="16:9"); a.add_argument("--size", default="2K"); a.add_argument("--model", default="gemini-3-pro-image")
    o = a.parse_args()
    text = open(o.prompt, encoding="utf8").read().strip() if os.path.exists(o.prompt) else o.prompt
    parts = [{"inline_data": {"mime_type": mimetypes.guess_type(r)[0] or "image/png", "data": base64.b64encode(open(r, "rb").read()).decode()}} for r in o.ref] + [{"text": text}]
    body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": o.aspect, "imageSize": o.size}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{o.model}:generateContent"; t0 = time.time()
    try: resp = json.loads(urllib.request.urlopen(urllib.request.Request(url, data=json.dumps(body).encode(), method="POST", headers={"Content-Type": "application/json", "x-goog-api-key": key()}), timeout=600).read())
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:1500]}")
    img = next((p["inlineData"] for c in resp.get("candidates", []) for p in c.get("content", {}).get("parts", []) if "inlineData" in p), None)
    if not img: sys.exit("no image in the response: " + json.dumps(resp)[:2000])
    os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True); open(o.out, "wb").write(base64.b64decode(img["data"]))
    rec = {"name": os.path.splitext(os.path.basename(o.out))[0], "model": o.model, "size": o.size, "aspect": o.aspect, "refs": o.ref, "cost_estimate": PRICE.get(o.model),
           "secs": round(time.time() - t0, 1), "file": os.path.relpath(o.out, ROOT), "prompt": text, "usage": resp.get("usageMetadata", {})}
    open(os.path.join(ROOT, "concepts", "log.jsonl"), "a", encoding="utf8").write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps({k: rec[k] for k in ("name", "model", "secs", "file")}))

if __name__ == "__main__": main()
