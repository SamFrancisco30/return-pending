"""Branded segments: the sound logo and one mixed stereo track per segment.
   python tools/ep01_brand_audio.py audio/sfx/ep01/brand/cues.json      (episode 1)
   python tools/ep01_brand_audio.py audio/sfx/f001/brand/cues.json      (DEATH ROW, ep01_segments.ts --ep f001)
The cue list is written by renderer/src/ep01_segments.ts (it owns the timeline), so picture and sound share one set of times.
Out: audio/sfx/ep01/sound_logo.wav (reused every episode), audio/sfx/ep01/brand/sound_logo_muted.wav,
     seg_<name>.wav beside the cue list (48 kHz stereo, exact segment length).
Serious episodes (DEATH ROW) use no sound logo: cues "pad" (a quiet synthesised low chord, ducked like the music), "tone" (one soft low
struck tone), "file" (a sample from the repo, e.g. sea ambience, levelled to rms_db) and "vo" (an announcer line, levelled to peak_db).
The sound logo is synthesised here (no credits): three ascending vibraphone notes C5 F5 A5, then a soft bell "ding" on F6.
Generated with ElevenLabs (2026-11-29): brand/ad_music.wav, notify.wav, pen_strike.wav, card_whoosh.wav. Reused: f001/typing.wav,
f01/stamp.wav, ep01/fieldband_beep.wav and ep01/tripband_chime.wav (made by the episode sound pass)."""
import json, os, sys, wave
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX = os.path.join(ROOT, "audio", "sfx")
EP = os.path.join(SFX, "ep01"); BR = os.path.join(EP, "brand")


def load(p):
    with wave.open(p) as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64).reshape(-1, ch) / 32768
    if ch == 1: x = np.repeat(x, 2, axis=1)
    if sr != SR:
        t = np.arange(0, len(x), sr / SR)
        x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
    return x


def save(p, x):
    with wave.open(p, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).round().astype("<i2").tobytes())


def db(v): return 20 * np.log10(max(float(v), 1e-9))
def peak_to(x, dbfs): return x * (10 ** (dbfs / 20) / max(np.abs(x).max(), 1e-9))
def pan(m, p=0.0):   # equal-power, p in -1..1
    a = (p + 1) * np.pi / 4
    return np.stack([m * np.cos(a), m * np.sin(a)], 1)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = np.zeros(x.shape[1:])
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y


def comb(x, d, g):
    y = x.copy()
    for k in range(d, len(x), d): y[k:k + d] += g * y[k - d:k][:len(y[k:k + d])]
    return y


def allpass(x, d, g):
    y = np.zeros_like(x)
    for k in range(0, len(x), d):   # block form: y = -g*x + x[n-d] + g*y[n-d]
        xs, n = x[k:k + d], len(x[k:k + d])
        xd = x[k - d:k][:n] if k >= d else np.zeros(n)
        yd = y[k - d:k][:n] if k >= d else np.zeros(n)
        y[k:k + n] = -g * xs + xd + g * yd
    return y


def reverb(st, wet=0.18):   # small bright room, decorrelated per channel (Schroeder)
    out = st.copy()
    for c, ds in enumerate(([1427, 1693, 1867, 2053], [1491, 1747, 1931, 2111])):
        m = st[:, c]
        r = sum(comb(m, d, 0.80) for d in ds) / 4
        r = allpass(allpass(r, 241, 0.6), 83, 0.6)
        out[:, c] = m + wet * r
    return out


def mallet(f, dur=1.9, bright=1.0):   # vibraphone-like bar: fundamental + 4th and 10th partial, motor tremolo
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.75)
    x += 0.22 * bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.10)
    x += 0.05 * bright * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t / 0.02)
    return x * (1 - np.exp(-t / 0.0015)) * (1 + 0.10 * np.sin(2 * np.pi * 5.5 * t))


