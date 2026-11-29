r"""A/B film of the takes already on disk for one act's lines: nothing new is generated, nothing is paid for.
   python tools/vo_ab_f001.py act4      -> audio/vo/f001_dialogue/ACT4_takes_AB.mp4
Each line is numbered and played once per take (A, B, ...), dry, with the line and the letter on screen; the one now in the film is marked.
A pick is "3B, 7A"; a line where no take will do gets recorded again."""
import json, os, sys, glob, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import vo_recut_f001 as R
act = sys.argv[1]; SR = R.SR; tmp = os.path.join(R.ROOT, "renders", "_ab"); os.makedirs(tmp, exist_ok=True)
subs = sorted(json.load(open(os.path.join(R.EP, f"timeline_{act}.json"), encoding="utf8"))["subtitles"], key=lambda s: s["from"])
font = lambda n: ImageFont.truetype("consola.ttf", n); audio = []; parts = []; cache = {}
def card(n, who, text, letter, cur, k):
    im = Image.new("RGB", (1280, 720), (8, 12, 16)); d = ImageDraw.Draw(im)
    d.text((80, 90), f"{act.upper()}  //  LINE {n}", font=font(34), fill=(110, 220, 255)); d.text((80, 230), who, font=font(40), fill=(240, 250, 252)); d.text((80, 300), text, font=font(38), fill=(228, 240, 242))
    d.text((80, 440), f"TAKE {letter}", font=font(120), fill=(255, 210, 63)); d.text((80, 590), "(the one in the film now)" if cur else "", font=font(30), fill=(150, 182, 188))
    p = os.path.join(tmp, f"{k:03d}.png"); im.save(p); return p
k = 0
for n, s in enumerate(subs, 1):
    rec = R.IDX.get(f'{s["who"]}|{s["text"]}')
    if not rec or "src" not in rec: continue
    name = rec["src"].rsplit("_t", 1)[0]; lines = json.load(open(os.path.join(R.DLG, name + ".lines.json"), encoding="utf8"))
    for j, wav in enumerate(sorted(glob.glob(os.path.join(R.DLG, name + "_t*.wav")))):
        st = wav[:-4]; cache[st] = cache.get(st) or R.cut_take(st, lines); c = cache[st].get(rec["i"])
        if c is None: continue
        y = c[0] * min(3.0, 0.7 / max(1e-4, np.abs(c[0]).max())); y = np.concatenate([np.zeros(int(0.35 * SR)), y, np.zeros(int(0.55 * SR))]); audio.append(y)
        parts.append((card(n, s["who"], s["text"], "AB CDEF".replace(" ", "")[j], os.path.basename(st) == rec["src"], k), len(y) / SR)); k += 1
R.write(os.path.join(tmp, "a.wav"), np.concatenate(audio))
open(os.path.join(tmp, "list.txt"), "w").write("".join(f"file '{os.path.basename(p)}'\nduration {d:.3f}\n" for p, d in parts) + f"file '{os.path.basename(parts[-1][0])}'\n")
out = os.path.join(R.DLG, f"{act.upper()}_takes_AB.mp4")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-i", "a.wav", "-r", "30", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-c:a", "aac", "-shortest", out], cwd=tmp, check=True)
for f in glob.glob(os.path.join(tmp, "*")): os.remove(f)
os.rmdir(tmp); print("wrote", out, f"{sum(d for _, d in parts):.0f} s,", len(parts), "takes of", len(subs), "lines")
