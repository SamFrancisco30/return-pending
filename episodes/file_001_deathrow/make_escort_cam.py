r"""Client "escort cam" look for a raw image-to-video clip: consumer chest camera, not a helmet cam.

   python episodes/file_001_deathrow/make_escort_cam.py <raw.mp4> <out.mp4> [--clock HH:MM:SS.cc] [--clock-at SECS] [--label TEXT] [--poster SECS]

What it adds, all after generation:
  - breathing sway (slow vertical bob, slight roll) on top of whatever the clip already does;
  - auto-exposure that lags behind the scene and overshoots (hunts) when the picture goes from the lit wall to the dark hall;
  - rolling-shutter skew proportional to the measured horizontal pan, plus a faint high-frequency jello;
  - softer, lower-resolution picture (720p rescaled), sensor noise that grows with the exposure gain, cold grade, light vignette;
  - consumer HUD: top-left label, top-right blinking red dot + REC + running timecode (HH:MM:SS.cc, the overhead HUD's format).
--clock is the time the HUD shows at clip second --clock-at (default 0). --poster also writes <out>.png from that clip second.
Output: 1920x1080, 30 fps, H.264 yuv420p, no audio. Needs numpy + Pillow (the default `python`).
"""
import argparse, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FF = os.path.join(ROOT, "renderer", "node_modules", "ffmpeg-static", "ffmpeg.exe")
W, H, FPS = 1920, 1080, 30

ap = argparse.ArgumentParser()
ap.add_argument("raw"); ap.add_argument("out")
ap.add_argument("--clock", default="02:20:48.50"); ap.add_argument("--clock-at", type=float, default=0.0)
ap.add_argument("--label", default="ESCORT CAM // D. COLE")
ap.add_argument("--poster", type=float, default=None)
ap.add_argument("--start", type=float, default=0.0, help="trim: first clip second kept")
ap.add_argument("--dur", type=float, default=None, help="trim: seconds kept")
a = ap.parse_args()

