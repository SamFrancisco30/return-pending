r"""Renders one part of FILE 001 with its people shot in the 3D engine and everything else (map, doors, effects, HUD, subtitles, sound,
   voices) done by the existing compositor. The approved previews (FILE001_ACTn_preview_v*) are never touched.
     python engine_spike/render_act.py act3                 -> episodes/file_001_deathrow/FILE001_ACT3_engine_v<next>.mp4 (older engine versions removed)
     python engine_spike/render_act.py act3 --review 2      -> renders/review_act3_engine.jpg, a sheet of frames every 2 s
     python engine_spike/render_act.py act3 --review 0.5 --span 26,31 --crop 2
     python engine_spike/render_act.py act3 --seg renders/seg_act3.mp4     a part for render_episode.py to join; nothing else is written or removed
   --ep <episode folder> renders another episode's part (default file_001_deathrow).
   --if-changed   with --seg: keep the existing part when nothing it is made from has changed (see fingerprint.py)
   --allow-fail   render even when the act's staging checks fail (by default a render stops; --review always goes ahead)
   Parts: card, act1 .. act5, replay, report. A part with no figures in it (the cards, the flight in) goes straight to the compositor.
   Voices: every line that has a take in audio/vo/f001/index.json (tools/vo_f001.py) is put into the mix; a take that runs past its
   window is sped up, by a quarter at most."""
import subprocess, sys, os, re, glob, json, shutil, time
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); R = os.path.join(ROOT, "renderer"); EPN = sys.argv[sys.argv.index("--ep") + 1] if "--ep" in sys.argv else "file_001_deathrow"; EP = os.path.join(ROOT, "episodes", EPN)      # --ep <folder>: another episode (default FILE 001)
SERIES = {"file_001_deathrow": "FILE001"}.get(EPN, EPN.upper())
sys.path.insert(0, HERE); import export_chars, convert_timeline
GODOT = os.environ.get("GODOT", r"C:\Tools\Godot\Godot_v4.7.2-stable_win64_console.exe"); GP = os.path.join(HERE, "godot")
act = sys.argv[1]; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
BUILDER = {"card": "build_cards.mjs", "replay": "build_cards.mjs", "report": "build_cards.mjs"}.get(act, f"build_{act}.mjs")
tl = os.path.join(EP, f"timeline_{act}.json")
def run(cmd, cwd=ROOT, env=None):
    try: r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, env=env, timeout=1500)
    except subprocess.TimeoutExpired: sys.exit(f"TIMED OUT after 25 min: {' '.join(map(str, cmd))}")
    if r.returncode: sys.exit(f"FAILED: {' '.join(map(str, cmd))}\n{r.stdout[-2500:]}\n{r.stderr[-2500:]}")
    return r.stdout
# ---- one render at a time (2026-11-29): the compositor's frames (renders/frames) are shared by every part of every episode, so two
# renders running together mix each other's pictures (Skunk parts came out with DEATH ROW people in them). A second render waits here.
import atexit
LOCK = os.path.join(ROOT, "renders", ".render.lock"); os.makedirs(os.path.dirname(LOCK), exist_ok=True)
def _alive(pid):
    r = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/NH"], capture_output=True, text=True); return str(pid) in r.stdout
while True:
    try: fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.write(fd, f"{os.getpid()} {EPN} {act}".encode()); os.close(fd); break
    except FileExistsError:
        try: held = open(LOCK).read().split()
        except OSError: held = []
        if held and held[0].isdigit() and not _alive(int(held[0])): os.remove(LOCK); continue          # left behind by a render that died
        print(f"  waiting: another render holds the lock ({' '.join(held[1:])})", flush=True); time.sleep(20)
atexit.register(lambda: os.path.exists(LOCK) and open(LOCK).read().split()[:1] == [str(os.getpid())] and os.remove(LOCK))
def clear_frames():
    for f in glob.glob(os.path.join(ROOT, "renders", "frames", "*.png")): os.remove(f)
