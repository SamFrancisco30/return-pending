"""Panel-over-SRS demo: composites the two approved comic-panel masters onto v4 SRS frames.

Two modes for an A/B: inset (as written in SCRIPT_V5_CHAIN.md section 4.4) and full screen.
Spec: SCRIPT_V5_CHAIN.md section 4.4 (inset ~42% frame height, tail to the viewer's dot,
SRS dimmed to ~60% underneath, hard cut in with one paper-white frame, hard cut out).
Outputs stills and RGBA overlays in this folder; the clip is assembled with ffmpeg afterwards.
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
W, H = 1920, 1080
PAPER = (237, 230, 214)
INK = (17, 17, 17)
GOLD = (217, 162, 58)
CYAN_TEXT = (15, 34, 38)
DIM = 0.40                      # SRS keeps ~60% brightness under a panel
PANEL_H = int(H * 0.42)
MARGIN = int(H * 0.015)         # paper border ~1.5% of frame height


def find_coeffs(dst, src):
    """Perspective coefficients mapping output quad dst -> input rect src (PIL convention)."""
    m = []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        m.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    a = np.array(m, dtype=float)
    b = np.array(src, dtype=float).reshape(8)
    return np.linalg.solve(a, b).tolist()


def band_screen(art):
    """Paste the Field Band readout (white dot + KNOX 3 M) onto the blank cyan screen of panel B."""
    sw, sh = 360, 170
    scr = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    d = ImageDraw.Draw(scr)
    font = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 44)
    d.ellipse((150, 22, 186, 58), fill=(255, 255, 255, 255), outline=CYAN_TEXT, width=4)
    d.text((sw // 2, 112), "KNOX 3 M", fill=CYAN_TEXT, font=font, anchor="mm")
    quad = [(1172, 1784), (1360, 1808), (1406, 1922), (1250, 1908)]   # TL TR BR BL on the master
    coeffs = find_coeffs(quad, [(0, 0), (sw, 0), (sw, sh), (0, sh)])
    warped = scr.transform(art.size, Image.PERSPECTIVE, coeffs, Image.BICUBIC)
    art.alpha_composite(warped)
    return art


def gold_specks(art, line, n, seed):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(art)
    (x0, y0), (x1, y1) = line
    for i in range(n):
        t = (i + 0.5) / n + rnd.uniform(-0.05, 0.05)
        x = x0 + (x1 - x0) * t + rnd.uniform(-60, 60)
        y = y0 + (y1 - y0) * t + rnd.uniform(-40, 40)
        r = rnd.uniform(4, 7)
        d.ellipse((x - r, y - r, x + r, y + r), fill=GOLD + (255,))
    return art


def framed(art, tilt=0.0, spore=False, panel_h=PANEL_H):
    """Scale art to panel height, add paper margin + ink line; spore panels get a gold margin,
    a doubled wobbly line and a tilt."""
    inner_h = panel_h - 2 * MARGIN
    art = art.resize((int(art.width * inner_h / art.height), inner_h), Image.LANCZOS)
    pw, ph = art.width + 2 * MARGIN, panel_h
    margin_col = tuple(int(p * 0.7 + g * 0.3) for p, g in zip(PAPER, GOLD)) if spore else PAPER
    pad = 12
    card = Image.new("RGBA", (pw + 2 * pad, ph + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    d.rectangle((pad, pad, pad + pw - 1, pad + ph - 1), fill=margin_col + (255,))
    card.alpha_composite(art, (pad + MARGIN, pad + MARGIN))
    if spore:
        rnd = random.Random(7)
        for off in (0, 4):
            pts = []
            corners = [(pad, pad), (pad + pw, pad), (pad + pw, pad + ph), (pad, pad + ph), (pad, pad)]
            for (ax, ay), (bx, by) in zip(corners, corners[1:]):
                for k in range(24):
                    t = k / 24
                    pts.append((ax + (bx - ax) * t + rnd.uniform(-2.5, 2.5) + off,
                                ay + (by - ay) * t + rnd.uniform(-2.5, 2.5) - off))
            pts.append(pts[0])
            d.line(pts, fill=INK + (255,), width=3 if off == 0 else 2)
    else:
        d.rectangle((pad, pad, pad + pw - 1, pad + ph - 1), outline=INK + (255,), width=4)
    if tilt:
        card = card.rotate(tilt, resample=Image.BICUBIC, expand=True)
    return card


def tail(base_pts, tip):
    return [base_pts[0], tip, base_pts[1]]


def overlay(card, pos, tip, side):
    """Full-frame RGBA overlay: dim layer + tail + panel. Also returns the paper-white flash version."""
    x, y = pos
    cw, ch = card.size
    cx, cy = x + cw / 2, y + ch / 2
    if side == "right":            # tail leaves the panel's right edge
        base = [(x + cw - 30, cy + ch * 0.18), (x + cw - 30, cy + ch * 0.36)]
    else:                          # tail leaves the panel's top edge
        base = [(cx + cw * 0.22, y + 30), (cx + cw * 0.36, y + 30)]
    out = []
    for flash in (False, True):
        ov = Image.new("RGBA", (W, H), (0, 0, 0, int(255 * DIM)))
        d = ImageDraw.Draw(ov)
        tri = tail(base, tip)
        d.polygon(tri, fill=PAPER + (255,), outline=INK + (255,))
        d.line([tri[0], tri[1], tri[2]], fill=INK + (255,), width=4)
        if flash:
            mask = card.split()[3]
            white = Image.new("RGBA", card.size, PAPER + (255,))
            white.putalpha(mask)
            ov.alpha_composite(white, (x, y))
        else:
            ov.alpha_composite(card, (x, y))
        out.append(ov)
    return out


def full_screen(card, viewer, spore):
    """Mode B: the panel takes over the whole frame on a dark page; a caption box names whose eyes."""
    rnd = np.random.default_rng(5)
    base = np.array((20, 20, 20))                        # dark page: no brightness jump from the night SRS
    grain = (rnd.normal(0, 4, (H, W, 1)) + base).clip(0, 255).astype("uint8")
    page = Image.fromarray(grain, "RGB").convert("RGBA")
    if spore:   # gold haze creeps in from the page edges when the viewer is dosed
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        a = (np.clip((r - 0.55) / 0.6, 0, 1) * 90).astype("uint8")
        haze = np.dstack([np.full((H, W), c, "uint8") for c in GOLD] + [a])
        page.alpha_composite(Image.fromarray(haze, "RGBA"))
    x, y = (W - card.width) // 2, (H - card.height) // 2
    flash = page.copy()
    white = Image.new("RGBA", card.size, PAPER + (255,))
    white.putalpha(card.split()[3])
    flash.alpha_composite(white, (x, y))                 # one paper-white frame in the panel's shape
    page.alpha_composite(card, (x, y))
    d = ImageDraw.Draw(page)
    font = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 30)
    bx, by = x + 34, y + 30
    tw = d.textlength(viewer, font=font)
    d.rectangle((bx, by, bx + tw + 28, by + 46), fill=INK + (255,))
    d.text((bx + 14, by + 23), viewer, fill=PAPER, font=font, anchor="lm")
    return page, flash


def main():
    a = Image.open(os.path.join(ROOT, "concepts/panel_test2_A_wall_gpt2.png")).convert("RGBA")
    a = a.crop((10, 10, a.width - 10, a.height - 10))            # drop the model's own thin border
    a = gold_specks(a, [(1640, 260), (1880, 640)], 6, seed=3)
    b = Image.open(os.path.join(ROOT, "concepts/panel_test3_B_knox_gpt2.png")).convert("RGBA")
    b = band_screen(b)

    jobs = {
        # name: (art, srs frame, inset pos, viewer dot, tail side, tilt, spore, viewer)
        "B_reyes_sees_knox": (b, "srs_3_06.png", (150, 130), (722, 552), "right", 6.0, True, "REYES"),
        "A_trophy_wall": (a, "srs_4_30.png", (110, 470), (818, 372), "top", 0.0, False, "HOUND"),
    }
    for name, (art, srs, pos, tip, side, tilt, spore, viewer) in jobs.items():
        # mode A: inset over the SRS
        card = framed(art, tilt=tilt, spore=spore)
        ov, flash = overlay(card, pos, tip, side)
        ov.save(os.path.join(HERE, f"inset_{name}.png"))
        flash.save(os.path.join(HERE, f"inset_{name}_flash.png"))
        frame = Image.open(os.path.join(HERE, srs)).convert("RGBA")
        frame.alpha_composite(ov)
        frame.convert("RGB").save(os.path.join(HERE, f"still_inset_{name}.png"))
        # mode B: full screen
        big = framed(art, tilt=tilt, spore=spore, panel_h=int(H * 0.86))
        page, pflash = full_screen(big, viewer, spore)
        page.convert("RGB").save(os.path.join(HERE, f"full_{name}.png"))
        pflash.convert("RGB").save(os.path.join(HERE, f"full_{name}_flash.png"))
        page.convert("RGB").save(os.path.join(HERE, f"still_full_{name}.png"))
        print(name, card.size, big.size)

if __name__ == "__main__":
    main()
