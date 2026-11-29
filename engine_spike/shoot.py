"""Engine spike: shoots a timeline in Godot and encodes the two views.
   python engine_spike/shoot.py <timeline.json> <name> [w h] [--still <seconds>]
   Writes engine_spike/out/<name>_top.mp4 and <name>_bodycam.mp4 (or two stills), and prints how long each stage took."""
import subprocess, sys, os, time, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
GODOT = os.environ.get("GODOT", r"C:\Tools\Godot\Godot_v4.7.2-stable_win64_console.exe")
a = sys.argv[1:]; still = None
if "--still" in a: i = a.index("--still"); still = a[i + 1]; del a[i:i + 2]
tl, name = os.path.abspath(a[0]), a[1]; w, h = (a[2], a[3]) if len(a) > 3 else ("1280", "720")
frames = os.path.join(ROOT, "_tmp", name); out = os.path.join(ROOT, "out"); os.makedirs(out, exist_ok=True)
shutil.rmtree(frames, ignore_errors=True); t0 = time.time()
if not os.path.isdir(os.path.join(ROOT, "godot", ".godot")) or "--import" in sys.argv:
    subprocess.run([GODOT, "--headless", "--path", os.path.join(ROOT, "godot"), "--import"], capture_output=True, text=True)
r = subprocess.run([GODOT, "--path", os.path.join(ROOT, "godot"), "--", "timeline=" + tl, "out=" + frames.replace("\\", "/"), "w=" + w, "h=" + h] + (["still=" + still] if still else []), capture_output=True, text=True)
t1 = time.time()
if "SHOT" not in r.stdout: print(r.stdout[-3000:], r.stderr[-3000:]); sys.exit(1)
errs = [l for l in (r.stdout + r.stderr).splitlines() if "ERROR" in l or "SCRIPT" in l]
if errs: print("\n".join(errs[:20]))
if still:
    for f in os.listdir(frames): shutil.copy(os.path.join(frames, f), os.path.join(out, f"{name}_{f.split('_')[0]}_still.jpg"))
else:
    for view, tag in (("top", "top"), ("body", "bodycam")):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(frames, view + "_%04d.jpg"), "-c:v", "libx264", "-crf", "23", "-pix_fmt", "yuv420p", os.path.join(out, f"{name}_{tag}.mp4")], check=True)
    shutil.rmtree(frames, ignore_errors=True)
print(f"engine {t1 - t0:.1f} s, encode {time.time() - t1:.1f} s, total {time.time() - t0:.1f} s")
