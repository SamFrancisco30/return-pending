"""APIMart image-to-video: upload a local first frame, submit, poll, download.

Usage: python tools/apimart_video.py <image> <out.mp4> <model> <duration> "<prompt>" [end.png] [json overrides]
  end.png (optional) is the last frame: sent as image_urls [first, last] (magi-2, kling-v3) or as image_with_roles
  with size "adaptive" (seedance-2.5). json overrides are merged into the body; a null value removes that key,
  e.g. '{"mode": "pro", "resolution": null, "size": null}' for kling-v3 at 1080p.
Key from env APIMART-KEY / APIMART_API_KEY. Appends a record to concepts/log.jsonl.
"""
import json, os, sys, time, uuid, urllib.request, urllib.error

BASE = "https://api.apimart.ai/v1"
KEY = os.environ.get("APIMART-KEY") or os.environ.get("APIMART_API_KEY")
if not KEY and sys.platform == "win32":
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as _h:
            for _n in ("APIMART-KEY", "APIMART_API_KEY"):
                try:
                    KEY = winreg.QueryValueEx(_h, _n)[0]
                    if KEY:
                        break
                except FileNotFoundError:
                    pass
    except Exception:
        pass
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def call(req, tries=5):
    """The connection is sometimes reset mid-request (mostly on uploads): try again before giving up."""
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            return {"http_error": e.code, "body": e.read().decode(errors="replace")[:800]}
        except (urllib.error.URLError, ConnectionError, TimeoutError, OSError) as e:
            if i == tries - 1:
                return {"network_error": repr(e)}
            time.sleep(4 * (i + 1))


def upload(path):
    b = uuid.uuid4().hex
    data = open(path, "rb").read()
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{os.path.basename(path)}\"\r\n"
            f"Content-Type: image/png\r\n\r\n").encode() + data + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request(BASE + "/uploads/images?retention_days=3", data=body, method="POST", headers={
        "Authorization": f"Bearer {KEY}", "Content-Type": f"multipart/form-data; boundary={b}"})
    return call(req)


def main():
    img, out, model, dur, prompt = sys.argv[1:6]
    end = sys.argv[6] if len(sys.argv) > 6 and sys.argv[6] else None
    over = json.loads(sys.argv[7]) if len(sys.argv) > 7 else {}
    t0 = time.time()
    up = upload(img)
    if "url" not in up:
        sys.exit(f"upload failed: {up}")
    body = {"model": model, "prompt": prompt, "image_urls": [up["url"]], "duration": int(dur),
            "resolution": "720p", "size": "16:9", "generate_audio": False}
    if model.startswith("seedance-2.5") or model.startswith("seedance-2-5"):
        # seedance-2.5 treats image_urls as references, not frames: the first frame must go in image_with_roles
        body.pop("image_urls")
        body["image_with_roles"] = [{"url": up["url"], "role": "first_frame"}]
        body["size"] = "adaptive"
    if end:
        up2 = upload(end)
        if "url" not in up2:
            sys.exit(f"upload failed: {up2}")
        if model.startswith("seedance-2.5") or model.startswith("seedance-2-5"):
            body["image_with_roles"].append({"url": up2["url"], "role": "last_frame"})
        else:
            body["image_urls"] = [up["url"], up2["url"]]
    for k, v in over.items():
        if v is None:
            body.pop(k, None)
        else:
            body[k] = v
    req = urllib.request.Request(BASE + "/videos/generations", data=json.dumps(body).encode(), method="POST",
                                 headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
    sub = call(req)
    try:
        tid = sub["data"][0]["task_id"]
    except Exception:
        sys.exit(f"submit failed: {sub}")
    print("task", tid, flush=True)
    d = {}
    for _ in range(240):
        time.sleep(5)
        r = call(urllib.request.Request(f"{BASE}/tasks/{tid}?language=en", headers={"Authorization": f"Bearer {KEY}"}))
        d = r.get("data", r)
        if d.get("status") in ("completed", "success", "failed", "cancelled"):
            break
    rec = {"name": os.path.basename(out), "model": model, "duration": dur, "status": d.get("status"),
           "cost": d.get("cost"), "secs": round(time.time() - t0, 1), "prompt": prompt, "first_frame": img,
           "last_frame": end, "params": {k: v for k, v in body.items() if k not in ("prompt", "image_urls", "image_with_roles")}}
    if d.get("status") in ("completed", "success"):
        url = d["result"]["videos"][0]["url"]
        url = url[0] if isinstance(url, list) else url
        with urllib.request.urlopen(url, timeout=300) as r, open(out, "wb") as f:
            f.write(r.read())
        rec["file"] = os.path.relpath(out, ROOT)
    else:
        rec["raw"] = d
    with open(os.path.join(ROOT, "concepts", "log.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps({k: rec.get(k) for k in ("status", "cost", "secs", "file")} | ({"raw": rec.get("raw")} if "raw" in rec else {})))


if __name__ == "__main__":
    main()
