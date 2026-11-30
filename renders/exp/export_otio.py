r"""Exports film 2:43-3:25 of EP01 (act4v whole + act4t 0-22 s) as an OpenTimelineIO timeline that matches the assembled film.
   py -3.12 renders/exp/export_otio.py [out.otio]        (opentimelineio has no wheel for Python 3.14 yet)
Tracks:
  V1  parts      the overhead parts as rendered (episodes/ep01_skunk/segments/part_*.mp4)
  V2  overlays   helmet shots and device inserts laid over them, read from render_ep01.py's OVER list
  A1  part mix   each part's own sound (ambience, sfx, music bed and the voices already mixed in): what the film plays
  A2  dialogue   every voiced line as its own take (audio/vo/ep01_skunk/*.wav), placed where the part's mix has it.
                 Disabled, because the same voices are already inside A1; it is there to show and move the lines.
Every clip is named after the file it comes from; clip metadata carries the line text, the speaker and the source offsets."""
import json, os, re, subprocess, sys, ast
import opentimelineio as otio

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); EP = os.path.join(ROOT, "episodes", "ep01_skunk")
SEG = os.path.join(EP, "segments"); HC = os.path.join(EP, "hcam"); FPS = 30.0
WIN = (163.0, 205.0)                                   # the excerpt, in film seconds
PARTS = [("act4v", 163.0), ("act4t", 183.0)]           # (part, where it starts in the film) for the parts the window touches
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "renders", "exp", "exp_B.otio")

def dur(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(r.stdout.strip())
def rt(s): return otio.opentime.RationalTime(round(s * FPS), FPS)
def tr(a, d): return otio.opentime.TimeRange(rt(a), rt(d))
def media(p, length):
    return otio.schema.ExternalReference(target_url=otio.url_utils.url_from_filepath(p), available_range=tr(0, length))
def lay(track, items):                                 # items: (start in window, length, clip); gaps fill the rest
    t = 0.0
    for s, d, c in sorted(items, key=lambda x: x[0]):
        if s > t + 1e-6: track.append(otio.schema.Gap(source_range=tr(0, s - t)))
        track.append(c); t = s + d
    end = WIN[1] - WIN[0]
    if end > t + 1e-6: track.append(otio.schema.Gap(source_range=tr(0, end - t)))

# OVER list exactly as render_ep01.py has it (parsed, not imported: importing would render)
src = open(os.path.join(EP, "render_ep01.py"), encoding="utf8").read()
over_src = re.search(r"^OVER = (\[.*?\])\n", src, re.S | re.M).group(1)
over_src = over_src.replace('os.path.join(HC, "', '"HC/').replace('os.path.join(SEG, "', '"SEG/').replace('.mp4")', '.mp4"')
OVER = [(p, at, c.replace("HC/", HC + os.sep).replace("SEG/", SEG + os.sep), cs, ln) for p, at, c, cs, ln in ast.literal_eval(over_src)]

tl = otio.schema.Timeline(name=f"EP01 Skunk Ape - film {int(WIN[0]//60)}:{WIN[0]%60:04.1f}-{int(WIN[1]//60)}:{WIN[1]%60:04.1f}")
tl.global_start_time = rt(WIN[0])                     # the timeline's timecode is the film's own time
V1 = otio.schema.Track(name="V1 parts", kind=otio.schema.TrackKind.Video); V2 = otio.schema.Track(name="V2 helmet shots + inserts", kind=otio.schema.TrackKind.Video)
A1 = otio.schema.Track(name="A1 part mix", kind=otio.schema.TrackKind.Audio); A2 = otio.schema.Track(name="A2 dialogue (already in A1)", kind=otio.schema.TrackKind.Audio)
A2.enabled = False
v1, v2, a1, a2 = [], [], [], []
for part, film0 in PARTS:
    p = os.path.join(SEG, f"part_{part}.mp4"); length = dur(p)
    a, b = max(WIN[0], film0), min(WIN[1], film0 + length)
    if b <= a: continue
    s, d = a - WIN[0], b - a; inpt = a - film0
    for lst, nm in ((v1, "part_"), (a1, "part_")):
        c = otio.schema.Clip(name=os.path.basename(p), media_reference=media(p, length), source_range=tr(inpt, d))
        c.metadata["ep01"] = {"part": part, "film_start": film0, "source_in": inpt}; lst.append((s, d, c))
    for part_o, at, clip, cs, ln in OVER:
        if part_o != part: continue
        fa = film0 + at
        if fa + ln <= WIN[0] or fa >= WIN[1]: continue
        c = otio.schema.Clip(name=os.path.basename(clip), media_reference=media(clip, dur(clip)), source_range=tr(cs, ln))
        c.metadata["ep01"] = {"over_part": part, "at_in_part": at, "kind": "helmet shot" if os.path.dirname(clip) == HC else "device insert"}
        v2.append((fa - WIN[0], ln, c))
    t = json.load(open(os.path.join(EP, f"timeline_{part}_engine.json"), encoding="utf8"))
    for sub in t["subtitles"]:
        if not sub.get("vo"): continue
        fa = film0 + sub["from"]
        if fa >= WIN[1] or fa < WIN[0]: continue
        wav = os.path.normpath(os.path.join(ROOT, "renderer", sub["vo"])); ln = min(dur(wav) / sub.get("_k", 1.0), WIN[1] - fa)
        c = otio.schema.Clip(name=f'{sub["who"]} - {os.path.basename(wav)}', media_reference=media(wav, dur(wav)), source_range=tr(0, ln))
        c.metadata["ep01"] = {"who": sub["who"], "text": sub["text"], "part": part, "from_in_part": sub["from"], "speed": sub.get("_k", 1.0)}
        a2.append((fa - WIN[0], ln, c))
for track, items in ((V1, v1), (V2, v2), (A1, a1), (A2, a2)): lay(track, items); tl.tracks.append(track)
otio.adapters.write_to_file(tl, out)
print("wrote", out)
for track in tl.tracks:
    print(f"  {track.name}:", ", ".join(f"{c.name} @{WIN[0] + track.range_of_child(c).start_time.to_seconds():.2f}" for c in track if isinstance(c, otio.schema.Clip)))
