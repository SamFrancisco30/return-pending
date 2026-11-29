r"""Voices every line of Anomaly Travel Co. episode 1 (Skunk Ape) with ElevenLabs (eleven_v3). One file per (speaker, line), kept and
reused: a line is only made again when its words, its direction, its voice or its stability change. Copy of tools/vo_f001.py.
Run it with Python 3.12 so each new take is heard (local Whisper, tools/hear.py) as soon as it is made:
   py -3.12 tools/vo_ep01.py                  make whatever is missing, hear it, print words-per-second and whether the words came out right
   py -3.12 tools/vo_ep01.py --list           only list the lines and whether they have a voice yet
   py -3.12 tools/vo_ep01.py --redo "Him."    make that line again (text, or "WHO|text"; a new take replaces the old one)
   py -3.12 tools/vo_ep01.py --fix            make again every line whose heard words do not match (at most 2 redos per line, counted in index.json)
   py -3.12 tools/vo_ep01.py --check          hear every take again and list the ones whose words do not match
   py -3.12 tools/vo_ep01.py --audition HOUND voice the role's audition line with each candidate -> audio/vo/ep01_skunk/audition/
Lines come from episodes/ep01_skunk/lines.json (key "WHO|text", the same strings the timelines use as subtitles).
Casting and performance directions are in episodes/ep01_skunk/vo_direction.json:
   {"voices": {"KNOX": "<voice id>", ...}, "stability": {...}, "takes": {...}, "lines": {"KNOX|Masks. Now.": "[firm, calm] Masks. Now."},
    "audition": {"HOUND": {"line": "HOUND|...", "candidates": [["Pyle", "<voice id>"], ...]}}}
A line with no direction is spoken as written. Output: audio/vo/ep01_skunk/<WHO>_<hash>.wav (24 kHz mono, silence trimmed) and index.json
in the format of audio/vo/f001/index.json ("file" relative to renderer/, "dur", "spoken", "heard"), which engine_spike/render_act.py reads.
When the chosen voice's audition clip has exactly the final direction and stability, it is reused as the take (no second payment)."""
import json, os, re, sys, hashlib, subprocess, struct, time, threading
import numpy as np
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.path.join(ROOT, "episodes", "ep01_skunk"); OUT = os.path.join(ROOT, "audio", "vo", "ep01_skunk")
AUD = os.path.join(OUT, "audition"); os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(EP, "vo_direction.json"), encoding="utf8"))
IDX_P = os.path.join(OUT, "index.json"); IDX = json.load(open(IDX_P, encoding="utf8")) if os.path.exists(IDX_P) else {}
COST_P = os.path.join(OUT, "credits.jsonl")
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import hear       # needs faster-whisper (Python 3.12)
    import faster_whisper  # noqa: F401
except Exception: hear = None
def lines():
    seen = {}
    for i, L in enumerate(json.load(open(os.path.join(EP, "lines.json"), encoding="utf8"))["lines"]):
        seen.setdefault(f'{L["who"]}|{L["text"]}', {"who": L["who"], "text": L["text"], "part": L["part"], "i": i})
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
NUM = {"0719": "zero seven one nine", "84": "eighty four", "140": "one forty", "400": "four hundred", "30": "thirty", "25": "twenty five", "2": "two", "3": "three", "4": "four", "5": "five"}
SPELL = {"metres": "meters", "metre": "meter", "tv": "television"}
FILL = {"ha", "hah", "haha", "heh", "hm", "hmm", "mm", "uh", "um", "ah", "oh"}  # laughs and breaths the tags ask for
SAME = {"knocks": "knox", "than": "then"}                 # words Whisper cannot tell apart by sound
def toks(s):
    s = re.sub(r"\[[^\]]*\]", " ", s).lower().replace("-", " ").replace("—", " ")
    s = re.sub(r"\$(\d+)", lambda m: m.group(1) + " dollars", s).replace("'", "")   # "Tag's" and "tags" sound the same
    out = []
    for w in re.sub(r"[^a-z0-9 ]", " ", s).split():
        w = SPELL.get(w, w); w = SAME.get(w, w)
        if not w or w in FILL: continue
        out += NUM.get(w, w).split()
    return out
