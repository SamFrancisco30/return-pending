r"""Voice auditions for FILE 001: each candidate voice speaks the same two lines of a character (one quiet, one loud).
   python tools/vo_audition_f001.py            -> audio/vo/f001_auditions/<WHO>_<n>_<name>_<a|b>.wav and AUDITION_f001.mp4
The film shows who is speaking and the candidate's number, so a pick is "KNOX 2, FUSE 1 ...". Voices are dry (no radio treatment)."""
import os, sys, subprocess, struct
import numpy as np
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, "audio", "vo", "f001_auditions"); os.makedirs(OUT, exist_ok=True)
CAST = {
 "KNOX": {"lines": ["[low, gravelly, quiet command] Nobody touches them. Cole, confirm. Reyes, cover.", "[shouting over gunfire, fierce] They're coming for us. Open fire!"],
          "voices": [("Jerry B", "TxWZERZ5Hc6h9dGxVmXa"), ("Admiral Action", "GLSWsaquVBsIPLPPRi2s"), ("Adam", "pNInz6obpgDQGcFmaJgB"), ("Brian", "nPczCjzI2devNBz1zQrb")]},
 "FUSE": {"lines": ["[dry, unhurried, tired humor] Four went in. Seven days, and nobody's called.", "[shouting, urgent] More! South passage!"],
          "voices": [("Admiral Action", "GLSWsaquVBsIPLPPRi2s"), ("Harry", "SOYHLrjzK2X1ezoPC6cr"), ("Roger", "CwhRBWXzGAHq8TQ4Fs17"), ("Charlie", "IKne3meq5aSn9XLyUdCD")]},
 "COLE": {"lines": ["[quiet, grim, a medic counting] Two more of ours. That makes three.", "[screaming, panicked] He's got me!"],
          "voices": [("Will", "bIHbv24MWmeRgasZH58o"), ("Liam", "TX3LPaxmHKxFdv7VOQHJ"), ("Daniel", "onwK4e9ZLuTAKqWW03F9"), ("George", "JBFqnCBsd6RMkjVDRZzb")]},
 "DISPATCH": {"lines": ["[calm, cold, precise radio operator] One more thing. A pulse in the deep block, every twenty seconds. [beat] Source unknown.", "[fast, tense, urgent] Pulse out. Cole's in reach."],
          "voices": [("Eryn", "wa4sQVgbDDzUDEzJwch3"), ("Sarah", "EXAVITQu4vr4xnSDxMaL"), ("Alice", "Xb7hH8MSUJpSbSDYk0k2"), ("Matilda", "XrExE9yKIg1WjnnlVkGX")]},
}
def read(p):
    b = open(p, "rb").read(); i = b.find(b"data") + 8; return np.frombuffer(b[i:i + (len(b) - i) // 2 * 2], dtype=np.int16).astype(float) / 32768
def write(p, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    open(p, "wb").write(b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 1, 24000, 48000, 2, 16) + b"data" + struct.pack("<I", len(pcm)) + pcm)
def tight(x):
    loud = np.nonzero(np.abs(x) > 0.02)[0]; return x[max(0, loud[0] - 720): loud[-1] + 2400] if len(loud) else x
CAST = {"FUSE": {"lines": ["[grinning, relaxed, enjoying himself] Four in, none out. My kind of place.", "[eager, delighted, like he was hoping to be asked] I can try a charge.", "[gleeful shout] Fire in the hole! [whooping, shouting over gunfire] More! South passage!"],
   "voices": [("Tony", "ICwKbPHDHAM3eal5tHEZ"), ("Scottish Paisley", "YIn3yKpQSeXNJMF5CIuj"), ("Laz", "V9nqzC5CH3k65H4HrO1D"), ("Edward", "zYcjlYFOd3taleS0gkk3")]}}   # round 3: FUSE as the one who enjoys it; voices straight from the shared library
STAB = "0.0"; TAKES = 2                                   # stability 0 = eleven_v3 "creative", which is what the approved FILE 01 voices used; 0.5 came out flat
def score(x):                                             # how much a take moves: pitch spread (semitones) + half the loudness spread (dB), as in tools/voice_takes.py
    win, hop = 960, 240; f0 = []; lv = []
    for a in range(0, len(x) - win, hop):
        w = x[a:a + win] * np.hanning(win); r = np.sqrt((w ** 2).mean())
        if r < 0.01: continue
        lv.append(20 * np.log10(r)); ac = np.correlate(w, w, "full")[win - 1:]; k = 60 + np.argmax(ac[60:342])
        if ac[k] > 0.35 * ac[0]: f0.append(24000 / k)
    f0 = np.array(f0); st = 12 * np.log2(f0 / np.median(f0)) if len(f0) > 5 else np.zeros(1)
    return float(st.std()) + 0.5 * (float(np.std(lv)) if lv else 0)
jobs = [(who, n + 1, name, vid, "abc"[k] + str(t), text) for who, c in CAST.items() for n, (name, vid) in enumerate(c["voices"]) for k, text in enumerate(c["lines"]) for t in range(TAKES)]
def make(j):
    who, n, name, vid, k, text = j; out = os.path.join(OUT, f"{who}_{n}_{name.replace(' ', '')}_r3{k}.wav")
    if not os.path.exists(out):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "eleven.py"), "tts", vid, out, text, STAB], capture_output=True, text=True)
        if not os.path.exists(out): return j, None, (r.stdout + r.stderr)[-300:]
        x = tight(read(out)); write(out, x * min(4.0, 0.7 / max(1e-4, np.abs(x).max())))
    return j, out, None