# ---------- read all frames (a 576p working size keeps it soft, like a small consumer sensor) ----------
SW, SH = 1024, 576
trim = (["-ss", str(a.start)] if a.start else []) + (["-t", str(a.dur)] if a.dur else [])
raw = subprocess.run([FF, "-loglevel", "error", *trim, "-i", a.raw, "-vf", f"fps={FPS},scale={SW}:{SH}:flags=bicubic",
                      "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW, 3)
N = len(frames)
print("frames", N, f"({N / FPS:.2f} s)")

# ---------- measured horizontal motion (phase correlation on small greyscale) ----------
def small(f):
    g = f[::8, ::8].astype(np.float32).mean(2)
    return (g - g.mean()) * np.hanning(g.shape[0])[:, None] * np.hanning(g.shape[1])[None, :]
def shift(p, q):
    F = np.fft.fft2(p) * np.conj(np.fft.fft2(q)); r = np.fft.ifft2(F / (np.abs(F) + 1e-6)).real
    y, x = np.unravel_index(np.argmax(r), r.shape)
    return (x if x < r.shape[1] / 2 else x - r.shape[1]) * 8.0
smalls = [small(f) for f in frames]
vx = np.array([0.0] + [shift(smalls[i], smalls[i - 1]) for i in range(1, N)])     # px per frame at 1280 wide
vx = np.convolve(vx, np.ones(5) / 5, mode="same")

# ---------- auto exposure: target mid-grey, second-order lag -> it overshoots and settles (hunting) ----------
# centre-weighted metering; the camera wakes up a touch over-exposed and settles, and re-meters (steps down, overshoots)
# once the pan is under way and the hall's light comes into the middle of the frame.
def meter(f):
    g = f[::4, ::4].astype(np.float32).mean(2); h, w = g.shape
    return 0.6 * g[h // 4:3 * h // 4, w // 4:3 * w // 4].mean() + 0.4 * g.mean()
lum = np.array([meter(f) for f in frames])
pan = np.cumsum(np.abs(vx)); pan_on = int(np.searchsorted(pan, 0.12 * pan[-1])) if pan[-1] > 20 else N
TARGET = 41.0
gain, vel, gains = None, 0.0, []
for i, L in enumerate(lum):
    want = np.clip(TARGET / max(L, 1.0), 0.6, 1.6) * (0.86 if i >= pan_on else 1.0)
    if gain is None: gain = want * 1.2
    acc = 10.0 * (want - gain) - 2.6 * vel                                        # under-damped spring: it hunts
    vel += acc / FPS; gain += vel / FPS
    gains.append(gain)
gains = np.array(gains)
print("pan starts", round(pan_on / FPS, 2), "s")

# ---------- HUD ----------
font_dir = r"C:\Windows\Fonts"
f_lab = ImageFont.truetype(os.path.join(font_dir, "segoeuib.ttf"), 30)
f_tc = ImageFont.truetype(os.path.join(font_dir, "segoeuib.ttf"), 30)
h0, m0, s0 = a.clock.split(":"); base = int(h0) * 3600 + int(m0) * 60 + float(s0) - a.clock_at
def clock(t):
    tot = base + t; cs = int(round((tot % 1) * 100)) % 100
    return f"{int(tot // 3600):02d}:{int(tot % 3600 // 60):02d}:{int(tot % 60):02d}.{cs:02d}"
def hud(img, t):
    d = ImageDraw.Draw(img)
    def txt(xy, s, f):
        for ox, oy in ((2, 2), (1, 1)): d.text((xy[0] + ox, xy[1] + oy), s, font=f, fill=(0, 0, 0, 150))
        d.text(xy, s, font=f, fill=(245, 245, 240, 235))
    txt((52, 40), a.label, f_lab)
    tc = clock(t); tw = d.textlength(tc, font=f_tc); rw = d.textlength("REC", font=f_tc)
    x = W - 52 - tw; txt((x, 40), tc, f_tc)
    x2 = x - 22 - rw; txt((x2, 40), "REC", f_tc)
    k = 0.75 + 0.25 * np.cos(t * np.pi * 2)                                         # the red dot pulses (helmet cams blink it)
    cx, cy, r = x2 - 22, 61, 10
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(225, 38, 32, int(255 * k)))

# ---------- per-frame warp: sway + roll + rolling shutter, output 1920x1080 ----------
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
nx, ny = (xs - W / 2) / W, (ys - H / 2) / H
vign = (1 - 0.32 * np.clip((nx ** 2 + ny ** 2) * 2.2 - 0.15, 0, 1))[..., None]
rng = np.random.default_rng(7)
enc = subprocess.Popen([FF, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", a.out],
                       stdin=subprocess.PIPE)
poster_i = None if a.poster is None else int(round(a.poster * FPS))
Z = 1.045                                                                          # crop-in so the sway never shows an edge
for i, f in enumerate(frames):
    t = i / FPS
    dy = 7.0 * np.sin(2 * np.pi * 0.27 * t + 0.6) + 2.0 * np.sin(2 * np.pi * 0.83 * t)
    dx = 3.0 * np.sin(2 * np.pi * 0.19 * t + 1.3) + 1.2 * np.sin(2 * np.pi * 1.1 * t)
    rot = np.deg2rad(0.35 * np.sin(2 * np.pi * 0.23 * t + 0.4))
    skew = vx[i] * (W / SW) * 0.55                                                 # rows read out later lag the pan
    jello = 1.6 * np.sin(2 * np.pi * (ys / H * 1.7 + t * 11.0)) * (0.4 + min(1.0, abs(vx[i]) / 6))
    X = xs - W / 2 - dx; Y = ys - H / 2 - dy
    sx = (np.cos(rot) * X + np.sin(rot) * Y) / Z + W / 2 + skew * (ys / H - 0.5) + jello
    sy = (-np.sin(rot) * X + np.cos(rot) * Y) / Z + H / 2
    sx = np.clip(sx * (SW / W), 0, SW - 1.001); sy = np.clip(sy * (SH / H), 0, SH - 1.001)
    x0 = sx.astype(np.int32); y0 = sy.astype(np.int32); fx = (sx - x0)[..., None]; fy = (sy - y0)[..., None]
    src = f.astype(np.float32)
    o = (src[y0, x0] * (1 - fx) * (1 - fy) + src[y0, x0 + 1] * fx * (1 - fy)
         + src[y0 + 1, x0] * (1 - fx) * fy + src[y0 + 1, x0 + 1] * fx * fy)
    g = gains[i]
    o = o * g * vign
    o = o * np.array([0.97, 1.0, 1.03], np.float32) + 3.0                          # a little colder, slightly lifted blacks
    grain = rng.normal(0, 3.2, (H // 2, W // 2, 1)) + rng.normal(0, 1.6, (H // 2, W // 2, 3))   # luma + a little chroma noise
    o += np.repeat(np.repeat(grain.astype(np.float32), 2, 0), 2, 1) * (1.0 + 0.8 * max(0.0, g - 0.8))  # coarse sensor noise, not film grain
    img = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))
    hud(img, t)
    if poster_i == i: img.save(os.path.splitext(a.out)[0] + ".png")
    enc.stdin.write(img.tobytes())
enc.stdin.close(); enc.wait()
print("wrote", a.out, "gain range", round(float(gains.min()), 2), round(float(gains.max()), 2), "max |pan| px/f", round(float(np.abs(vx).max()), 1))
