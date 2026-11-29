r"""Voices every line of FILE 001 with ElevenLabs (eleven_v3). One file per (speaker, line), kept and reused: a line is only made
again when its words or its direction change.
   python tools/vo_f001.py            make whatever is missing, print what each line cost and how long it runs
   python tools/vo_f001.py --list     only list the lines, their windows and whether they have a voice yet
   python tools/vo_f001.py --redo "Knox!"    make that line again (a new take replaces the old one)
Lines come from the built timelines (episodes/file_001_deathrow/timeline_<part>.json, key "subtitles").
Casting and performance directions are in episodes/file_001_deathrow/vo_direction.json:
   {"voices": {"KNOX": "<voice id>", ...}, "stability": {"KNOX": 0.5, ...}, "lines": {"KNOX|Stack on me.": "[low, steady] Stack on me."}}
A line with no direction is spoken as written. Output: audio/vo/f001/<WHO>_<hash>.wav (24 kHz mono, silence trimmed) and index.json,
which engine_spike/render_act.py reads to put the voices into the mix (it also fits a take that runs past its window)."""
import json, os, sys, hashlib, subprocess, struct
import numpy as np
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.path.join(ROOT, "episodes", "file_001_deathrow"); OUT = os.path.join(ROOT, "audio", "vo", "f001")
PARTS = ["card", "act1", "act2", "act3", "act4", "act5", "replay", "report"]
D = json.load(open(os.path.join(EP, "vo_direction.json"), encoding="utf8")); os.makedirs(OUT, exist_ok=True)
IDX_P = os.path.join(OUT, "index.json"); IDX = json.load(open(IDX_P, encoding="utf8")) if os.path.exists(IDX_P) else {}
def lines():
    seen = {}
    for part in PARTS:
        p = os.path.join(EP, f"timeline_{part}.json")
        if not os.path.exists(p): continue
        subs = sorted(json.load(open(p, encoding="utf8")).get("subtitles", []), key=lambda s: s["from"])
        for i, s in enumerate(subs):
            nxt = subs[i + 1]["from"] if i + 1 < len(subs) else s["to"] + 1.5
            key = f'{s["who"]}|{s["text"]}'; seen.setdefault(key, {"who": s["who"], "text": s["text"], "at": []})["at"].append((part, round(s["from"], 2), round(min(nxt - s["from"] - 0.12, s["to"] - s["from"] + 0.9), 2)))
    return seen
def read(p):
    b = open(p, "rb").read(); i = b.find(b"data") + 8; return np.frombuffer(b[i:i + (len(b) - i) // 2 * 2], dtype=np.int16).astype(float) / 32768
def write(p, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    open(p, "wb").write(b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 24000, 48000, 2, 16) + b"data" + struct.pack("<I", len(pcm)) + pcm)
def tight(x):                                             # drop the silence before and after, keep a breath of room
    loud = np.nonzero(np.abs(x) > 0.02)[0]
    return x[max(0, loud[0] - 720): loud[-1] + 2400] if len(loud) else x
def lively(x):                                            # pitch spread (semitones) + half the loudness spread (dB): a proxy for "not flat"
    win, hop = 960, 240; f0 = []; lv = []
    for a in range(0, len(x) - win, hop):
        w = x[a:a + win] * np.hanning(win); r = np.sqrt((w ** 2).mean())
        if r < 0.01: continue
        lv.append(20 * np.log10(r)); ac = np.correlate(w, w, "full")[win - 1:]; k = 60 + np.argmax(ac[60:342])
        if ac[k] > 0.35 * ac[0]: f0.append(24000 / k)
    f0 = np.array(f0); st = 12 * np.log2(f0 / np.median(f0)) if len(f0) > 5 else np.zeros(1)
    return float(st.std()) + 0.5 * (float(np.std(lv)) if lv else 0)
def make(item):
    key, L = item; who = L["who"]; text = D.get("lines", {}).get(key, L["text"]); vid = D["voices"].get(who)
    if not vid: return key, None, f"no voice cast for {who}"
    stab = D.get("stability", {}).get(who, 0.5); K = D.get("takes", {}).get(who, 1); win = min(a[2] for a in L["at"])
    h = hashlib.sha1(f"{vid}|{text}{'' if stab == 0.5 else '|' + str(stab)}".encode()).hexdigest()[:10]; out = os.path.join(OUT, f"{who}_{h}.wav")
    if not os.path.exists(out) or key in REDO:                # several takes where the cast asks for them: the one that moves most and still fits is kept
        best = None
        for k in range(K):
            tmp = out[:-4] + f"_t{k}.wav"
            r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "eleven.py"), "tts", vid, tmp, text, str(stab)], capture_output=True, text=True)
            if not os.path.exists(tmp): continue
            x = tight(read(tmp)); os.remove(tmp); sc = lively(x) - 3 * max(0, len(x) / 24000 - win)
            if best is None or sc > best[0]: best = (sc, x)
        if best is None: return key, None, (r.stdout + r.stderr)[-300:]
        write(out, best[1])
    return key, {"file": os.path.relpath(out, os.path.join(ROOT, "renderer")).replace("\\", "/"), "dur": round(len(read(out)) / 24000, 2), "spoken": text}, None
L = lines(); REDO = set()
if "--redo" in sys.argv: want = sys.argv[sys.argv.index("--redo") + 1]; REDO = {k for k in L if k.split("|", 1)[1] == want or k == want}
if "--list" in sys.argv:
    for k, v in L.items(): print(("ok  " if k in IDX else "--  ") + f'{v["at"][0][0]:6} {v["at"][0][1]:6.2f} win {v["at"][0][2]:4.1f}  {v["who"]:8} {v["text"]}')
    sys.exit()
todo = list(L.items()); bad = 0
with ThreadPoolExecutor(max_workers=2) as ex:              # the account allows two requests at a time
    for key, rec, err in ex.map(make, todo):
        if err: print("FAILED", key, "::", err); bad += 1; continue
        IDX[key] = rec; win = min(a[2] for a in L[key]["at"]); over = rec["dur"] - win
        print(f'{"LONG" if over > 0.05 else "ok  "} {rec["dur"]:4.1f}s / {win:4.1f}s  {key}')
json.dump({k: v for k, v in IDX.items() if k in L}, open(IDX_P, "w", encoding="utf8"), indent=1)
print(len(L), "lines,", bad, "failed,", sum(1 for k in L if k in IDX and IDX[k]["dur"] > min(a[2] for a in L[k]["at"]) + 0.05), "run past their window")
