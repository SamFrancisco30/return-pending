"""Higgsfield API image-to-video runner: uploads local start (and optional end) frames, submits, polls, downloads.

Usage: python tools/higgsfield_video.py <endpoint> <out.mp4> <start.png> [--end end.png] [--json '{"duration":10,...}'] "<prompt>"
  endpoint e.g. kling-video/v3.0/pro/image-to-video  or  bytedance/seedance-2.5/image-to-video
The end frame goes in as last_image_url (Kling) or end_image_url (Seedance / others).
Key: user env var HIGGSFIELD_API_KEY ("<id>:<secret>"), read from the Windows registry if the process env lacks it. Never printed.
Appends a record to concepts/log.jsonl.
"""
import argparse, json, os, sys, time, urllib.request, urllib.error, uuid

BASE = "https://api.higgsfield.ai"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def key():
    k = os.environ.get("HIGGSFIELD_API_KEY")
    if not k and os.name == "nt":
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as h:
            k = winreg.QueryValueEx(h, "HIGGSFIELD_API_KEY")[0]
    if not k:
        sys.exit("HIGGSFIELD_API_KEY not found")
    return k


def call(method, url, body=None, headers=None, raw=None, tries=4):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    for i in range(tries):
        req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                txt = r.read()
                return json.loads(txt) if txt else {}
        except urllib.error.HTTPError as e:
            if e.code >= 500 and i < tries - 1:
                time.sleep(3 * (i + 1)); continue
            return {"http_error": e.code, "body": e.read().decode(errors="replace")[:800]}
        except (urllib.error.URLError, ConnectionError, TimeoutError) as e:
            if i == tries - 1:
                return {"network_error": repr(e)}
            time.sleep(3 * (i + 1))


def auth():
    return {"Authorization": f"Key {key()}", "Content-Type": "application/json"}


def upload(path):
    ctype = "image/png" if path.lower().endswith(".png") else "image/jpeg"
    r = call("POST", BASE + "/files/generate-upload-url", {"content_type": ctype}, auth())
    if "upload_url" not in r:
        sys.exit(f"upload url failed: {r}")
    put = call("PUT", r["upload_url"], headers=r.get("upload_headers", {"Content-Type": ctype}), raw=open(path, "rb").read())
    if put and ("http_error" in put or "network_error" in put):
        sys.exit(f"upload failed: {put}")
    return r["public_url"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("endpoint"); ap.add_argument("out"); ap.add_argument("start")
    ap.add_argument("--end"); ap.add_argument("--json", default="{}"); ap.add_argument("prompt")
    a = ap.parse_args()
    t0 = time.time()
    body = {"prompt": a.prompt, "image_url": upload(a.start)}
    if a.end:
        body["last_image_url" if a.endpoint.startswith("kling") else "end_image_url"] = upload(a.end)
    body.update(json.loads(a.json))
    sub = call("POST", f"{BASE}/{a.endpoint}", body, auth() | {"Idempotency-Key": uuid.uuid4().hex})
    rid = sub.get("request_id")
    if not rid:
        sys.exit(f"submit failed: {sub}")
    print("request", rid, flush=True)
    st, delay = {}, 3.0
    for _ in range(400):
        time.sleep(delay); delay = min(delay * 1.5, 10)
        st = call("GET", f"{BASE}/requests/{rid}/status", headers=auth())
        if st.get("status") in ("completed", "failed", "nsfw", "canceled") or st.get("http_error") in (401, 404):
            break
    rec = {"name": os.path.basename(a.out), "model": a.endpoint, "provider": "higgsfield", "request_id": rid,
           "params": {k: v for k, v in body.items() if not k.endswith("url")}, "status": st.get("status"),
           "secs": round(time.time() - t0, 1), "first_frame": a.start, "last_frame": a.end}
    if st.get("status") == "completed":
        url = (st.get("video") or {}).get("url")
        with urllib.request.urlopen(url, timeout=300) as r, open(a.out, "wb") as f:
            f.write(r.read())
        rec["file"] = os.path.relpath(a.out, ROOT)
    else:
        rec["raw"] = st
    with open(os.path.join(ROOT, "concepts", "log.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps({k: rec.get(k) for k in ("status", "secs", "file")} | ({"raw": rec.get("raw")} if "raw" in rec else {})))


if __name__ == "__main__":
    main()
