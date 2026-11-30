r"""Renders the whole of FILE 001 by the engine route and joins the parts with hard cuts.
   python engine_spike/render_episode.py                -> episodes/file_001_deathrow/FILE001_DEATH_ROW_engine_v<next>.mp4 (older engine versions removed)
   python engine_spike/render_episode.py act4 act5      -> only those parts, joined: FILE001_DEATH_ROW_enginepart_v<next>.mp4
   --keep   leave the rendered parts in renders/ ; --reuse   keep a part in renders/ when nothing it is made from has changed
   --allow-fail   render a part even when its staging checks fail (by default the run stops at that part)
Each part is rendered by engine_spike/render_act.py (people from the engine where a part has people, voices where lines have takes).
The films of the sprite route (FILE001_DEATH_ROW_full_v*) are never touched."""
import subprocess, sys, os, re, glob, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); R = os.path.join(ROOT, "renderer"); EP = os.path.join(ROOT, "episodes", "file_001_deathrow")
PARTS = ["ad", "booking", "act1", "act2", "act3", "act4", "act5", "replay", "summary", "review"]
BRANDED = ("ad", "booking", "summary", "review")      # 2026-11-29: the ATC segments, made once by renderer/src/ep01_segments.ts into episodes/file_001_deathrow/segments/
want = [a for a in sys.argv[1:] if not a.startswith("--")]; parts = [p for p in PARTS if not want or p in want]; segs = []; t0 = time.time(); built = set()
for p in parts:
    if p in BRANDED:
        b = os.path.join(EP, "segments", f"seg_{p}.mp4")
        if not os.path.exists(b): sys.exit(f"missing branded segment {b}")
        segs.append(b); continue
    seg = os.path.join(ROOT, "renders", f"seg_{p}.mp4"); cards = p in ("card", "replay", "report")
    # 2026-11-30: --reuse keeps a part only when nothing it is made from has changed (render_act.py --if-changed), instead of any file that is there
    r = subprocess.run([sys.executable, os.path.join(HERE, "render_act.py"), p, "--seg", seg] + (["--nobuild"] if cards and "cards" in built else []) + (["--if-changed"] if "--reuse" in sys.argv else [])
                       + [a for a in sys.argv[1:] if a in ("--novo", "--allow-fail")], cwd=ROOT, capture_output=True, text=True)
    if cards: built.add("cards")
    print(r.stdout.strip(), flush=True)
    if r.returncode or not os.path.exists(seg): sys.exit(f"FAILED at {p}:\n{r.stdout[-1500:]}\n{r.stderr[-2500:]}")
    segs.append(seg)
ff = subprocess.run(["node", "-e", "console.log(require('ffmpeg-static'))"], cwd=R, capture_output=True, text=True).stdout.strip()
series = "FILE001_DEATH_ROW_engine_v" if not want else "FILE001_DEATH_ROW_enginepart_v"
old = sorted(glob.glob(os.path.join(EP, series + "*.mp4")), key=lambda p: int(re.search(r"_v(\d+)", p).group(1)))
n = (int(re.search(r"_v(\d+)", old[-1]).group(1)) + 1) if old else 1; out = os.path.join(EP, f"{series}{n}.mp4")
inputs = sum((["-i", s] for s in segs), [])       # every piece brought to one format first: the branded segments come from another renderer
filt = "".join(f"[{i}:v]fps=30,scale=1920:1080,setsar=1,format=yuv420p[v{i}];[{i}:a]aresample=48000,aformat=channel_layouts=stereo[a{i}];" for i in range(len(segs))) + "".join(f"[v{i}][a{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=1[v][a]"
r = subprocess.run([ff, "-y", *inputs, "-filter_complex", filt, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "23", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out], capture_output=True, text=True)
if r.returncode: sys.exit("FAILED joining:\n" + r.stderr[-2000:])
for s in segs:
    pass      # 2026-11-29: parts stay in renders/ so a later fix can re-render one act and join with --reuse
for p in old: os.remove(p); print("removed", os.path.basename(p))
print(f"rendered {out} in {(time.time() - t0) / 60:.1f} min")
