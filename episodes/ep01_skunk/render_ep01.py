r"""Episode 1 (Skunk Ape hunt): renders every overhead part and joins the whole film.
   python episodes/ep01_skunk/render_ep01.py                 render every part whose inputs changed since it was made (or that has none yet), then assemble
   python episodes/ep01_skunk/render_ep01.py act2 act5       always re-render these parts, the rest only if their inputs changed, then assemble
   --allow-fail                                              render a part even when its staging checks fail (by default the run stops)
   python episodes/ep01_skunk/render_ep01.py --assemble      only assemble from the segments already made
   --range 2:43-3:25 [--out file.mp4]                        parts are checked and rendered as usual, but only that stretch of the film (film time,
                                                             seconds or m:ss) is joined: renders/EP01_range_<from>-<to>.mp4 (crf 18). For trying a
                                                             change: the numbered films are left alone and the whole film is not encoded again.
Overhead parts go through engine_spike/render_act.py --ep ep01_skunk (VISUAL parts with RP_REAL=1: the colour feed). The branded pieces and the
device inserts come from episodes/ep01_skunk/segments/ (renderer/src/ep01_segments.ts), the helmet shots from episodes/ep01_skunk/hcam/.
Helmet shots and device inserts are laid over their part's picture at fixed moments; the part's own sound runs on underneath them.
Output: episodes/ep01_skunk/EP01_SKUNK_APE_v<n>.mp4 (crf 23; older versions removed)."""
import json, os, re, subprocess, sys, glob
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SEG = os.path.join(HERE, "segments"); HC = os.path.join(HERE, "hcam")
FF = subprocess.run(["node", "-e", "console.log(require('ffmpeg-static'))"], cwd=os.path.join(ROOT, "renderer"), capture_output=True, text=True).stdout.strip()
PARTS = [("act1", "VISUAL"), ("act2", "VISUAL"), ("act3", "VISUAL"), ("act4v", "VISUAL"), ("act4t", "THERMAL"), ("act5", "THERMAL"), ("act6t", "THERMAL"), ("act6v", "VISUAL")]
# what is laid over a part's picture: (part, at seconds, clip, clip start, length)
OVER = [("act1", 29.0, os.path.join(HC, "hcam_booth.mp4"), 1.1, 1.8), ("act2", 10.6, os.path.join(HC, "hcam_print.mp4"), 0.6, 1.8),
        ("act4t", 5.0, os.path.join(HC, "hcam_spores.mp4"), 0.0, 2.0), ("act4t", 10.6, os.path.join(SEG, "insert_fieldband.mp4"), 0.0, 1.2),
        ("act5", 24.0, os.path.join(HC, "hcam_wall.mp4"), 0.0, 2.0), ("act5", 83.6, os.path.join(SEG, "insert_tripband.mp4"), 0.0, 2.0)]
ORDER = ["seg_ad", "seg_booking", *[p for p, _ in PARTS], "seg_summary", "seg_review"]
def run(cmd, env=None):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, env=env)
    if r.returncode: sys.exit(f"FAILED: {' '.join(map(str, cmd))}\n{r.stdout[-3000:]}\n{r.stderr[-3000:]}")
    return r.stdout
def part_path(p): return os.path.join(SEG, f"part_{p}.mp4")
def secs(s):                                                   # "205", "3:25", "3:25.5" -> seconds
    v = 0.0
    for x in s.split(":"): v = v * 60 + float(x)
    return v
def length(f):                                                 # a file's duration in seconds
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", subprocess.run([FF, "-i", f], capture_output=True, text=True).stderr).groups()
    return 3600 * int(h) + 60 * int(m) + float(s)
RANGE = OUT = None                                             # taken out of argv here, so a value such as 2:43-3:25 is not read as a part name
if "--range" in sys.argv: i = sys.argv.index("--range"); RANGE = tuple(map(secs, sys.argv[i + 1].split("-"))); del sys.argv[i:i + 2]
if "--out" in sys.argv: i = sys.argv.index("--out"); OUT = os.path.abspath(sys.argv[i + 1]); del sys.argv[i:i + 2]
want = [a for a in sys.argv[1:] if not a.startswith("--")]
if "--assemble" not in sys.argv:
    for p, mode in PARTS:
        env = dict(os.environ); env.pop("RP_REAL", None)
        if mode == "VISUAL": env["RP_REAL"] = "1"
        # 2026-11-30: every part is checked, not only the ones named: a part is kept only when nothing it is made from has changed
        # (render_act.py --if-changed); a part named on the command line is always rendered again. Extra options (--allow-fail) pass through.
        out = run([sys.executable, "engine_spike/render_act.py", p, "--ep", "ep01_skunk", "--seg", part_path(p)] + ([] if p in want else ["--if-changed"])
                  + [a for a in sys.argv[1:] if a in ("--allow-fail", "--novo")], env)
        print(p, mode, "::", " | ".join(l.strip() for l in out.splitlines() if "FAIL" in l or "rendered" in l or "reused" in l or "voices" in l), flush=True)
else:
    print("--assemble: parts are joined as they are, without checking that they match their inputs", flush=True)
