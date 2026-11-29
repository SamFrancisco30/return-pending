r"""Episode 1 maps: writes scene/ep01_<map>.json (map data for staging and checks), scene/ep01_<map>_layout_ref.png (geometry the image
model is held to) and tools/jobs_ep01_maps.json (a VISUAL and a THERMAL plate per map).
   python episodes/ep01_skunk/make_maps.py            (run from C:\Sam)   then   python tools/apimart_gen.py tools/jobs_ep01_maps.json
Every map is a 2048 x 1152 plate; metres -> pixels: x_px = X0 + M * x, y_px = YC + M * y (y grows south). Scales differ per map so the
action fits: A 64 px/m (32 x 18 m), B 40 px/m (51 x 29 m: the 30 m contract gap fits), C 48 px/m (43 x 24 m).

  A  the landing: the channel with the fog line on the west, the dock, the boardwalk east to the abandoned ticket booth, the sign.   act 1
  B  the hammock: one long low wooded island; the team comes in from the west; the mud flat and its pool on the east shore.        acts 2-4
  C  the nest: an islet with the roofless souvenir shack (its south wall fallen in), a mud ring round it, a ford to the south bank,
     an old observation boardwalk on the south-west (REYES's high place), channels west and east; the fog line on the west edge.  acts 5-6
"""
import json, math, os, random
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); W, H = 2048, 1152

def blob(cx, cy, rx, ry, n=48, wob=0.16, seed=0):
    r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(3)]
    return [(cx + rx * math.cos(a) * (1 + wob * math.sin(3 * a + ph[0]) + 0.5 * wob * math.sin(5 * a + ph[1])),
             cy + ry * math.sin(a) * (1 + wob * math.sin(4 * a + ph[2]))) for a in (2 * math.pi * k / n for k in range(n))]
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

MAPS = {
  "A": dict(M=64, X0=64, YC=576, land=[[(19.5, -10), (31.5, -10), (31.5, 10), (21.0, 10), (20.2, 5), (19.0, 2.5), (19.6, -1.5), (18.6, -5)]],
            mud=[], pool=[], walk=[rect(12.5, -0.8, 20.0, 0.8), rect(19.5, -0.8, 27.8, 0.8), rect(26.4, -6.3, 27.8, 0.8)],
            trees=[(23.5, -4.0, 0.55), (29.5, -2.5, 0.6), (24.5, 5.5, 0.5), (30.0, 6.0, 0.55), (21.5, 8.0, 0.45), (9.0, -6.5, 0.5), (6.0, 5.5, 0.45), (14.5, 6.5, 0.5), (16.5, -5.5, 0.45)],
            booth=(25.9, -8.6, 29.1, -6.2), sign=(23.0, 1.5), boat=None, shack=None, fog=(0.5, 6.0),
            places={"dock_end": (12.5, 0), "moor": (15.5, 1.9), "booth_front": (27.1, -5.6), "sign": (23.0, 1.5)}),
  "B": dict(M=40, X0=40, YC=576, land=[blob(24.5, 0.0, 24.5, 11.5, seed=7)],
            mud=[blob(44.0, 3.0, 5.2, 4.2, seed=8), blob(14.0, -1.2, 1.6, 1.0, n=24, wob=0.1, seed=9)], pool=[blob(45.4, 3.4, 2.2, 1.6, n=28, wob=0.1, seed=10)],
            walk=[rect(-1.0, -2.2, 2.5, -0.8)], walkzone=[rect(-3.0, -2.2, 5.0, -0.8)],      # the zone runs on over the reedy shallows to the island

            trees=[(4.0, 5.0, 0.55), (6.5, -6.0, 0.6), (12.0, 6.5, 0.5), (16.5, -7.0, 0.55), (19.0, 3.5, 0.6), (22.5, -3.5, 0.5), (26.0, 8.0, 0.55), (28.5, -8.0, 0.5),
                   (31.5, -2.0, 0.6), (34.0, 7.0, 0.5), (37.5, -5.5, 0.55), (41.0, -9.0, 0.5), (9.0, 0.8, 0.45), (2.5, -7.5, 0.5), (47.5, -4.5, 0.5), (39.5, 9.5, 0.45)],
            booth=None, sign=None, boat=None, shack=None, fog=None,
            places={"entry": (0.5, -1.5), "print": (14.0, -1.2), "pool": (45.4, 3.4), "harlan_stop": (38.0, 1.0)}),
  "C": dict(M=48, X0=48, YC=576, land=[blob(24.0, -2.0, 12.5, 7.5, seed=11), [(-1.5, 7.0), (14, 6.2), (20, 7.2), (30, 6.5), (43, 7.4), (43, 13), (-1.5, 13)], rect(20.5, 3.5, 27.5, 7.5)],
            mud=[blob(24.5, -1.0, 9.0, 5.0, seed=12)], pool=[blob(31.0, -3.0, 1.8, 1.3, n=24, wob=0.1, seed=13)],
            walk=[rect(3.0, 3.4, 10.0, 4.8), rect(8.6, 3.4, 10.0, 7.2)],
            trees=[(14.5, -7.0, 0.55), (33.5, -8.0, 0.6), (17.0, 3.0, 0.5), (35.0, 2.0, 0.55), (5.0, 10.0, 0.5), (39.0, 10.0, 0.55), (28.0, 10.0, 0.5), (12.0, 9.5, 0.45), (38.5, -9.5, 0.5)],
            booth=None, sign=None, boat=(3.0, -4.0), shack=(21.0, -6.5, 27.0, -2.5), fog=(0.0, 4.5),
            places={"shack_front": (24.0, -1.6), "harlan_seat": (24.0, -3.3), "ape_blind": (31.0, -3.0), "reyes_high": (9.3, 4.1), "ford": (24.0, 5.0), "boat_pickup": (5.0, -3.0), "far_bank": (37.5, -6.0)}),
}