T0 = time.time(); stamp = lambda what: print(f"  {what}: {time.time() - T0:.0f} s", flush=True)
ff = run(["node", "-e", "console.log(require('ffmpeg-static'))"], R).strip()
if "--nobuild" not in sys.argv:
    b = subprocess.run(["node", f"episodes/{EPN}/{BUILDER}"], cwd=ROOT, capture_output=True, text=True)
    fails = [l.strip() for l in b.stdout.splitlines() if "FAIL" in l]
    print(act, "::", " | ".join(fails) or (b.stdout.strip().splitlines() or ["(built)"])[-1], flush=True)
    # 2026-11-30: a render that will be watched stops on a failed staging check (or a builder that crashed), so a film is never
    # labelled as the new version while showing a timeline that breaks the story. --review sheets still go ahead (they are for
    # looking at the problem); --allow-fail renders anyway, on purpose.
    if (fails or b.returncode) and "--review" not in sys.argv and "--allow-fail" not in sys.argv:
        sys.exit(f"STOPPED: {act} did not pass its staging checks (builder exit {b.returncode}). Fix the builder, look with --review, "
                 f"or render anyway with --allow-fail.\n{b.stdout[-1500:]}\n{b.stderr[-1500:]}")
t = json.load(open(tl, encoding="utf8")); FZ = sorted(t.get("freezes", []), key=lambda f: f["at"]); dur = t["duration"] + sum(f["dur"] for f in FZ)
def src_frame(i):                                                   # output frame -> the source frame it shows (a held-picture card stops the source clock), or None outside a map shot
    x = i / 30
    for f in FZ:
        if x < f["at"]: break
        if x < f["at"] + f["dur"]: x = f["at"]; break
        x -= f["dur"]
    sh = next((s for s in t["shots"] if s["from"] <= x < s["to"]), t["shots"][-1]); x = sh["at"] + (x - sh["from"]) if sh.get("at") is not None else x
    return int(round(x * 30)) if sh["type"] == "map" else None
ins = os.path.join(EP, f"inserts_{act}.json")                       # helmet-camera cuts for the engine route only: [{from, to, unit, clip, clipOffset}]
if os.path.exists(ins):
    cuts = []; at = 0.0
    for c in sorted(json.load(open(ins, encoding="utf8")), key=lambda c: c["from"]):
        cuts += ([{"from": at, "to": c["from"], "type": "map"}] if c["from"] > at + 0.01 else []) + [{**c, "type": "bodycam"}]; at = c["to"]
        t.setdefault("static", []).append([c["from"] - 0.04 if "jolt" not in c else c["from"], c.get("jolt", 0.12)]); t.setdefault("sfx", []).append({"type": "insert_bed", "from": c["from"], "to": c["to"], "kind": "bodycam"})
    assert [s["type"] for s in t["shots"]] == ["map"], "inserts are only handled for an act that is one map shot"
    t["shots"] = cuts + [{"from": at, "to": t["duration"], "type": "map"}]
