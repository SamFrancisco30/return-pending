r"""Episode 1 feasibility test: a 32 x 18 m patch of Mercy Slough, the swamp where the Skunk Ape hunt happens.
Writes scene/swamp_test.json (map data for staging and checks), scene/swamp_test_layout_ref.png (the geometry the image model is
held to) and tools/jobs_swamp_test.json (two plate candidates).
   python episodes/ep01_skunk/make_swamp_test.py          (run from C:\Sam)
Metres -> pixels: x_px = 96 + 64 * m, y_px = 576 + 64 * m. The frame shows x -1.5 .. 30.5 m, y -9 .. 9 m.

  boardwalk in from the left edge -> the hammock (low wooded island, middle-left) -> its east shore is a mud flat with one deep
  mud pool (where the ape rises) -> open channel -> a second islet with the roofless souvenir shack; a sunken tour airboat in the
  channel south of it. Bald cypress trunks with knees all over; reed beds along the shores.
"""
import json, math, os, random
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
M, X0, YC, W, H = 64, 96, 576, 2048, 1152
px = lambda x: round(X0 + M * x); py = lambda y: round(YC + M * y); P = lambda x, y: (px(x), py(y))
random.seed(11)

def blob(cx, cy, rx, ry, n=40, wob=0.18, seed=0):          # an irregular shoreline, in metres
    r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(3)]
    return [(cx + rx * math.cos(a) * (1 + wob * math.sin(3 * a + ph[0]) + 0.5 * wob * math.sin(5 * a + ph[1])),
             cy + ry * math.sin(a) * (1 + wob * math.sin(4 * a + ph[2]))) for a in (2 * math.pi * k / n for k in range(n))]

HAMMOCK = blob(8.5, -0.5, 8.0, 5.6, seed=1)
ISLET = blob(25.8, -4.2, 4.6, 3.6, seed=2)
MUDFLAT = blob(15.2, 2.2, 3.6, 2.8, seed=3)
POOL = blob(15.6, 2.6, 1.7, 1.2, n=28, wob=0.1, seed=4)         # the ape lies in this; deeper, wetter, darker
BOARDWALK = [(-1.5, -5.6), (9.0, -5.6), (9.0, -4.2), (-1.5, -4.2)]           # 1.4 m wide, from the left edge to the hammock's north shore
SHACK = (24.0, -6.4, 28.6, -2.6)                                 # x0, y0, x1, y1: roofless, doorway 1.2 m in the west wall
DOOR_Y = (-5.1, -3.9)
BOAT = {"c": (21.2, 4.6), "len": 5.2, "wid": 2.3, "ang": -18}    # half sunk, cage fan at the stern
SIGN = (8.2, -6.4)                                               # "SEE THE SKUNK APE! 2 MI" on two posts beside the boardwalk
TREES = [(3.0, -2.0, 0.55), (5.6, 1.8, 0.6), (7.4, -3.0, 0.45), (10.8, -1.2, 0.6), (12.6, 3.6, 0.4), (4.2, 3.8, 0.5),
         (13.4, -3.6, 0.5), (1.2, 2.6, 0.4), (18.6, -5.8, 0.45), (23.2, -1.0, 0.5), (27.6, -0.6, 0.55), (29.4, -7.4, 0.5),
         (19.4, 6.8, 0.45), (8.6, 4.6, 0.4), (16.8, -1.6, 0.42)]
KNEES = [(x + 0.9 * math.cos(a), y + 0.9 * math.sin(a)) for i, (x, y, r) in enumerate(TREES) for a in (i * 1.3, i * 1.3 + 2.2)]

# ---- layout reference for the image model: flat fills, bright edges on what is solid or man-made
im = Image.new("RGB", (W, H), (7, 13, 18)); d = ImageDraw.Draw(im)
poly = lambda pts: [P(x, y) for x, y in pts]
d.polygon(poly(HAMMOCK), fill=(54, 60, 58)); d.polygon(poly(ISLET), fill=(54, 60, 58))
d.polygon(poly(MUDFLAT), fill=(40, 36, 32)); d.polygon(poly(POOL), fill=(24, 20, 18), outline=(70, 64, 58))
for shore in (HAMMOCK, ISLET):                                   # reed beds: short strokes along the waterline
    for k, (x, y) in enumerate(shore):
        if k % 2: continue
        for j in range(5):
            a = random.uniform(0, 6.3); l = random.uniform(0.3, 0.7); qx, qy = x + random.uniform(-0.4, 0.4), y + random.uniform(-0.4, 0.4)
            d.line([P(qx, qy), P(qx + l * math.cos(a), qy + l * math.sin(a))], fill=(96, 110, 100), width=2)
d.polygon(poly(BOARDWALK), fill=(122, 126, 122), outline=(210, 220, 222))
for x in range(0, 105):                                          # planks every 0.1 m are too fine; draw one line per metre
    if x % 10 == 0: d.line([P(-1.5 + x / 10, -5.6), P(-1.5 + x / 10, -4.2)], fill=(90, 94, 90), width=2)
for x in (-1.0, 2.0, 5.0, 8.0): d.rectangle([px(x) - 5, py(-5.75) - 5, px(x) + 5, py(-5.75) + 5], fill=(200, 210, 210))     # pilings
x0, y0, x1, y1 = SHACK; WALL = (220, 232, 234); t = 10
d.rectangle([px(x0), py(y0), px(x1), py(y1)], fill=(70, 74, 72))
for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x0, y1), (x1, y1)), ((x0, y0), (x0, DOOR_Y[0])), ((x0, DOOR_Y[1]), (x0, y1))):
    d.line([P(*a), P(*b)], fill=WALL, width=t)