done = {}
with ThreadPoolExecutor(max_workers=2) as ex:
    for j, out, err in ex.map(make, jobs):
        print("FAILED" if err else "ok", j[0], j[1], j[2], j[4], err or f"{len(read(out)) / 24000:.1f}s", flush=True)
        if out:
            key = (j[0], j[1], j[4][0]); sc = score(read(out)); print("   score", round(sc, 2))
            if key not in done or sc > done[key][1]: done[key] = (out, sc)
done = {k: v[0] for k, v in done.items()}
ff = subprocess.run(["node", "-e", "console.log(require('ffmpeg-static'))"], cwd=os.path.join(ROOT, "renderer"), capture_output=True, text=True).stdout.strip()
segs = []; gap = np.zeros(int(24000 * 0.5))
for who, c in CAST.items():
    for n, (name, vid) in enumerate(c["voices"]):
        parts = [read(done[(who, n + 1, k)]) for k in "abc" if (who, n + 1, k) in done]
        if not parts: continue
        x = np.concatenate([gap] + sum(([p, gap] for p in parts), []) + [gap]); wav = os.path.join(OUT, f"_seg_{who}_{n + 1}.wav"); write(wav, x); seg = wav[:-4] + ".mp4"
        txt = f"drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='{who} {n + 1}':fontcolor=white:fontsize=120:x=(w-text_w)/2:y=200,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='{name}':fontcolor=0x9fb4c0:fontsize=48:x=(w-text_w)/2:y=380"
        r = subprocess.run([ff, "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"color=c=0x0b1218:s=1280x720:r=10:d={len(x) / 24000:.2f}", "-i", wav, "-vf", txt, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", seg], capture_output=True, text=True)
        if r.returncode: sys.exit(r.stderr[-1500:])
        segs.append(seg); os.remove(wav)
lst = os.path.join(OUT, "_list.txt"); open(lst, "w").write("".join(f"file '{s.replace(chr(92), '/')}'\n" for s in segs)); film = os.path.join(OUT, "AUDITION_FUSE_r3.mp4")
r = subprocess.run([ff, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", film], capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr[-1500:])
for s in segs: os.remove(s)
os.remove(lst); print("audition film:", film)
