r"""Cuts the lines of FILE 001 out of their whole-scene takes again, without making any new audio.
   python tools/vo_recut_f001.py
Why: the times ElevenLabs gives for where one speaker stops and the next starts are often a few tenths of a second off, so a line cut on
them carries the start of the next person's words, or loses the end of its own. Here each take is first heard word by word
(py -3.12 tools/hear.py audio/vo/f001_dialogue/act*_t*.wav), the heard words are laid against the script, and each cut falls in the quietest
moment between one line's last word and the next line's first. A line whose words are not all in its take moves to the take that has them.
Each index entry remembers its take ("src"), its place in it ("i") and the words heard in it ("heard")."""
import json, os, glob, hashlib, struct, re, difflib
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.path.join(ROOT, "episodes", "file_001_deathrow"); OUT = os.path.join(ROOT, "audio", "vo", "f001"); DLG = os.path.join(ROOT, "audio", "vo", "f001_dialogue")
IDX_P = os.path.join(OUT, "index.json"); IDX = json.load(open(IDX_P, encoding="utf8")); SR = 24000
def read(p):
    b = open(p, "rb").read(); i = b.find(b"data") + 8; return np.frombuffer(b[i:i + (len(b) - i) // 2 * 2], dtype=np.int16).astype(float) / 32768
def write(p, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    open(p, "wb").write(b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, SR, SR * 2, 2, 16) + b"data" + struct.pack("<I", len(pcm)) + pcm)
def tight(x):
    loud = np.nonzero(np.abs(x) > 0.02)[0]; return x[max(0, loud[0] - 720): loud[-1] + 2400] if len(loud) else x
def toks(say):
    return [w for w in re.sub(r"[^a-z0-9' ]", " ", re.sub(r"\[[^\]]*\]", " ", say).lower().replace("-", " ")).split() if w.strip("'")]
NUM = {"20": "twenty", "16": "sixteen", "8": "eight", "5": "five", "4": "four", "9": "nine", "3": "three", "2": "two", "1": "one"}
def same(a, b):
    a, b = NUM.get(a, a), NUM.get(b, b); return 1.0 if a == b else difflib.SequenceMatcher(None, a, b).ratio()
def line_of_words(lines, ws):
    """which line each heard word belongs to: the script's words and the heard words laid side by side (global alignment)"""
    exp = [(t, i) for i, l in enumerate(lines) for t in toks(l["say"])]; got = [(toks(w["w"]) or [""])[0] for w in ws]; n, m = len(exp), len(got)
    S = np.zeros((n + 1, m + 1)); S[:, 0] = -0.6 * np.arange(n + 1); S[0, :] = -0.6 * np.arange(m + 1); B = np.zeros((n + 1, m + 1), dtype=int)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            c = (S[i - 1, j - 1] + 2 * same(exp[i - 1][0], got[j - 1]) - 1, S[i - 1, j] - 0.6, S[i, j - 1] - 0.6); B[i, j] = int(np.argmax(c)); S[i, j] = max(c)
    own = [None] * m; hit = {}; i, j = n, m
    while i > 0 and j > 0:
        if B[i, j] == 0:
            own[j - 1] = exp[i - 1][1]; hit[i - 1] = same(exp[i - 1][0], got[j - 1]); i -= 1; j -= 1
        elif B[i, j] == 1: i -= 1
        else: j -= 1
    for j in range(m):                                               # a heard word with no place in the script goes with the word before it
        if own[j] is None: own[j] = own[j - 1] if j and own[j - 1] is not None else next((o for o in own[j:] if o is not None), 0)
    for j in range(1, m): own[j] = max(own[j], own[j - 1])
    said = {i: sum(hit.get(k, 0) > 0.6 for k, (t, li) in enumerate(exp) if li == i) / max(1, sum(li == i for t, li in exp)) for i in range(len(lines))}
    return own, said
def cut_take(stem, lines):
    """{line index: (audio, share of its words that were heard, the words heard)}; cuts fall in the quietest moment between one line's last word and the next one's first"""
    x = read(stem + ".wav"); ws = json.load(open(stem + ".words.json", encoding="utf8")); own, said = line_of_words(lines, ws); hop = 120; win = 720
    e = np.array([np.sqrt((x[k:k + win] ** 2).mean()) for k in range(0, max(1, len(x) - win), hop)]); have = sorted(set(own)); edge = {have[0]: 0.0}; end = {}
    api = {}
    for g in json.load(open(stem + ".json", encoding="utf8"))["voice_segments"]: api[g["dialogue_input_index"]] = min(api.get(g["dialogue_input_index"], 1e9), g["start_time_seconds"])
    for a, b in zip(have, have[1:]):
        ea = max(w["b"] for w, o in zip(ws, own) if o == a); fb = next(w for w, o in zip(ws, own) if o == b); sb = fb["a"]
        if fb["b"] - fb["a"] > 0.6: sb = max(sb, fb["b"] - 0.35)       # a first word given a long time: its start was stuck to the word before, the pause is inside it
        if sb - ea < 0.12: mid = (ea + sb) / 2; ea, sb = mid - 0.1, mid + 0.1
        lo, hi = max(0, int(ea * SR / hop)), min(len(e) - 1, int(sb * SR / hop)); thr = min(0.03, max(0.01, 2 * e[lo:hi + 1].min())); runs = []; q = lo
        while q <= hi:
            if e[q] < thr:
                r = q
                while r + 1 <= hi and e[r + 1] < thr: r += 1
                runs.append((q, r)); q = r + 1
            else: q += 1
        runs = [r for r in runs if (r[1] - r[0]) * hop / SR >= 0.06] or [(lo + int(np.argmin(e[lo:hi + 1])),) * 2]
        want = api.get(b, (ea + sb) / 2) * SR / hop                  # several pauses to choose from (a word the listener missed sits between them): the one nearest the time the voice service gave
        q, r = min(runs, key=lambda r: (max(0, r[0] - want, want - r[1]), r[0] - r[1])); edge[b] = end[a] = ((q + r) / 2 * hop + win / 2) / SR
    end[have[-1]] = len(x) / SR
    return {i: (tight(x[int(edge[i] * SR): int(end[i] * SR)]), said[i], " ".join(w["w"] for w, o in zip(ws, own) if o == i)) for i in have}
if __name__ == "__main__":
    # every take, and the lines it was made from
    scenes = {}
    for sp in glob.glob(os.path.join(DLG, "act*.scene.json")):
        sc = json.load(open(sp, encoding="utf8")); h = hashlib.sha1(json.dumps(sc, sort_keys=True).encode()).hexdigest()[:8]; act = os.path.basename(sp).split(".")[0].split("_")[0]
        if glob.glob(os.path.join(DLG, f"{act}_{h}_t*.wav")): scenes[f"{act}_{h}"] = sc["lines"]
    known = {os.path.basename(p).rsplit("_t", 1)[0] for p in glob.glob(os.path.join(DLG, "act*_t*.wav")) if "grab" not in p}
    def inner(ls, cur):                                              # the lines a part-take was made for: not the neighbour either side that was only there to be played off
        return [l for j, l in enumerate(ls) if not ((j == 0 and l["say"] != cur[0]["say"]) or (j == len(ls) - 1 and l["say"] != cur[-1]["say"]))]
    CUR = {os.path.basename(p).split(".")[0]: json.load(open(p, encoding="utf8"))["lines"] for p in glob.glob(os.path.join(DLG, "act?.scene.json"))}
    OLD = set(known - set(scenes))
    for name in sorted(known - set(scenes)):                         # a whole-act take made before lines were added to its act: its lines are the act's lines that are in no later take
        act = name.split("_")[0]; cur = json.load(open(os.path.join(DLG, f"{act}.scene.json"), encoding="utf8"))["lines"]; later = {l["say"] for n, ls in scenes.items() if n.startswith(act + "_") and len(ls) < len(cur) for l in inner(ls, cur)}
        n = len({g["dialogue_input_index"] for g in json.load(open(os.path.join(DLG, name + "_t0.json"), encoding="utf8"))["voice_segments"]})
        for drop in (later, set()):
            ls = [l for l in cur if l["say"] not in drop]
            if len(ls) == n: scenes[name] = ls; break
        else:
            if not os.path.exists(os.path.join(DLG, name + ".lines.json")): print("cannot tell which lines", name, "holds (", n, "segments ); skipped")
    CACHE = {}
    for lp in glob.glob(os.path.join(DLG, "act*.lines.json")):         # what a take holds, written down once it is known (the acts' line lists change later; a take does not)
        scenes.setdefault(os.path.basename(lp)[:-11], json.load(open(lp, encoding="utf8")))
    for name, ls in scenes.items():
        lp = os.path.join(DLG, name + ".lines.json")
        if not os.path.exists(lp): json.dump([{"who": l.get("who"), "say": l["say"]} for l in ls], open(lp, "w", encoding="utf8"), indent=0)
    order = sorted(scenes, key=lambda n: -len(scenes[n])); done = 0; moved = 0
    for key, rec in IDX.items():
        if "_d" not in os.path.basename(rec["file"]): continue      # a line made on its own, not cut from a scene
        if "src" not in rec:
            for name in order:
                i = next((i for i, l in enumerate(scenes[name]) if l["say"] == rec.get("spoken") and l.get("voice", rec.get("voice")) == rec.get("voice", l.get("voice"))), None)
                act = name.split("_")[0]; part = len(scenes[name]) < len(CUR[act]) and name not in OLD
                if i is not None and not (part and scenes[name][i] not in inner(scenes[name], CUR[act])) and not (name in OLD and any(l["say"] == rec.get("spoken") for n2 in order if n2 != name and n2.startswith(act + "_") for l in inner(scenes[n2], CUR[act]))): rec["src"] = f'{name}_t{rec.get("take", 0)}'; rec["i"] = i; break
        if "src" not in rec: print("no take found for", key); continue
        name = rec["src"].rsplit("_t", 1)[0]; cuts = {}
        for wav in sorted(glob.glob(os.path.join(DLG, name + "_t*.wav"))):
            st = wav[:-4]; CACHE[st] = CACHE.get(st) or cut_take(st, scenes[name]); c = CACHE[st].get(rec["i"])
            if c is not None and len(c[0]) >= 2400: cuts[os.path.basename(st)] = c
        if not cuts: print("nothing cut for", key); continue
        use = rec["src"] if rec["src"] in cuts else max(cuts, key=lambda k: cuts[k][1])
        best = max(cuts, key=lambda k: cuts[k][1])
        if cuts[best][1] > cuts[use][1] + 0.01: print(f'  take changed {use} -> {best}: heard "{cuts[use][2]}" for {key}'); use = best
        y, said, heard = cuts[use]; rec["src"] = use; rec["take"] = int(use.rsplit("_t", 1)[1]); rec["heard"] = heard
        if said < 0.99: print(f'  CHECK {said:.2f} heard "{heard}" for {key}')
        out = os.path.join(ROOT, "renderer", rec["file"]); old = rec["dur"]; write(out, y * min(3.0, 0.7 / max(1e-4, np.abs(y).max()))); rec["dur"] = round(len(y) / SR, 2); done += 1
        for f in glob.glob(out[:-4] + "_x*.wav") + glob.glob(out[:-4] + "_c*.wav"): os.remove(f)
        if abs(rec["dur"] - old) > 0.15: moved += 1; print(f'  {old:4.1f} -> {rec["dur"]:4.1f} s  {key}')
    json.dump(IDX, open(IDX_P, "w", encoding="utf8"), indent=1); print(done, "lines cut again,", moved, "changed length by more than 0.15 s")
