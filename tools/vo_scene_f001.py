r"""Voices FILE 001 one act at a time with ElevenLabs Text to Dialogue (tools/vo_dialogue.py), so the players hear each other, then
   cuts the act back into lines for the mix.
   python tools/vo_scene_f001.py [act2 ...] [--takes 2] [--all]
Takes are kept and reused: only lines whose words, direction or voice changed are made again, each with the line before and after it
for the players to play off (those neighbours are not replaced). --all makes whole acts again.
Casting and what each line is played like are in episodes/file_001_deathrow/vo_direction.json ("voices", "scenes": {"WHO|line": "[how] words"}).
For every line the take that moves most and still fits its gap is kept: audio/vo/f001/<WHO>_d<hash>.wav, entered in index.json, which
engine_spike/render_act.py reads. Whole-act takes stay in audio/vo/f001_dialogue/<act>_<hash>_t<k>.wav."""
import json, os, sys, hashlib, subprocess, struct
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.path.join(ROOT, "episodes", "file_001_deathrow"); OUT = os.path.join(ROOT, "audio", "vo", "f001"); DLG = os.path.join(ROOT, "audio", "vo", "f001_dialogue")
D = json.load(open(os.path.join(EP, "vo_direction.json"), encoding="utf8")); IDX_P = os.path.join(OUT, "index.json"); IDX = json.load(open(IDX_P, encoding="utf8")); os.makedirs(DLG, exist_ok=True)
K = int(sys.argv[sys.argv.index("--takes") + 1]) if "--takes" in sys.argv else 2
acts = [a for a in sys.argv[1:] if a.startswith("act")] or ["act1", "act2", "act3", "act4", "act5"]
def read(p):
    b = open(p, "rb").read(); i = b.find(b"data") + 8; return np.frombuffer(b[i:i + (len(b) - i) // 2 * 2], dtype=np.int16).astype(float) / 32768
def write(p, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    open(p, "wb").write(b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 24000, 48000, 2, 16) + b"data" + struct.pack("<I", len(pcm)) + pcm)
def tight(x):
    loud = np.nonzero(np.abs(x) > 0.02)[0]; return x[max(0, loud[0] - 720): loud[-1] + 2400] if len(loud) else x
def lively(x):
    win, hop = 960, 240; f0 = []; lv = []
    for a in range(0, len(x) - win, hop):
        w = x[a:a + win] * np.hanning(win); r = np.sqrt((w ** 2).mean())
        if r < 0.01: continue
        lv.append(20 * np.log10(r)); ac = np.correlate(w, w, "full")[win - 1:]; k = 60 + np.argmax(ac[60:342])
        if ac[k] > 0.35 * ac[0]: f0.append(24000 / k)
    f0 = np.array(f0); st = 12 * np.log2(f0 / np.median(f0)) if len(f0) > 5 else np.zeros(1)
    return float(st.std()) + 0.5 * (float(np.std(lv)) if lv else 0)
for act in acts:
    subs = sorted(json.load(open(os.path.join(EP, f"timeline_{act}.json"), encoding="utf8")).get("subtitles", []), key=lambda s: s["from"])
    keys = [f'{s["who"]}|{s["text"]}' for s in subs]; wins = [(subs[i + 1]["from"] if i + 1 < len(subs) else s["to"] + 1.5) - s["from"] - 0.12 for i, s in enumerate(subs)]
    scene = {"stability": 0.0, "lines": [{"who": s["who"], "voice": D["voices"][s["who"]], "say": D["scenes"].get(k, s["text"])} for s, k in zip(subs, keys)]}
    h = hashlib.sha1(json.dumps(scene, sort_keys=True).encode()).hexdigest()[:8]; sp = os.path.join(DLG, f"{act}.scene.json"); json.dump(scene, open(sp, "w", encoding="utf8"), indent=1)
    stale = [i for i, k in enumerate(keys) if "--all" in sys.argv or k not in IDX or IDX[k].get("spoken") != scene["lines"][i]["say"] or IDX[k].get("voice", scene["lines"][i]["voice"]) != scene["lines"][i]["voice"] or not os.path.exists(os.path.join(ROOT, "renderer", IDX[k]["file"]))]
    if not stale: print(act, "nothing to make: all", len(keys), "lines have their take"); continue
    groups = []                                              # runs of changed lines, each with one line of context either side
    for i in stale:
        if groups and i <= groups[-1][-1] + 2: groups[-1] += list(range(groups[-1][-1] + 1, i + 1))
        else: groups.append([i])
    if len(stale) > len(keys) * 0.6: groups = [list(range(len(keys)))]
    best = {}
    for grp in groups:
        lo, hi = max(0, grp[0] - 1), min(len(keys) - 1, grp[-1] + 1); part = {"stability": 0.0, "lines": scene["lines"][lo:hi + 1]}
        gh = hashlib.sha1(json.dumps(part, sort_keys=True).encode()).hexdigest()[:8]; gp = os.path.join(DLG, f"{act}_{gh}.scene.json"); json.dump(part, open(gp, "w", encoding="utf8"), indent=1)
        for k in range(K):
            stem = os.path.join(DLG, f"{act}_{gh}_t{k}")
            if not os.path.exists(stem + ".wav"):
                r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "vo_dialogue.py"), gp, stem], capture_output=True, text=True); print(act, f"lines {lo}-{hi} take", k, (r.stdout.splitlines() or [r.stderr[-300:]])[0], flush=True)
                if not os.path.exists(stem + ".wav"): continue
            x = read(stem + ".wav"); segs = {}
            for g in json.load(open(stem + ".json", encoding="utf8"))["voice_segments"]:
                i = g["dialogue_input_index"] + lo; a, b = segs.get(i, (g["start_time_seconds"], g["end_time_seconds"])); segs[i] = (min(a, g["start_time_seconds"]), max(b, g["end_time_seconds"]))
            for i, (a, b) in segs.items():
                if i not in stale: continue
                y = tight(x[int(a * 24000): int(b * 24000)])
                if len(y) < 2400: continue
                sc = lively(y) - 3 * max(0, len(y) / 24000 - wins[i] * 1.25)          # a take that still fits after the quarter the mix may speed it up is not marked down
                if i not in best or sc > best[i][0]: best[i] = (sc, y, k)
    for i, key in enumerate(keys):
        if i not in stale: continue
        if i not in best: print("  NO TAKE", key); continue
        sc, y, k = best[i]; who = subs[i]["who"]; out = os.path.join(OUT, f'{who}_d{hashlib.sha1((scene["lines"][i]["voice"] + scene["lines"][i]["say"]).encode()).hexdigest()[:9]}.wav'); write(out, y * min(3.0, 0.7 / max(1e-4, np.abs(y).max())))
        IDX[key] = {"file": os.path.relpath(out, os.path.join(ROOT, "renderer")).replace("\\", "/"), "dur": round(len(y) / 24000, 2), "spoken": scene["lines"][i]["say"], "voice": scene["lines"][i]["voice"], "take": k}
        over = len(y) / 24000 / wins[i]; print(f'  {"OVER" if over > 1.25 else "fast" if over > 1.02 else "ok  "} t{k} {len(y) / 24000:4.1f}s / {wins[i]:4.1f}s  {key}')
    json.dump(IDX, open(IDX_P, "w", encoding="utf8"), indent=1)
