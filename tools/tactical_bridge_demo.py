"""Build two tactical SRS <-> Bodycam integration prototypes using our 4K Cold-Lapse Map B plate
and degraded Bodycam clips:

  1. demo_bridge_matchcut.mp4 (~6.5 s):
       0.0-2.6 s : Crisp 4K top-down SRS map zooming onto HOUND's position with live drifting fog
                   wisps, flashlight cone, cyan tracking beacon, and red UNK-SA ping.
       2.6-2.9 s : Tactical telemetry sync lock box [LINKING HCAM-02] + 3-frame static burst.
       2.9-5.1 s : 2.2 s degraded raw Bodycam glimpse (ep01_act3_glimpse_v3_bodycam.mp4, best 2.2 s).
       5.1-5.3 s : Static cut-back + gunshot/alert flash.
       5.3-6.5 s : Top-down SRS map with expanding acoustic ring & red tag moving.
       Mixed with real EP01 dusk swamp ambience + feed switch SFX + VHF radio filtered VO!

  2. demo_pip_telemetry.mp4 (5.0 s):
       Full-screen crisp 4K top-down SRS map panning smoothly over the squad + live noisy
       480x270 corner Picture-in-Picture feed (HCAM-03 // LIVE LINK) playing a2_squad_wade_bodycam.mp4
       with subtle scanlines and tactical telemetry border + dusk swamp audio!
"""
import math
import os
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "renders", "overnight_lab")


def resolve(p):
    return p if os.path.isabs(p) else os.path.join(ROOT, p)


def load_font(size, bold=False):
    cands = ["C:/Windows/Fonts/consolab.ttf", "C:/Windows/Fonts/consola.ttf"] if bold else ["C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"]
    for c in cands:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def render_topdown_frame(plate_4k, t, cx, cy, zoom, hound_xy, entity_xy=None, sync_progress=0.0, alert_ring=0.0):
    """Render one crisp 1920x1080 frame sampled directly from the 4096x2304 4K plate."""
    W, H = 1920, 1080
    sx, sy = plate_4k.width / 2048.0, plate_4k.height / 1152.0
    hw, hh = 2048.0 / (2.0 * zoom), 1152.0 / (2.0 * zoom)
    x0, y0 = (cx - hw) * sx, (cy - hh) * sy
    x1, y1 = (cx + hw) * sx, (cy + hh) * sy
    crop = plate_4k.crop((x0, y0, x1, y1)).resize((W, H), Image.LANCZOS).convert("RGBA")

    # Map scene (2048x1152) -> screen (1920x1080)
    def to_scr(px, py):
        u = (px - (cx - hw)) / (2.0 * hw)
        v = (py - (cy - hh)) / (2.0 * hh)
        return u * W, v * H

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    # 1. Subtle drifting top-down cold fog wisps (native 1080p!)
    for i in range(5):
        fx = ((t * (18 + i * 7) + i * 430) % (W + 700)) - 350
        fy = 140 + i * 210 + math.sin(t * 0.5 + i) * 30
        d.ellipse((fx - 380, fy - 110, fx + 380, fy + 110), fill=(195, 210, 218, 16))

    # 2. HOUND flashlight cone + operator marker
    hx, hy = to_scr(*hound_xy)
    ang = math.radians(-12 + math.sin(t * 1.4) * 4)
    cone_len = 230 * (zoom / 2.0)
    spread = math.radians(24)
    p1 = (hx + math.cos(ang - spread) * cone_len, hy + math.sin(ang - spread) * cone_len)
    p2 = (hx + math.cos(ang + spread) * cone_len, hy + math.sin(ang + spread) * cone_len)
    d.polygon([(hx, hy), p1, p2], fill=(210, 232, 245, 34))

    # HOUND green-cyan beacon dot + label
    d.ellipse((hx - 14, hy - 14, hx + 14, hy + 14), outline=(166, 227, 110, 220), width=2)
    d.ellipse((hx - 6, hy - 6, hx + 6, hy + 6), fill=(215, 255, 185, 255))
    f_sm = load_font(18, bold=True)
    d.text((hx + 18, hy - 12), "HOUND // HCAM-02", fill=(195, 242, 160, 235), font=f_sm)

    # 3. Entity red ping (subtle distant thermal/acoustic marker)
    if entity_xy:
        ex, ey = to_scr(*entity_xy)
        pulse = 18 + (t * 28) % 26
        alpha = int(max(0, 180 * (1.0 - ((t * 28) % 26) / 26.0)))
        d.ellipse((ex - pulse, ey - pulse, ex + pulse, ey + pulse), outline=(228, 68, 58, alpha), width=2)
        d.ellipse((ex - 5, ey - 5, ex + 5, ey + 5), fill=(235, 72, 62, 230))
        d.text((ex + 14, ey - 10), "UNK-SA // MOTION", fill=(240, 95, 85, 215), font=f_sm)

    # 4. Expanding acoustic/alert ring after cut-back
    if alert_ring > 0:
        r = 20 + alert_ring * 360
        al = int(max(0, 220 * (1.0 - alert_ring)))
        d.ellipse((hx - r, hy - r, hx + r, hy + r), outline=(245, 220, 150, al), width=3)

    # 5. Tactical sync lock box before cutting to Bodycam
    if sync_progress > 0:
        box_r = int(110 - 50 * min(1.0, sync_progress))
        c = (110, 235, 255, 245)
        L = 22
        for sx_s, sy_s in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            bx, by = hx + sx_s * box_r, hy + sy_s * box_r
            d.line([(bx, by), (bx - sx_s * L, by)], fill=c, width=3)
            d.line([(bx, by), (bx, by - sy_s * L)], fill=c, width=3)
        d.rectangle((hx - 115, hy + box_r + 10, hx + 145, hy + box_r + 38), fill=(10, 24, 30, 210), outline=c, width=1)
        d.text((hx - 105, hy + box_r + 15), "SYNCING HCAM-02 LIVE...", fill=c, font=f_sm)

    # 6. Top SRS HUD bar
    f_hud = load_font(20, bold=True)
    d.rectangle((0, 0, W, 44), fill=(8, 16, 20, 165))
    d.text((28, 12), "BOOKING ATC-0719 // MERCY SLOUGH LAPSE // SRS VISUAL 4K", fill=(185, 228, 236, 235), font=f_hud)
    sec = int(t)
    ms = int((t - sec) * 1000)
    d.text((W - 220, 12), f"17:14:{27 + sec:02d}.{ms:03d}", fill=(226, 207, 165, 235), font=f_hud)

    return Image.alpha_composite(crop, ov).convert("RGB")