c, L, Wd, ang = BOAT["c"], BOAT["len"], BOAT["wid"], math.radians(BOAT["ang"])
corner = lambda u, v: P(c[0] + u * math.cos(ang) - v * math.sin(ang), c[1] + u * math.sin(ang) + v * math.cos(ang))
d.polygon([corner(-L / 2, -Wd / 2), corner(L / 2 - 0.8, -Wd / 2), corner(L / 2, 0), corner(L / 2 - 0.8, Wd / 2), corner(-L / 2, Wd / 2)], fill=(96, 100, 98), outline=(200, 210, 212))
fx, fy = corner(-L / 2 + 0.6, 0); d.ellipse([fx - 50, fy - 50, fx + 50, fy + 50], outline=(200, 210, 212), width=4)          # the fan cage
d.rectangle([px(SIGN[0] - 1.1), py(SIGN[1]) - 7, px(SIGN[0] + 1.1), py(SIGN[1]) + 7], fill=(200, 205, 200))
for x, y, r in TREES: d.ellipse([px(x - r), py(y - r), px(x + r), py(y + r)], fill=(150, 156, 150), outline=(230, 238, 236), width=4)
for x, y in KNEES: d.ellipse([px(x) - 7, py(y) - 7, px(x) + 7, py(y) + 7], fill=(150, 156, 150))
im.save(os.path.join(ROOT, "scene", "swamp_test_layout_ref.png"))

# ---- map data: what the staging checks need (ground type at a point, solid things to keep clear of)
R2 = lambda pts: [[px(x), py(y)] for x, y in pts]
walls = [[px(a[0]), py(a[1]), px(b[0]), py(b[1])] for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x0, y1), (x1, y1)), ((x0, y0), (x0, DOOR_Y[0])), ((x0, DOOR_Y[1]), (x0, y1)))]
scene = {"name": "mercy_slough_test", "template": "explicit", "canvas": {"w": W, "h": H}, "wall": t, "unitScale": 0.95,
         "origin": {"x": X0, "y": YC, "pxPerM": M}, "walls": walls, "doors": [], "rooms": [],
         "props": [{"type": "pillar", "x": px(x - r), "y": py(y - r), "w": round(2 * r * M), "h": round(2 * r * M)} for x, y, r in TREES],
         "zones": {"land": [R2(HAMMOCK), R2(ISLET)], "mud": [R2(MUDFLAT)], "pool": [R2(POOL)], "boardwalk": [R2(BOARDWALK)]},
         "places": {"pool": [15.6, 2.6], "shack_door": [x0, sum(DOOR_Y) / 2], "sign": list(SIGN), "boat": list(BOAT["c"]), "trees": [[x, y, r] for x, y, r in TREES]},
         "roster": [{"id": "A", "callsign": "KNOX", "kit": "shield", "build": 1.18, "color": "#6fdcff", "icon": "tri"},
                    {"id": "B", "callsign": "HOUND", "kit": "bow", "build": 1.05, "color": "#a6e36e", "icon": "circle"},
                    {"id": "C", "callsign": "REYES", "kit": "recon", "build": 0.92, "color": "#b9a4ff", "icon": "diamond"},
                    {"id": "K", "callsign": "CLIENT", "kit": "rifle", "build": 1.0, "color": "#f4e2b8", "icon": "ring"}]}
json.dump(scene, open(os.path.join(ROOT, "scene", "swamp_test.json"), "w"), indent=1)

p = ("Image 1 is an exact layout plan. Reproduce its geometry EXACTLY in the same frame: every shoreline, the boardwalk, the small roofless building, the half-sunken boat, "
     "every tree trunk and the mud pool stay at the same pixel positions and sizes. Do not add, move or remove any of them. "
     "Image 2 is only a STYLE reference: match its X-ray surveillance rendering, its dark teal-grey palette and the cold cyan glow on the edges of man-made structures. "
     "Render the plan as a strict orthographic 90-degree top-down surveillance reconstruction of a cypress swamp at night. "
     "Open water (the darkest areas of the plan) is near-black blue-grey, still, with faint duckweed patches and a few slow ripple rings. "
     "The two islands are low swamp ground: dense matted grass, ferns and roots in dim grey-teal, slightly raised texture. "
     "The brownish patch on the east shore of the big island is a wet mud flat, smoother than the ground, with a glossy sheen; inside it the darker oval is a deep pool of liquid mud with a few bubbles. "
     "Every round fixture is the trunk of a bald cypress cut away at waist height, so the ground stays visible: a flared buttressed base with bark ridges and a thin cyan rim; the small dots around them are cypress knees poking out of the water and mud. No tree canopy, no leaves covering the ground; at most a faint shadow of hanging Spanish moss. "
     "Reed beds are fine vertical strokes along the shorelines. "
     "The long strip from the left edge is a weathered wooden boardwalk on pilings, planks visible, with cyan-glowing edges. Beside it stands a small wooden sign board on two posts (no readable text). "
     "The rectangle on the small island is a ruined roofless wooden souvenir shack: thick plank walls with cyan-glowing tops, a doorway gap in its west wall, an empty floor with a few broken crates and shelves. "
     "The shape in the channel is an old tour airboat half sunk at an angle: flat hull, the round wire cage of its big fan at the stern, water over its deck at one end. "
     "No people, no animals, no text, no labels, no arrows, no UI, no grid.")
json.dump([{"name": f"swamp_test_plate_{k}", "model": "gpt-image-2", "size": "2048x1152", "resolution": "2k",
            "refs": ["scene/swamp_test_layout_ref.png", "concepts/block_plate_b.png"], "prompt": p} for k in "ab"],
          open(os.path.join(ROOT, "tools", "jobs_swamp_test.json"), "w"), indent=1)
print("wrote scene/swamp_test.json, scene/swamp_test_layout_ref.png, tools/jobs_swamp_test.json")