def build(key, m):
    M, X0, YC = m["M"], m["X0"], m["YC"]; P = lambda x, y: (round(X0 + M * x), round(YC + M * y)); poly = lambda pts: [P(x, y) for x, y in pts]
    rnd = random.Random(hash(key) & 0xffff)
    im = Image.new("RGB", (W, H), (7, 13, 18)); d = ImageDraw.Draw(im)
    for q in m["land"]: d.polygon(poly(q), fill=(54, 60, 58))
    for q in m["mud"]: d.polygon(poly(q), fill=(40, 36, 32))
    for q in m["pool"]: d.polygon(poly(q), fill=(24, 20, 18), outline=(70, 64, 58))
    for q in m["land"]:
        for k, (x, y) in enumerate(q):
            if k % 2: continue
            for j in range(4):
                a = rnd.uniform(0, 6.3); l = rnd.uniform(0.3, 0.7); qx, qy = x + rnd.uniform(-0.5, 0.5), y + rnd.uniform(-0.5, 0.5)
                d.line([P(qx, qy), P(qx + l * math.cos(a), qy + l * math.sin(a))], fill=(96, 110, 100), width=2)
    for q in m["walk"]: d.polygon(poly(q), fill=(122, 126, 122), outline=(210, 220, 222))
    WALL = (220, 232, 234)
    if m["booth"]:
        x0, y0, x1, y1 = m["booth"]; d.rectangle([*P(x0, y0), *P(x1, y1)], fill=(150, 140, 120), outline=WALL, width=8)        # a small kiosk with a roof
    if m["sign"]:
        x, y = m["sign"]; d.rectangle([*P(x - 1.1, y - 0.1), *P(x + 1.1, y + 0.1)], fill=(200, 205, 200))
    if m["shack"]:
        x0, y0, x1, y1 = m["shack"]; d.rectangle([*P(x0, y0), *P(x1, y1)], fill=(70, 74, 72))
        for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x0, y0), (x0, y1))): d.line([P(*a), P(*b)], fill=WALL, width=10)   # the south wall is down
        for i in range(5): xx = x0 + 0.6 + i * 1.1; d.line([P(xx, y1 + 0.3), P(xx + 0.8, y1 + 0.9)], fill=(140, 140, 130), width=6)      # its fallen planks
    if m["boat"]:
        cx, cy = m["boat"]; ang = math.radians(-8); L, Wd = 5.2, 2.3
        c = lambda u, v: P(cx + u * math.cos(ang) - v * math.sin(ang), cy + u * math.sin(ang) + v * math.cos(ang))
        d.polygon([c(-L / 2, -Wd / 2), c(L / 2 - 0.8, -Wd / 2), c(L / 2, 0), c(L / 2 - 0.8, Wd / 2), c(-L / 2, Wd / 2)], fill=(96, 100, 98), outline=(200, 210, 212))
        fx, fy = c(-L / 2 + 0.6, 0); d.ellipse([fx - 40, fy - 40, fx + 40, fy + 40], outline=(200, 210, 212), width=4)
    for x, y, r in m["trees"]: d.ellipse([*P(x - r, y - r), *P(x + r, y + r)], fill=(150, 156, 150), outline=(230, 238, 236), width=4)
    rnd2 = random.Random(5)
    for x, y, r in m["trees"]:
        for a in (rnd2.uniform(0, 6.3), rnd2.uniform(0, 6.3)): px, py = P(x + 0.9 * math.cos(a), y + 0.9 * math.sin(a)); d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(150, 156, 150))
    ref = f"scene/ep01_{key}_layout_ref.png"; im.save(os.path.join(ROOT, ref))
    R2 = lambda q: [list(P(x, y)) for x, y in q]
    walls = []
    if m["shack"]:
        x0, y0, x1, y1 = m["shack"]; walls = [[*P(x0, y0), *P(x1, y0)], [*P(x1, y0), *P(x1, y1)], [*P(x0, y0), *P(x0, y1)]]
    if m["booth"]:
        x0, y0, x1, y1 = m["booth"]; walls += [[*P(x0, y0), *P(x1, y0)], [*P(x1, y0), *P(x1, y1)], [*P(x0, y1), *P(x1, y1)], [*P(x0, y0), *P(x0, y1)]]
    scene = {"name": f"mercy_slough_{key}", "template": "explicit", "canvas": {"w": W, "h": H}, "wall": 10, "unitScale": 0.95, "origin": {"x": X0, "y": YC, "pxPerM": M},
             "walls": walls, "doors": [], "rooms": [],
             "props": [{"type": "pillar", "x": P(x - r, 0)[0], "y": P(0, y - r)[1], "w": round(2 * r * M), "h": round(2 * r * M)} for x, y, r in m["trees"]],
             "zones": {"land": [R2(q) for q in m["land"]], "mud": [R2(q) for q in m["mud"]], "pool": [R2(q) for q in m["pool"]], "boardwalk": [R2(q) for q in m.get("walkzone", m["walk"])]},
             "places": {**{k: list(v) for k, v in m["places"].items()}, "trees": [[x, y, r] for x, y, r in m["trees"]]},
             "roster": [{"id": "A", "callsign": "KNOX", "kit": "shield", "build": 1.18, "color": "#6fdcff", "icon": "tri"},
                        {"id": "B", "callsign": "HOUND", "kit": "bow", "build": 1.05, "color": "#a6e36e", "icon": "circle"},
                        {"id": "C", "callsign": "REYES", "kit": "recon", "build": 0.92, "color": "#b9a4ff", "icon": "diamond"},
                        {"id": "K", "callsign": "CLIENT", "kit": "rifle", "build": 1.0, "color": "#f4e2b8", "icon": "ring"}]}
    json.dump(scene, open(os.path.join(ROOT, "scene", f"ep01_{key}.json"), "w"), indent=1)
    return ref