if "--parts-only" in sys.argv: sys.exit(0)                 # render the parts, do not assemble (branded segments may still be in the making)
# ---- the ad: its two announcer lines go into its sound
VO = json.load(open(os.path.join(ROOT, "audio", "vo", "ep01_skunk", "index.json"), encoding="utf8"))
ann = [os.path.join(ROOT, "renderer", v["file"]) for k, v in VO.items() if k.startswith("ANNOUNCER|")]
ann.sort(key=lambda f: 0 if any(k.startswith("ANNOUNCER|Some") and VO[k]["file"].endswith(os.path.basename(f)) for k in VO) else 1)
ad_vo = os.path.join(SEG, "_ad_vo.mp4")
def make_ad_vo():
    run([FF, "-y", "-loglevel", "error", "-i", os.path.join(SEG, "seg_ad.mp4"), "-i", ann[0], "-i", ann[1], "-filter_complex",
         "[1:a]adelay=800|800,volume=1.6[a1];[2:a]adelay=3600|3600,volume=1.6[a2];[0:a][a1][a2]amix=inputs=3:normalize=0:duration=first[a]", "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", ad_vo])
    return ad_vo
# ---- 2026-11-30 --range: only a stretch of the film is joined, straight from the parts. Each piece is cut to the stretch first and its helmet
# shots / inserts are laid over the cut piece at the same film moments as in the full film, so the result matches the film frame for frame.
if RANGE:
    a, b = RANGE; t = 0.0; ins = []; fc = ""; n = k = 0
    for name in ORDER:
        f = os.path.join(SEG, name + ".mp4") if name.startswith("seg_") else part_path(name)
        if not os.path.exists(f): sys.exit("missing: " + f)
        L = length(f); s0, s1 = max(a, t), min(b, t + L)
        if s1 > s0:
            i0, d = s0 - t, s1 - s0
            ins += ["-ss", f"{i0:.3f}", "-t", f"{d:.3f}", "-i", make_ad_vo() if name == "seg_ad" else f]; base = k; k += 1
            fc += f"[{base}:v]setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[b{n}];"; last = f"b{n}"
            for j, (_, at, clip, cs, ln) in enumerate(o for o in OVER if o[0] == name):
                o0, o1 = max(at, i0), min(at + ln, i0 + d)   # the part of the overlay that falls inside the cut piece, in part time
                if o1 <= o0: continue
                ins += ["-i", clip]; c = k; k += 1
                fc += (f"[{c}:v]trim=start={cs + o0 - at:.3f}:duration={o1 - o0:.3f},setpts=PTS-STARTPTS+{o0 - i0:.3f}/TB,scale=1920:1080[c{n}_{j}];"
                       f"[{last}][c{n}_{j}]overlay=enable='between(t,{o0 - i0:.3f},{o1 - i0 - 0.01:.3f})':eof_action=pass[o{n}_{j}];"); last = f"o{n}_{j}"
            fc += f"[{last}]null[v{n}];[{base}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo[a{n}];"; n += 1
            print(f"  {name}: {i0:.2f}-{i0 + d:.2f} s of the piece = film {s0:.2f}-{s1:.2f}", flush=True)
        t += L
    if not n: sys.exit(f"--range {a}-{b} is outside the film (0-{t:.2f} s)")
    fc += "".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]"
    out = OUT or os.path.join(ROOT, "renders", f"EP01_range_{a:g}-{b:g}.mp4")
    run([FF, "-y", "-loglevel", "error", *ins, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "fast",
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out])
    if os.path.exists(ad_vo): os.remove(ad_vo)
    print("assembled range", out); sys.exit(0)
make_ad_vo()
# ---- overlays onto the parts
def with_overlays(p):
    src = part_path(p); ov = [o for o in OVER if o[0] == p]
    if not ov: return src
    out = os.path.join(SEG, f"_ov_{p}.mp4"); ins = ["-i", src]; chain = "[0:v]setpts=PTS-STARTPTS[v0];"; last = "v0"
    for i, (_, at, clip, cs, ln) in enumerate(ov, 1):
        ins += ["-i", clip]
        chain += f"[{i}:v]trim=start={cs}:duration={ln},setpts=PTS-STARTPTS+{at}/TB,scale=1920:1080[c{i}];[{last}][c{i}]overlay=enable='between(t,{at},{at + ln - 0.01})':eof_action=pass[v{i}];"; last = f"v{i}"
    run([FF, "-y", "-loglevel", "error", *ins, "-filter_complex", chain.rstrip(";"), "-map", f"[{last}]", "-map", "0:a", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "copy", out])
    return out
files = []
for name in ORDER:
    if name == "seg_ad": files.append(ad_vo)
    elif name.startswith("seg_"): files.append(os.path.join(SEG, name + ".mp4"))
    else: files.append(with_overlays(name))
missing = [f for f in files if not os.path.exists(f)]
if missing: sys.exit("missing: " + ", ".join(missing))
ins = sum((["-i", f] for f in files), [])
fc = "".join(f"[{i}:v]fps=30,scale=1920:1080,setsar=1,format=yuv420p[v{i}];[{i}:a]aresample=48000,aformat=channel_layouts=stereo[a{i}];" for i in range(len(files)))
fc += "".join(f"[v{i}][a{i}]" for i in range(len(files))) + f"concat=n={len(files)}:v=1:a=1[v][a]"
old = sorted(glob.glob(os.path.join(HERE, "EP01_SKUNK_APE_v*.mp4")), key=lambda p: int(re.search(r"_v(\d+)", p).group(1)))
n = int(re.search(r"_v(\d+)", old[-1]).group(1)) + 1 if old else 1; out = os.path.join(HERE, f"EP01_SKUNK_APE_v{n}.mp4")
run([FF, "-y", "-loglevel", "error", *ins, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "23", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out])
for f in glob.glob(os.path.join(SEG, "_ov_*.mp4")) + [ad_vo]: os.remove(f)
for p in old: os.remove(p); print("removed", os.path.basename(p))
dur = float(re.search(r"Duration: (\d+):(\d+):([\d.]+)", subprocess.run([FF, "-i", out], capture_output=True, text=True).stderr).groups()[2]) if True else 0
print("assembled", out)