# ---- voices: each line that has a take; a take too long for the gap before the next line is sped up a little
vidx = os.path.join(ROOT, "audio", "vo", "f001" if EPN == "file_001_deathrow" else EPN, "index.json"); VO = json.load(open(vidx, encoding="utf8")) if os.path.exists(vidx) and "--novo" not in sys.argv else {}
subs = sorted(t.get("subtitles", []), key=lambda s: s["from"]); voiced = 0; SLIP = 0.7; end = -9.0
cam = lambda x: any(sh["type"] == "bodycam" and sh["from"] - 0.05 <= x < sh["to"] for sh in t["shots"])       # a line inside a helmet shot keeps its place: those shots are locked
orig = [s["from"] for s in subs]
for i, s in enumerate(subs):                                        # a played line is rarely as short as its gap: it keeps its speed and the next line waits (up to SLIP); only then is it sped up
    rec = VO.get(f'{s["who"]}|{s["text"]}')
    if not rec: continue
    start = orig[i] if cam(orig[i]) else max(orig[i], end + 0.08); nxt = orig[i + 1] + (0 if cam(orig[i + 1]) else SLIP) if i + 1 < len(subs) else 1e9
    if rec["dur"] > nxt - 0.08 - start and not cam(orig[i]): start = max(end + 0.08, start - 1.5, min(start, nxt - 0.08 - rec["dur"]))       # no room after it but free air before it: it starts earlier (up to 1.5 s) rather than being sped up
    room = max(0.3, nxt - 0.08 - start); k = 1.0 if rec["dur"] <= room else min(1.25, rec["dur"] / room); path = rec["file"]
    if k > 1.02:
        src = os.path.join(R, path); fit = src[:-4] + f"_x{int(k * 100)}.wav"
        if not os.path.exists(fit): run([ff, "-y", "-loglevel", "error", "-i", src, "-filter:a", f"atempo={k:.3f}", "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", fit])
        path = os.path.relpath(fit, R).replace("\\", "/")
    else: k = 1.0
    end = start + rec["dur"] / k; s["to"] = max(s["to"] + start - s["from"], end + 0.2); s["from"] = start; s["vo"] = path; s["_k"] = k; voiced += 1
print("  voices:", sum(1 for s in subs if s.get("_k", 1) > 1), "sped up (max x%.2f)," % max([s.get("_k", 1) for s in subs] or [1]), sum(1 for s, o in zip(subs, orig) if s["from"] > o + 0.05), "start late (max %.1f s)," % max([s["from"] - o for s, o in zip(subs, orig)] or [0]), sum(1 for s, o in zip(subs, orig) if s["from"] < o - 0.05), "start early", flush=True)
# a line too long for the subtitle box is shown a sentence or two at a time, each page for its share of the line's time (the voice is one piece, on the first page)
import re as _re
paged = []
for s in subs:
    parts = _re.split(r"(?<=[.!?])\s+", s["text"]); groups = []
    for q in parts:
        if groups and len(groups[-1]) + 1 + len(q) <= 60: groups[-1] += " " + q
        else: groups.append(q)
    if len(s["text"]) <= 60 or len(groups) < 2: paged.append(s); continue
    t0, t1, n = s["from"], s["to"], sum(len(g) for g in groups); at = t0
    for j, g in enumerate(groups):
        d = (t1 - t0) * len(g) / n; pg = {**s, "text": g, "from": at, "to": at + d - (0.03 if j + 1 < len(groups) else 0)}
        if j: pg.pop("vo", None); pg.pop("card", None)
        paged.append(pg); at += d
subs = paged; t["subtitles"] = subs
for i, s in enumerate(subs[:-1]): s["to"] = min(s["to"], subs[i + 1]["from"] - 0.03)
tl = os.path.join(EP, f"timeline_{act}_engine.json"); rel = f"../episodes/{EPN}/timeline_{act}_engine.json"; json.dump(t, open(tl, "w"))      # what is actually rendered: the built timeline plus cuts and voices
# 2026-11-30: a part for an episode (--seg) carries a stamp of what it was made from. With --if-changed an existing part whose inputs
# have not changed is kept; any change to the timeline, a file it names, the renderer or engine code, or RP_REAL / RP_FX renders it again.
seg = arg("--seg")
if seg and "--review" not in sys.argv:
    import fingerprint
    digest, fp_files = fingerprint.fingerprint(t, ROOT, {"ep": EPN, "act": act, "RP_REAL": os.environ.get("RP_REAL"), "RP_FX": os.environ.get("RP_FX"), "novo": "--novo" in sys.argv})
    if "--if-changed" in sys.argv and fingerprint.unchanged(seg, digest):
        print(f"reused {seg} (inputs unchanged)", flush=True); sys.exit(0)
    fingerprint.clear_stamp(seg)