HEAR_LOCK = threading.Lock()                              # one Whisper model, used by one thread at a time
def heard(p):
    if hear is None: return None, None
    with HEAR_LOCK: ws = hear.words(p, again=True); os.remove(p[:-4] + ".words.json")
    return " ".join(w["w"] for w in ws), ws
def judge(key, p):                                        # (words right?, heard text, words per second over the spoken span)
    txt, ws = heard(p)
    if txt is None: return None, None, None
    want = toks(key.split("|", 1)[1]); got = toks(txt); ok = "".join(want) == "".join(got)   # "waterside" = "water side"
    span = (ws[-1]["b"] - ws[0]["a"]) if ws else 0; wps = round(len(want) / span, 2) if span > 0.3 else None
    return ok, txt, wps
def tts(vid, out, text, stab):                            # one request, waiting and retrying when the account's two request slots are busy
    for attempt in range(6):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "eleven.py"), "tts", vid, out, text, str(stab)], capture_output=True, text=True)
        if os.path.exists(out):
            try: c = int(json.loads(r.stdout.strip().splitlines()[-1]).get("credits") or 0)
            except Exception: c = 0
            open(COST_P, "a", encoding="utf8").write(json.dumps({"t": time.strftime("%H:%M:%S"), "file": os.path.basename(out), "chars": len(text), "credits": c}) + "\n")
            return True, ""
        msg = (r.stdout + r.stderr)[-300:]
        if "concurrent" not in msg and "429" not in msg and "timed out" not in msg: return False, msg
        time.sleep(8 + 6 * attempt)
    return False, msg
def setting(who):
    return D["voices"].get(who), D.get("stability", {}).get(who, 0.5), D.get("takes", {}).get(who, 1)
def fname(who, vid, text, stab):
    h = hashlib.sha1(f"{vid}|{text}{'' if stab == 0.5 else '|' + str(stab)}".encode()).hexdigest()[:10]
    return os.path.join(OUT, f"{who.replace(' ', '_')}_{h}.wav")
def make(item):
    key, L = item; who = L["who"]; text = D.get("lines", {}).get(key, L["text"]); vid, stab, K = setting(who)
    if not vid: return key, None, f"no voice cast for {who}"
    out = fname(who, vid, text, stab); old = IDX.get(key, {}); redo = key in REDO
    rec = {"file": os.path.relpath(out, os.path.join(ROOT, "renderer")).replace("\\", "/"), "spoken": text, "part": L["part"], "i": L["i"],
           "redos": old.get("redos", 0) + (1 if redo and os.path.exists(out) else 0)}
    if not os.path.exists(out) or redo:
        a = audition_clip(who, vid, text, stab)
        if a and not redo: write(out, read(a))         # the audition already spoke this exact line in this voice
        else:
            best = None
            if redo and os.path.exists(out):            # the take we have stays in the running: a redo only replaces it with a better one
                ok0, h0, w0 = judge(key, out); x0 = read(out); best = ((1 if ok0 else 0), lively(x0), x0, h0, w0)
            for k in range(K):
                tmp = out[:-4] + f"_t{k}.wav"; ok, err = tts(vid, tmp, text, stab)
                if not ok: continue
                x = tight(read(tmp)); write(tmp, x); okw, h, wps = judge(key, tmp); os.remove(tmp)
                cand = ((1 if okw else 0), lively(x), x, h, wps)
                if best is None or cand[:2] > best[:2]: best = cand
            if best is None: return key, None, err
            write(out, best[2])
    ok, h, wps = judge(key, out) if (hear is not None) else (None, old.get("heard"), old.get("wps"))
    rec.update({"dur": round(len(read(out)) / 24000, 2), "heard": h, "words_ok": ok, "wps": wps})
    return key, rec, None
