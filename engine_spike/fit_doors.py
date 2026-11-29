"""Measures, on the floor plate, where every sliding door of a map really is: the middle of the wall it is in and the two ends of its
opening. Written into the map as door.fit = {"off": across-wall offset from the door line, "span": [a, b] along it}, so the drawn
door sits in the middle of the wall and closes its opening exactly.   python engine_spike/fit_doors.py scene/greyrock_block.json block"""
import json, sys
from PIL import Image, ImageFilter
scene, key = sys.argv[1], sys.argv[2]; S = json.load(open(scene, encoding="utf8"))
pl = json.load(open("episodes/file_001_deathrow/plates.json", encoding="utf8"))[key]; f = pl["fit"]
src = Image.open("renderer/" + pl["xray"]).convert("L"); cv = Image.new("L", (S["canvas"]["w"], S["canvas"]["h"]))
cv.paste(src.resize((int(S["canvas"]["w"] * f["sx"]), int(S["canvas"]["h"] * f["sy"]))), (int(f["dx"]), int(f["dy"]))); cv = cv.filter(ImageFilter.GaussianBlur(1.5)); W, H = cv.size
lum = lambda x, y: cv.getpixel((min(W - 1, max(0, int(round(x)))), min(H - 1, max(0, int(round(y))))))
n = 0
for d in S["doors"]:
    d.pop("fit", None); d.pop("span", None)
    if not d.get("slide") or d.get("heavy"): continue
    v = d["axis"] == "v"; w = d["width"]; P = lambda along, across: (d["hx"] + (across if v else along), d["hy"] + (along if v else across))
    # 1. the wall: beside the opening, the brightest band across the door line
    best = None
    for off in range(-26, 27):
        b = sum(lum(*P(q, off)) for q in list(range(-34, -14)) + list(range(int(w) + 14, int(w) + 34))) / 40
        if best is None or b > best[0]: best = (b, off)
    wall = best[0]; cut = wall * 0.72
    band = [o for o in range(best[1] - 16, best[1] + 17) if sum(lum(*P(q, o)) for q in list(range(-34, -14)) + list(range(int(w) + 14, int(w) + 34))) / 40 > cut]
    off = (band[0] + band[-1]) / 2
    # 2. the opening: along the middle of the wall, the dark run round the middle of the door
    prof = {q: sum(lum(*P(q, off + o)) for o in (-2, 0, 2)) / 3 for q in range(-45, int(w) + 46)}
    mid = min(range(int(w * 0.3), int(w * 0.7)), key=lambda q: prof[q]); a = b = mid
    while a > -45 and prof[a - 1] < cut: a -= 1
    while b < w + 45 and prof[b + 1] < cut: b += 1
    if not (w * 0.55 <= b - a <= w * 1.5): print("  ", d["id"], f"opening not found cleanly ({b - a} px); the door keeps the map's own span, in the middle of the wall (off {off:+.0f})"); d["fit"] = {"off": off, "span": [0, w]}; continue
    d["fit"] = {"off": off, "span": [a - 3, b + 3]}; n += 1; print("  ", d["id"], f"wall middle {off:+.0f}, opening {a}..{b} (map says 0..{int(w)})")
json.dump(S, open(scene, "w", encoding="utf8"), indent=1); print(n, "doors fitted to the plate")