pairs = {(os.path.basename(c.get("dir", v["dir"])), c["action"]) for v in t.get("sprites", {}).values() for c in v["clips"]}
env = dict(os.environ)
if pairs:
    export_chars.export(pairs); run([GODOT, "--headless", "--path", GP, "--import"])       # always: shooting with a file the engine has not imported hangs
    conv = os.path.join(HERE, "_tmp", f"{EPN}_{act}.json"); layer = os.path.join(HERE, "_tmp", f"{EPN}_{act}_layer"); os.makedirs(os.path.dirname(conv), exist_ok=True); shutil.rmtree(layer, ignore_errors=True)
    convert_timeline.convert(tl, conv); env["RP_ENGINE_LAYER"] = layer
stamp(f"ready ({len(pairs)} character actions, {voiced} of {len(subs)} lines voiced)")
def shoot(only):
    if not pairs or not only: return
    out = run([GODOT, "--path", GP, "res://layer.tscn", "--", "timeline=" + conv, "out=" + layer.replace("\\", "/")] + (["fx=" + os.environ["RP_FX"]] if os.environ.get("RP_FX") else []) + (["real=1"] if os.environ.get("RP_REAL") else []) + ["only=" + ",".join(map(str, only))])
    if "SHOT" not in out: sys.exit("engine did not finish:\n" + out[-2500:])
    bad = [l for l in out.splitlines() if "ERROR" in l]
    if bad: print("\n".join(bad[:10]))
    stamp("people shot in the engine")
def tidy():
    clear_frames()
    if pairs: shutil.rmtree(layer, ignore_errors=True)
if "--review" in sys.argv:
    step = float(arg("--review")); a, b = map(float, arg("--span", f"0,{dur}").split(",")); z = float(arg("--crop", "1")); cols = int(arg("--cols", "4"))
    fr = []; x = a
    while x < b - 1e-6: fr.append(int(round(x * 30))); x += step
    shoot(sorted({q for q in map(src_frame, fr) if q is not None})); clear_frames(); run(["node", "src/animate.ts", "S3", rel, "x", "--frames", ",".join(map(str, fr)), "--prefix", "rv"], R, env)
    w, h = (640, 360) if z == 1 else (760, 428); rows = (len(fr) + cols - 1) // cols; W = Image.new("RGB", (cols * w, rows * h))
    for i, f in enumerate(fr):
        im = Image.open(os.path.join(ROOT, "renders", "frames", f"rv_{f:04d}.png")).convert("RGB")
        if z != 1: cw, ch = 1920 / z, 1080 / z; im = im.crop((int(960 - cw / 2), int(540 - ch / 2), int(960 + cw / 2), int(540 + ch / 2)))
        W.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
    out = arg("--out", os.path.join(ROOT, "renders", f"review_{act}_engine.jpg")); W.save(out, quality=86); tidy()
    print("review sheet:", out, "frames at", [round(f / 30, 2) for f in fr]); sys.exit()
series = f"{SERIES}_{act.upper()}_engine_v"; old = [] if seg else sorted(glob.glob(os.path.join(EP, series + "*.mp4")), key=lambda p: int(re.search(r"_v(\d+)", p).group(1)))
n = (int(re.search(r"_v(\d+)", old[-1]).group(1)) + 1) if old else 1; out = seg or os.path.join(EP, f"{series}{n}.mp4")
silent = os.path.join(ROOT, "renders", f"{EPN}_{act}_engine_silent.mp4"); wav = os.path.join(ROOT, "renders", f"mix_{EPN}_{act}.wav")
shoot(sorted({q for q in map(src_frame, range(int(round(dur * 30)))) if q is not None}))       # only the frames the overhead feed is on screen
run(["node", "src/animate.ts", "S3", rel, silent], R, env); stamp("composited")
run([sys.executable, "tools/sound_design.py", os.path.relpath(tl, ROOT).replace("\\", "/"), wav])
run([ff, "-y", "-i", silent, "-i", wav, "-c:v", "libx264", "-crf", "18" if seg else "26", "-r", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest", out])
os.remove(silent); tidy()
if seg: fingerprint.write_stamp(seg, digest, fp_files)
for p in old: os.remove(p); print("removed", os.path.basename(p))
stamp("done"); print("rendered", out)
