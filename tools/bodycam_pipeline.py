"""Batch first-person Bodycam production pipeline for Anomaly Travel Co.

Drives three composable stages from a single shot-list JSON:
  --stage frames : generate missing start/end keyframes via tools/apimart_gen.py
  --stage video  : generate video clips in parallel via APIMart (magi-2, kling-v3, etc.)
                   or Google Gemini (gemini-omni-1.2-flash via tools/gemini_video.py)
  --stage hud    : composite minimal ATC Bodycam HUD onto generated MP4s via ffmpeg
  --stage all    : run frames -> video -> hud

Usage:
  python tools/bodycam_pipeline.py <shots.json> [--stage all|frames|video|hud] [--only id1,id2] [--workers 2]
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def resolve(p):
    return p if os.path.isabs(p) else os.path.join(ROOT, p)


def run_frames(shots):
    jobs = []
    for s in shots:
        for key in ("start_job", "end_job"):
            job = s.get(key)
            if not job:
                continue
            target_field = "start" if key == "start_job" else "end"
            out_path = s.get(target_field) or os.path.join("concepts", job["name"] + ".png")
            s[target_field] = out_path
            if os.path.exists(resolve(out_path)) and not job.get("force"):
                print(f"[frames] skip existing {out_path}", flush=True)
                continue
            jobs.append(job)
    if not jobs:
        print("[frames] nothing to generate.", flush=True)
        return
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(jobs, tf, ensure_ascii=False, indent=2)
        tmp_path = tf.name
    try:
        cmd = [sys.executable, resolve("tools/apimart_gen.py"), tmp_path]
        print(f"[frames] generating {len(jobs)} keyframe(s) via apimart_gen.py...", flush=True)
        p = subprocess.run(cmd, cwd=ROOT)
        if p.returncode != 0:
            sys.exit(f"[frames] apimart_gen.py exited with code {p.returncode}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def run_one_video(s):
    sid = s["id"]
    model = s.get("model", "magi-2")
    dur = str(s.get("duration", 5))
    start = s.get("start") or (os.path.join("concepts", s["start_job"]["name"] + ".png") if s.get("start_job") else None)
    end = s.get("end") or (os.path.join("concepts", s["end_job"]["name"] + ".png") if s.get("end_job") else None)
    out = s["out"]
    prompt = s["prompt"]

    if not start or not os.path.exists(resolve(start)):
        return sid, 1, "", f"missing start frame: {start}"
    if end and not os.path.exists(resolve(end)):
        return sid, 1, "", f"missing end frame: {end}"

    os.makedirs(os.path.dirname(resolve(out)), exist_ok=True)

    if model.startswith("gemini-omni"):
        res = s.get("resolution", "1080p")
        cmd = [
            sys.executable, resolve("tools/gemini_video.py"),
            "--start", start,
            "--prompt", prompt,
            "--out", out,
            "--duration", dur,
            "--resolution", res,
            "--aspect", s.get("aspect", "16:9"),
        ]
        if end:
            cmd.extend(["--end", end])
    else:
        overrides = dict(s.get("overrides", {}))
        if model == "magi-2":
            overrides.setdefault("size", None)
            overrides.setdefault("aspect_ratio", s.get("aspect", "16:9"))
            overrides.setdefault("resolution", "1080p")
        cmd = [
            sys.executable, resolve("tools/apimart_video.py"),
            start, out, model, dur, prompt,
            end or "",
            json.dumps(overrides),
        ]

    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    return sid, p.returncode, p.stdout.strip(), p.stderr.strip()


def run_videos(shots, workers):
    print(f"[video] submitting {len(shots)} clip(s) with max_workers={workers}...", flush=True)
    failed = 0
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for sid, rc, out, err in ex.map(run_one_video, shots):
            print(f"=== {sid} (rc={rc}) ===", flush=True)
            if out:
                print(out, flush=True)
            if err:
                print("STDERR:", err, flush=True)
            if rc != 0:
                failed += 1
    if failed:
        sys.exit(f"[video] {failed} clip(s) failed.")


def parse_hms(clock_str):
    h, m, sec = [int(x) for x in clock_str.split(":")]
    return h * 3600 + m * 60 + sec


def run_hud(shots):
    for s in shots:
        hud = s.get("hud")
        if not hud:
            continue
        src = resolve(s["out"])
        if not os.path.exists(src):
            print(f"[hud] skip {s['id']}: video not found at {src}", flush=True)
            continue
        base, ext = os.path.splitext(src)
        dst = resolve(hud.get("out") or f"{base}_hud{ext}")
        who = hud.get("who", "GUIDE").replace(":", "\\:")
        cam = hud.get("cam", "HCAM-01 // ATC FIELD").replace(":", "\\:")
        start_secs = parse_hms(hud.get("clock", "17:14:00"))
        font_opt = ""
        for cand in ("C:/Windows/Fonts/consolab.ttf", "C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"):
            if os.path.exists(cand):
                font_opt = "fontfile='" + cand.replace(":", "\\:") + "':"
                break
        # Minimal ATC Bodycam HUD: top-left identity + feed, top-right red REC indicator + running HH:MM:SS clock
        vf = (
            f"drawtext={font_opt}text='{who}':x=40:y=32:fontsize=26:fontcolor=white@0.85:shadowcolor=black@0.8:shadowx=2:shadowy=2,"
            f"drawtext={font_opt}text='{cam}':x=40:y=62:fontsize=16:fontcolor=white@0.68:shadowcolor=black@0.8:shadowx=1:shadowy=1,"
            f"drawbox=x=w-176:y=38:w=12:h=12:color=0xD6453A@0.95:t=fill,"
            f"drawtext={font_opt}text='REC':x=w-156:y=32:fontsize=24:fontcolor=0xD6453A@0.92:shadowcolor=black@0.8:shadowx=2:shadowy=2,"
            f"drawtext={font_opt}text='%{{pts\\:hms\\:{start_secs}}}':x=w-176:y=62:fontsize=18:fontcolor=white@0.80:shadowcolor=black@0.8:shadowx=1:shadowy=1"
        )
        cmd = [
            "ffmpeg", "-y", "-i", src,
            "-vf", vf,
            "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "copy",
            dst,
        ]
        print(f"[hud] compositing {os.path.relpath(dst, ROOT)}...", flush=True)
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if p.returncode != 0:
            print(f"[hud] FAILED for {s['id']}:\n{p.stderr[-800:]}", flush=True)
        else:
            print(f"[hud] OK -> {os.path.relpath(dst, ROOT)}", flush=True)


def main():
    ap = argparse.ArgumentParser(description="ATC first-person Bodycam batch pipeline")
    ap.add_argument("manifest", help="Path to shot-list JSON")
    ap.add_argument("--stage", choices=("all", "frames", "video", "hud"), default="all")
    ap.add_argument("--only", help="Comma-separated shot IDs to run")
    ap.add_argument("--workers", type=int, default=2, help="Parallel video jobs")
    args = ap.parse_args()

    shots = json.load(open(resolve(args.manifest), encoding="utf-8"))
    if args.only:
        allow = {x.strip() for x in args.only.split(",") if x.strip()}
        shots = [s for s in shots if s["id"] in allow]
    if not shots:
        sys.exit("No matching shots in manifest.")

    if args.stage in ("all", "frames"):
        run_frames(shots)
    if args.stage in ("all", "video"):
        run_videos(shots, args.workers)
    if args.stage in ("all", "hud"):
        run_hud(shots)


if __name__ == "__main__":
    main()