def bell(f, dur=2.6):   # soft struck bell: inharmonic partials, the high ones die fast
    t = np.arange(int(dur * SR)) / SR
    parts = [(1.0, 1.0, 1.4), (2.0, 0.30, 0.9), (2.76, 0.22, 0.55), (5.40, 0.07, 0.18), (8.93, 0.025, 0.07)]
    x = sum(a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t / d) for r, a, d in parts)
    return x * (1 - np.exp(-t / 0.004))


def place(dst, src, t, g=1.0):
    i = int(round(t * SR)); n = min(len(src), len(dst) - i)
    if n > 0: dst[i:i + n] += src[:n] * g


C5, F5, A5, C6, D5, G5, F6 = 523.25, 698.46, 880.0, 1046.5, 587.33, 783.99, 1396.91


def sound_logo():
    n = int(2.9 * SR); m = np.zeros((n, 2))
    for i, (f, p) in enumerate([(C5, -0.25), (F5, 0.0), (A5, 0.25)]): place(m, pan(mallet(f), p), i * 0.14, 0.55)
    place(m, pan(bell(F6), 0.0), 0.50, 0.38)
    place(m, pan(mallet(F5, 2.2, 0.4), 0.0), 0.50, 0.22)   # warm octave under the ding
    m = reverb(m, 0.2)
    fo = int(0.25 * SR); m[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return peak_to(m, -3.0)


def compress(x, thr_db=-24, ratio=3.0, att=0.003, rel=0.12):
    a_att, a_rel = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    lvl = np.abs(x).max(1); env = np.zeros(len(x)); e = 0.0
    for i, v in enumerate(lvl):
        e = a_att * e + (1 - a_att) * v if v > e else a_rel * e + (1 - a_rel) * v; env[i] = e
    thr = 10 ** (thr_db / 20); g = np.ones(len(x)); over = env > thr
    g[over] = (env[over] / thr) ** (1 / ratio - 1)
    return x * g[:, None]


def ramp_env(n, keys):   # keys: [(t, gain_db)] piecewise-linear in dB
    t = np.arange(n) / SR; ts, gs = zip(*keys)
    return 10 ** (np.interp(t, ts, gs) / 20)


def music_bed(c, n):
    x = compress(load(os.path.join(BR, "ad_music.wav")), -22, 3.0)
    body = x[int(0.2 * SR):int(6.0 * SR)]
    x = x * 10 ** (c.get("rms_db", -26) / 20) / np.sqrt((body ** 2).mean())   # music body at ~-26 dBFS RMS before ducking
    keys = [(0, -40), (0.12, 0)]
    for a, b in c["duck"]: keys += [(a - 0.15, 0), (a, -5), (b, -5), (b + 0.2, 0)]
    fa, fb = c["fade"]; keys += [(fa, 0), (fb, -60)]
    keys.sort()
    y = np.zeros((n, 2)); m = min(n, len(x)); y[:m] = x[:m] * ramp_env(m, keys)[:, None]
    return y


def pad(c, n):   # slow low chord: detuned sine pairs, soft swell; levelled to rms_db, ducked and faded like the music bed
    t = np.arange(n) / SR; x = np.zeros((n, 2))
    for i, f in enumerate(c.get("notes", [73.42, 110.0, 146.83, 174.61])):
        a = 1 / np.sqrt(i + 1)
        for k, (d, p) in enumerate(((0.9985, -0.5), (1.0015, 0.5))):
            v = np.sin(2 * np.pi * f * d * t + i + k) * (1 + 0.08 * np.sin(2 * np.pi * (0.11 + 0.03 * i) * t + k))
            x += pan(v * a, p)
    x = x * 10 ** (c.get("rms_db", -32) / 20) / np.sqrt((x ** 2).mean())
    keys = [(0, -60), (c.get("attack", 1.2), 0)]
    for a, b in c.get("duck", []): keys += [(a - 0.15, 0), (a, c.get("duck_db", -8)), (b, c.get("duck_db", -8)), (b + 0.3, 0)]
    if "fade" in c: fa, fb = c["fade"]; keys += [(fa, 0), (fb, -60)]
    keys.sort()
    return x * ramp_env(n, keys)[:, None]


def low_tone(f, dur=3.5):   # one soft struck low tone, no brightness: the serious-episode stand-in for the sound logo
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 1.4) + 0.35 * np.sin(2 * np.pi * 2 * f * t + 1) * np.exp(-t / 0.7) + 0.08 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.3)
    x *= (1 - np.exp(-t / 0.01))
    return reverb(pan(x, 0.0), 0.25)


