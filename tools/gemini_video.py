r"""Video from Google's Gemini Omni Flash (the successor of Veo in the Gemini API), first frame and optional last frame.
   python tools/gemini_video.py --start first.png [--end last.png] --prompt prompt.txt --out take.mp4 [--duration 10] [--resolution 720p] [--aspect 16:9]
Key: the user's Windows environment variable GEMINI_API_KEY (read from HKCU if the session's copy is missing). Never printed.
Synchronous: one POST to /v1beta/interactions, the mp4 comes back in the response (base64) or as a file URI that is then downloaded.
Price (official, 2026-11): about $0.07/s at 720p, $0.104/s at 1080p, $0.023/s at 360p; no free tier. Each call is logged to concepts/log.jsonl.
First + last frame works for 3-10 s only; a first frame alone up to 15 s."""
import argparse, base64, json, mimetypes, os, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-omni-1.2-flash"
RATE = {"360p": 0.023, "720p": 0.07, "1080p": 0.104, "4k": 0.209}

def key():
    k = os.environ.get("GEMINI_API_KEY")
    if not k and sys.platform == "win32":
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h: k = winreg.QueryValueEx(h, "GEMINI_API_KEY")[0]
    if not k: sys.exit("GEMINI_API_KEY is not set")
    return k

def image(p):
    return {"type": "image", "data": base64.b64encode(open(p, "rb").read()).decode(), "mime_type": mimetypes.guess_type(p)[0] or "image/png"}

def find_video(x):                                   # the first {"type": "video", ...} anywhere in the response
    if isinstance(x, dict):
        if x.get("type") == "video" and (x.get("data") or x.get("uri")): return x
        for v in x.values():
            r = find_video(v)
            if r: return r
    elif isinstance(x, list):
        for v in x:
            r = find_video(v)
            if r: return r
    return None

def strip(x):                                        # the response without its big base64 blobs, for the log
    if isinstance(x, dict): return {k: ("<%d bytes b64>" % len(v) if k == "data" and isinstance(v, str) else strip(v)) for k, v in x.items()}
    if isinstance(x, list): return [strip(v) for v in x]
    return x

def main():
    a = argparse.ArgumentParser(); a.add_argument("--start", required=True); a.add_argument("--end"); a.add_argument("--prompt", required=True)
    a.add_argument("--out", required=True); a.add_argument("--duration", type=int, default=10); a.add_argument("--resolution", default="720p"); a.add_argument("--aspect", default="16:9")
    o = a.parse_args()
    if o.end and not 3 <= o.duration <= 10: sys.exit("first + last frame: 3-10 s only")
    text = open(o.prompt, encoding="utf8").read().strip() if os.path.exists(o.prompt) else o.prompt
    body = {"model": MODEL, "input": [image(o.start)] + ([image(o.end)] if o.end else []) + [{"type": "text", "text": text}],
            "response_format": {"type": "video", "aspect_ratio": o.aspect, "resolution": o.resolution, "duration": f"{o.duration}s"}}
    k = key(); t0 = time.time()
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), method="POST", headers={"Content-Type": "application/json", "x-goog-api-key": k})
    try: resp = json.loads(urllib.request.urlopen(req, timeout=900).read())
    except urllib.error.HTTPError as e: sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:1500]}")
    v = find_video(resp)
    if not v: sys.exit("no video in the response:\n" + json.dumps(strip(resp))[:3000])
    os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True)
    if v.get("data"): open(o.out, "wb").write(base64.b64decode(v["data"]))
    else:
        u = v["uri"] + ("&" if "?" in v["uri"] else "?") + "alt=media"
        open(o.out, "wb").write(urllib.request.urlopen(urllib.request.Request(u, headers={"x-goog-api-key": k}), timeout=600).read())
    secs = round(time.time() - t0, 1); cost = round(RATE.get(o.resolution, 0.07) * o.duration, 3)
    rec = {"name": os.path.splitext(os.path.basename(o.out))[0], "model": MODEL, "start": o.start, "end": o.end, "duration": o.duration, "resolution": o.resolution,
           "cost_estimate": cost, "secs": secs, "file": os.path.relpath(o.out, ROOT), "prompt": text, "usage": strip(resp.get("usage") or resp.get("usage_metadata") or {})}
    open(os.path.join(ROOT, "concepts", "log.jsonl"), "a", encoding="utf8").write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps({k2: rec[k2] for k2 in ("name", "duration", "resolution", "cost_estimate", "secs", "file")}))

if __name__ == "__main__": main()