def audition_clip(who, vid, text, stab):
    a = D.get("audition", {}).get(who)
    if not a or D.get("lines", {}).get(a["line"]) != text or a.get("stability", stab) != stab: return None
    for n, (name, cvid) in enumerate(a["candidates"]):
        p = os.path.join(AUD, f"{who.replace(' ', '_')}_{n + 1}_{name.replace(' ', '')}.wav")
        if cvid == vid and os.path.exists(p): return p
    return None
def audition(who):
    a = D["audition"][who]; text = D["lines"].get(a["line"], a["line"].split("|", 1)[1]); stab = a.get("stability", D.get("stability", {}).get(who, 0.5)); os.makedirs(AUD, exist_ok=True)
    for n, (name, vid) in enumerate(a["candidates"]):
        p = os.path.join(AUD, f"{who.replace(' ', '_')}_{n + 1}_{name.replace(' ', '')}.wav")
        if not os.path.exists(p):
            ok, err = tts(vid, p, text, stab)
            if not ok: print("FAILED", who, name, err); continue
            write(p, tight(read(p)))
        okw, h, wps = judge(a["line"], p)
        print(f'{who} {n + 1} {name:22} {len(read(p)) / 24000:4.1f}s  {wps} w/s  {"ok " if okw else "?? "} heard "{h}"')
L = lines(); REDO = set()
if "--audition" in sys.argv: audition(sys.argv[sys.argv.index("--audition") + 1]); sys.exit()
if "--redo" in sys.argv: want = sys.argv[sys.argv.index("--redo") + 1]; REDO = {k for k in L if k.split("|", 1)[1] == want or k == want}
if "--fix" in sys.argv: REDO = {k for k, v in IDX.items() if k in L and v.get("words_ok") is False and v.get("redos", 0) < 2}
if "--list" in sys.argv:
    for k, v in L.items(): print(("ok  " if k in IDX else "--  ") + f'{v["part"]:5} {v["who"]:9} {v["text"]}')
    sys.exit()
if "--check" in sys.argv:
    bad = 0
    for k, rec in IDX.items():
        ok, h, wps = judge(k, os.path.join(ROOT, "renderer", rec["file"])); rec.update({"heard": h, "words_ok": ok, "wps": wps}); bad += not ok
        if not ok or "--all" in sys.argv: print(f'{"ok " if ok else "?? "} {rec["dur"]:4.1f}s {wps} w/s  want "{k}"  heard "{h}"')
    json.dump(IDX, open(IDX_P, "w", encoding="utf8"), indent=1); print(bad, "of", len(IDX), "lines to look at"); sys.exit()
if hear is None: print("note: run with py -3.12 so the takes are heard; words are not checked this run")
todo = [it for it in L.items() if it[0] not in IDX or it[0] in REDO or not os.path.exists(os.path.join(ROOT, "renderer", IDX[it[0]]["file"]))] if "--all" not in sys.argv else list(L.items())
bad = 0
with ThreadPoolExecutor(max_workers=2) as ex:              # the account allows two requests at a time
    for key, rec, err in ex.map(make, todo):
        if err: print("FAILED", key, "::", err); bad += 1; continue
        IDX[key] = rec
        print(f'{"ok " if rec["words_ok"] else "?? "} {rec["dur"]:4.1f}s {rec["wps"]} w/s  {key}   heard "{rec["heard"]}"', flush=True)
        json.dump({k: v for k, v in sorted(IDX.items(), key=lambda kv: kv[1].get("i", 0)) if k in L}, open(IDX_P, "w", encoding="utf8"), indent=1)
json.dump({k: v for k, v in sorted(IDX.items(), key=lambda kv: kv[1].get("i", 0)) if k in L}, open(IDX_P, "w", encoding="utf8"), indent=1)
spent = sum(json.loads(l)["credits"] for l in open(COST_P, encoding="utf8")) if os.path.exists(COST_P) else 0
print(len(L), "lines,", sum(1 for k in L if k in IDX), "voiced,", bad, "failed,", sum(1 for k in L if IDX.get(k, {}).get("words_ok") is False), "with doubtful words; credits so far", spent)