def main(cues_path):
    cues = json.load(open(cues_path, encoding="utf8"))
    os.makedirs(BR, exist_ok=True); OUTD = os.path.dirname(os.path.abspath(cues_path))
    logo = sound_logo(); save(os.path.join(EP, "sound_logo.wav"), logo)
    muted = peak_to(lowpass(lowpass(logo, 1100), 1100), -12.0); save(os.path.join(BR, "sound_logo_muted.wav"), muted)
    smp = {
        "typing": load(os.path.join(SFX, "f001", "typing.wav")), "stamp": load(os.path.join(SFX, "f01", "stamp.wav")),
        "whoosh": peak_to(load(os.path.join(BR, "card_whoosh.wav")), -10), "pen": load(os.path.join(BR, "pen_strike.wav")),
        "notify": peak_to(load(os.path.join(BR, "notify.wav")), -4), "fb_beep": load(os.path.join(EP, "fieldband_beep.wav")),
        "trip_chime": load(os.path.join(EP, "tripband_chime.wav")), "logo": logo, "logo_muted": muted,
    }
    for name, seg in cues.items():
        n = int(round(seg["dur"] * SR)); mix = np.zeros((n, 2))
        for c in seg["cues"]:
            s, t, g = c["s"], c["t"], c.get("g", 1.0)
            if s == "music": mix += music_bed(c, n); continue
            if s == "pad": mix += pad(c, n) * g; continue
            if s in ("file", "vo"):
                src = load(os.path.join(ROOT, c["f"]))
                if s == "vo": src = peak_to(src, c.get("peak_db", -3.0))
                else:
                    src = src * 10 ** (c.get("rms_db", -40) / 20) / max(np.sqrt((src ** 2).mean()), 1e-9)
                    keys = [(0, -60), (c.get("attack", 0.8), 0)]
                    if "fade" in c: fa, fb = c["fade"]; keys += [(fa - t, 0), (fb - t, -60)]
                    src = src * ramp_env(len(src), sorted(keys))[:, None]
                place(mix, src, t, g); continue
            if s == "tone": place(mix, low_tone(c["f"], c.get("dur", 3.5)), t, g); continue
            if s == "note":
                src = pan(mallet(c["f"], 1.6, c.get("bright", 1.0)), c.get("p", 0.0))
                if c.get("bell"): src = src + pan(bell(c["f"] * 2, 1.6), 0) * 0.35
                src = reverb(src, 0.15)
            elif s == "typing":
                L = int(c["len"] * SR); off = int(c.get("off", 0.0) * SR) % (len(smp["typing"]) - L)
                src = smp["typing"][off:off + L].copy(); fd = min(int(0.03 * SR), L // 3)
                src[:fd] *= np.linspace(0, 1, fd)[:, None]; src[-fd:] *= np.linspace(1, 0, fd)[:, None]
            else:
                src = smp[s]
            if "p" in c and s != "note": src = src * np.array([np.cos((c["p"] + 1) * np.pi / 4), np.sin((c["p"] + 1) * np.pi / 4)]) * np.sqrt(2)
            place(mix, src, t, g)
        pk = np.abs(mix).max()
        if pk > 10 ** (-1 / 20): mix *= 10 ** (-1 / 20) / pk
        fo = int(0.01 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
        save(os.path.join(OUTD, f"seg_{name}.wav"), mix)
        print(f"seg_{name}.wav {n / SR:.2f}s peak {db(np.abs(mix).max()):.1f} dBFS rms {db(np.sqrt((mix ** 2).mean())):.1f} dBFS")
    print(f"sound_logo.wav {len(logo) / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(BR, "cues.json"))