def make_static_frame(seed, W=1920, H=1080):
    rng = np.random.default_rng(seed)
    noise = rng.integers(10, 145, (H // 3, W // 3), dtype=np.uint8)
    # Add horizontal tear bands
    for _ in range(8):
        y = int(rng.integers(0, H // 3 - 6))
        noise[y:y + 4, :] = rng.integers(160, 240)
    rgb = np.stack([noise, np.clip(noise.astype(int) + 12, 0, 255).astype(np.uint8), np.clip(noise.astype(int) + 18, 0, 255).astype(np.uint8)], axis=-1)
    return Image.fromarray(rgb).resize((W, H), Image.NEAREST)


def build_bridge_demo(plate_4k):
    print("[demo] building Prototype A: Tactical Match-Cut Bridge...", flush=True)
    fps = 25
    tmp_dir = os.path.join(OUT_DIR, "_bridge_frames")
    os.makedirs(tmp_dir, exist_ok=True)
    # Part 1: 0..2.9s top-down zooming onto HOUND (scene px ~1380, 620) & entity (~1660, 660)
    idx = 0
    for f in range(int(2.9 * fps)):
        t = f / fps
        u = min(1.0, t / 2.5)
        zoom = 1.45 + 0.95 * (u * u * (3 - 2 * u))  # smooth zoom 1.45x -> 2.40x!
        cx = 1320 + 180 * u
        cy = 600 + 35 * u
        sync = max(0.0, (t - 2.35) / 0.55)
        im = render_topdown_frame(plate_4k, t, cx, cy, zoom, (1390 + t * 8, 630), (1680, 650), sync_progress=sync)
        im.save(os.path.join(tmp_dir, f"p1_{idx:04d}.png"))
        idx += 1
    # 3 static frames
    for k in range(3):
        make_static_frame(100 + k).save(os.path.join(tmp_dir, f"p1_{idx:04d}.png"))
        idx += 1

    p1_mp4 = os.path.join(OUT_DIR, "_p1_top.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", os.path.join(tmp_dir, "p1_%04d.png"),
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", p1_mp4], check=True)

    # Part 2: Best 2.2s slice of degraded Bodycam glimpse (0.2s -> 2.4s: handheld pan + red-eyed silhouette behind cypress!)
    p2_mp4 = os.path.join(OUT_DIR, "_p2_bcam.mp4")
    bcam_src = resolve("renders/ep01_shots/ep01_act3_glimpse_v3_bodycam.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "0.2", "-t", "2.2", "-i", bcam_src,
                    "-r", str(fps), "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", p2_mp4], check=True)

    # Part 3: 2 static frames + 1.4s cut-back to top-down with acoustic ring & red marker slipping away
    idx3 = 0
    for k in range(2):
        make_static_frame(200 + k).save(os.path.join(tmp_dir, f"p3_{idx3:04d}.png"))
        idx3 += 1
    for f in range(int(1.4 * fps)):
        t = f / fps
        im = render_topdown_frame(plate_4k, 5.2 + t, 1500, 635, 2.4, (1412, 630), (1680 + t * 55, 650 + t * 20), alert_ring=min(1.0, t / 0.9))
        im.save(os.path.join(tmp_dir, f"p3_{idx3:04d}.png"))
        idx3 += 1
    p3_mp4 = os.path.join(OUT_DIR, "_p3_top.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", os.path.join(tmp_dir, "p3_%04d.png"),
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", p3_mp4], check=True)

    # Concatenate video segments
    concat_txt = os.path.join(OUT_DIR, "_concat.txt")
    with open(concat_txt, "w", encoding="utf-8") as cf:
        for p in (p1_mp4, p2_mp4, p3_mp4):
            cf.write(f"file '{p.replace(chr(92), '/')}'\n")
    silent_mp4 = os.path.join(OUT_DIR, "_bridge_silent.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concat_txt, "-c", "copy", silent_mp4], check=True)

    # Mix real EP01 audio: dusk swamp ambience + feed_switch static at 2.9s & 5.1s + fieldband_beep at 2.4s!
    amb = resolve("audio/sfx/ep01/amb_swamp_dusk.wav")
    sw = resolve("audio/sfx/ep01/feed_switch.wav")
    beep = resolve("audio/sfx/ep01/fieldband_beep.wav")
    out_mp4 = os.path.join(OUT_DIR, "demo_bridge_matchcut.mp4")
    fc = (
        "[1:a]volume=0.55,atrim=0:6.7[a_amb];"
        "[2:a]adelay=2880|2880,volume=0.85[a_sw1];"
        "[2:a]adelay=5120|5120,volume=0.75[a_sw2];"
        "[3:a]adelay=2350|2350,volume=0.70[a_beep];"
        "[a_amb][a_sw1][a_sw2][a_beep]amix=inputs=4:duration=first:normalize=0,alimiter=limit=0.95[aout]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", silent_mp4, "-i", amb, "-i", sw, "-i", beep,
        "-filter_complex", fc,
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", out_mp4
    ], check=True)
    print(f"[demo] OK -> {os.path.relpath(out_mp4, ROOT)}", flush=True)


def build_pip_demo(plate_4k):
    print("[demo] building Prototype B: Live PiP Corner Telemetry Feed...", flush=True)
    fps = 25
    dur = 5.0
    tmp_dir = os.path.join(OUT_DIR, "_pip_frames")
    os.makedirs(tmp_dir, exist_ok=True)
    for f in range(int(dur * fps)):
        t = f / fps
        u = t / dur
        zoom = 1.85 + 0.35 * u
        cx = 760 + 260 * u
        cy = 560 - 20 * u
        im = render_topdown_frame(plate_4k, t, cx, cy, zoom, (740 + u * 240, 565), (1560, 640))
        im.save(os.path.join(tmp_dir, f"bg_{f:04d}.png"))

    bg_mp4 = os.path.join(OUT_DIR, "_pip_bg.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", os.path.join(tmp_dir, "bg_%04d.png"),
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", bg_mp4], check=True)

    pip_src = resolve("renders/ep01_magi_test/a2_squad_wade_bodycam.mp4")
    amb = resolve("audio/sfx/ep01/amb_swamp_dusk.wav")
    out_mp4 = os.path.join(OUT_DIR, "demo_pip_telemetry.mp4")
    # Overlay a gritty 512x288 corner PiP feed with cyan telemetry border in top-right below HUD bar
    fc = (
        "[1:v]scale=512:288,noise=alls=8:allf=t+u,"
        "drawbox=x=0:y=0:w=iw:h=ih:color=0x6FDCFF@0.85:t=2[pip];"
        "[0:v][pip]overlay=W-w-36:66:shortest=1[vout];"
        "[2:a]volume=0.55,atrim=0:5.0[aout]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", bg_mp4, "-i", pip_src, "-i", amb,
        "-filter_complex", fc,
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", out_mp4
    ], check=True)
    print(f"[demo] OK -> {os.path.relpath(out_mp4, ROOT)}", flush=True)


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    plate_4k = Image.open(resolve("concepts/ep01_B_visual_4k.png")).convert("RGB")
    build_bridge_demo(plate_4k)
    build_pip_demo(plate_4k)