GEO = ("Image 1 is an exact layout plan. Reproduce its geometry EXACTLY in the same frame: every shoreline, mud patch, boardwalk, building, boat and tree trunk "
       "stays at the same pixel positions and sizes. Do not add, move or remove any of them. Strict orthographic 90-degree top-down view, no perspective tilt. ")
THINGS = {
  "A": ("The big dark area is an open swamp channel of still water; the grey land on the right is the swampy bank with tussock grass and palmetto. The long grey strips are a weathered wooden dock and boardwalk on pilings, planks visible. "
        "The small square building at the top end of the boardwalk is an abandoned roadside-attraction ticket kiosk with a sloping tin roof seen from above. The small bar beside the boardwalk is a faded wooden sign on two posts (no readable text). "
        "Bald cypress trees stand in the water and on the bank. "),
  "B": ("The large grey shape is one long low wooded island (a hammock) in a swamp: tussock grass, ferns, palmetto, fallen branches. Open water all round it. "
        "On its east shore the brownish patch is a wet mud flat, and the darker oval inside it is a deep pool of liquid mud. A smaller muddy patch sits in the middle of the island. "
        "The short strip at the left edge is the end of a wooden boardwalk. Bald cypress trees with knees all over. Reed beds along every shoreline. "),
  "C": ("An islet in a swamp channel, joined to the south bank by a shallow muddy ford. On the islet stands a ruined roofless wooden souvenir shack whose south wall has fallen outward in broken planks; inside it a plank floor, broken shelves, and along its north wall a row of small objects hung up (too small to read). "
        "A ring of churned wet mud surrounds the shack; east of it a small deep pool of liquid mud. The strip on the south-west is an old observation boardwalk on pilings over the water. "
        "On the west, in the channel, an old aluminium airboat with the round wire cage of its fan. Bald cypress trees, reed beds along the shores, open water west and east. "),
}
LOOK = {
  "VISUAL": ("Render it as a REAL aerial drone photograph looking straight down, in true natural colours: {when}. Still tea-brown and olive water with patches of bright green duckweed; "
             "bald cypress seen from above in late winter (needles dropped: only a sparse lattice of bare grey branches and Spanish moss over a wide fluted trunk base, the ground clearly visible through it); "
             "long shadows fall toward the right. No people, no animals, no text, no labels, no UI, no vignette."),
  "THERMAL": ("Render it in the style of Image 2: an X-ray / thermal surveillance reconstruction at night, dark teal-grey, open water near-black blue-grey with faint ripples, ground in dim grey-teal texture, "
              "cold cyan glowing edges only on man-made structures (boardwalk, buildings, boat) and thin cyan rims on the cut-away cypress trunks (no canopy). No people, no animals, no text, no UI, no grid."),
}
WHEN = {"A": "late afternoon in late winter, low golden sunlight from the west (left), {fog}", "B": "late afternoon in late winter, low golden sunlight from the west (left)",
        "C": "dusk, the last orange light very low in the west, deep blue shadows, a thin mist lying on the water at the west edge"}
jobs = []
for key, m in MAPS.items():
    ref = build(key, m)
    when = WHEN[key].replace("{fog}", "a bank of white mist lying over the water along the left third of the frame (the fog line), thinning toward the dock")
    jobs.append({"name": f"ep01_{key}_visual", "model": "gpt-image-2", "size": "2048x1152", "resolution": "2k", "refs": [ref], "prompt": GEO + THINGS[key] + LOOK["VISUAL"].format(when=when)})
    if key != "A":
        jobs.append({"name": f"ep01_{key}_thermal", "model": "gpt-image-2", "size": "2048x1152", "resolution": "2k", "refs": [ref, "concepts/swamp_test_plate_a.png"], "prompt": GEO + THINGS[key] + LOOK["THERMAL"]})
json.dump(jobs, open(os.path.join(ROOT, "tools", "jobs_ep01_maps.json"), "w"), indent=1)
print("maps:", ", ".join(MAPS), "| jobs:", len(jobs))
