"""Turns a renderer timeline (episodes/.../timeline_actN.json) into what engine_spike/godot/layer.gd shoots: for every sprite
   figure its keyed track, its clips with the playback rate the compositor would have used, and the camera keys.
     python engine_spike/convert_timeline.py <timeline.json> <out.json>"""
import json, os, sys, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def sample(tr, t):
    keys = tr if isinstance(tr, list) else tr["keys"]; lin = not isinstance(tr, list) and tr.get("interp") == "linear"
    if t <= keys[0][0]: return keys[0][1:]
    if t >= keys[-1][0]: return keys[-1][1:]
    i = max(j for j, k in enumerate(keys) if k[0] <= t); a, b = keys[i], keys[i + 1]; u = (t - a[0]) / (b[0] - a[0])
    if not lin: u = u * u * (3 - 2 * u)
    return [v + (b[k + 1] - v) * u for k, v in enumerate(a[1:])]
def convert(src, dst):
    tl = json.load(open(src, encoding="utf8")); base = os.path.join(ROOT, "renderer")       # paths inside a timeline are relative to the renderer folder
    scene = json.load(open(os.path.join(base, tl["scene"]), encoding="utf8")); mobs = {m.get("id"): m["track"] for m in tl.get("mobs", [])}
    out = {"fps": tl["fps"], "duration": tl["duration"], "pxPerM": scene["origin"]["pxPerM"], "origin": [scene["origin"]["x"], scene["origin"]["y"]],
           "canvas": [scene["canvas"]["w"], scene["canvas"]["h"]], "camera": tl["camera"], "actors": {}}
    for who, cfg in tl.get("sprites", {}).items():
        track = tl["entity"] if who == "ENTITY" else tl["operators"].get(who) or mobs[who]; op = who in tl["operators"]
        keys = track if isinstance(track, list) else track["keys"]; clips = []; chars = {}
        for c in cfg["clips"]:
            cdir = c.get("dir", cfg["dir"]); char = os.path.basename(cdir)        # a clip may come from another character folder (the same creature at another heat)
            speed = json.load(open(os.path.join(base, cdir, c["action"], "meta.json"))).get("speed_mps"); rate = c.get("rate")
            if rate is None and c.get("loop") and speed and op:            # a walk or run loop is played as fast as the figure really travels
                a, b = sample(track, c["from"] + 0.15), sample(track, c["from"] + 0.65)
                rate = max(0.55, min(2.0, math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5 / cfg["pxPerM"] / speed))
            clips.append({"from": c["from"], "action": c["action"], "char": char, "loop": bool(c.get("loop")), "rate": rate or 1.0})
            if char not in chars:
                tint = json.load(open(os.path.join(ROOT, "engine_spike", "godot", "chars", char, c["action"] + ".json")))["tint"]
                chars[char] = {"mode": tint[0], "tint": tint[1] if len(tint) > 1 else "#70dcff"}
        out["actors"][who] = {"chars": chars, "scale": cfg.get("scale", 1), "phase": cfg.get("phase", 0),
                              "smooth": isinstance(track, list) or track.get("interp") != "linear", "keys": [k[:5] for k in keys], "clips": clips}
    ids = {v: k for k, v in tl.get("operatorIds", {}).items()}; out["hits"] = []
    for f in tl.get("fire", []):                               # for what a hit throws off the body (drawn in the engine)
        op = tl["operators"].get(ids.get(f["who"], f["who"]))
        if not op or "at" not in f: continue
        x, y = sample(op, f["t"])[:2]; d = math.hypot(f["at"][0] - x, f["at"][1] - y) or 1
        out["hits"].append({"t": f["t"] + 0.03, "x": f["at"][0], "y": f["at"][1], "dx": (f["at"][0] - x) / d, "dy": (f["at"][1] - y) / d, "kind": f.get("kind", "rifle")})
    out["packs"] = [{"from": q["from"], "to": q["to"], "x": q["x"], "y": q["y"]} for q in tl.get("charges", [])]      # what FUSE leaves on a door: an object in the scene
    json.dump(out, open(dst, "w")); return out
if __name__ == "__main__": o = convert(sys.argv[1], sys.argv[2]); print(len(o["actors"]), "figures ->", sys.argv[2])
