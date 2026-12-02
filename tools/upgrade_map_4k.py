"""Upgrade a 2048x1152 top-down SRS map plate to a razor-sharp 4096x2304 (4K) plate via 2x2 overlapping tile enhancement.

Usage:
  1. Generate a layout-locked cold-Lapse base plate (2048x1152):
       python tools/upgrade_map_4k.py --stage base --layout scene/ep01_B_layout_ref.png --orig concepts/ep01_B_visual.png --out concepts/ep01_B_visual_lapse.png
  2. Enhance 2x2 overlapping quadrants at 2K each and feather-stitch into 4096x2304:
       python tools/upgrade_map_4k.py --stage tile4k --base concepts/ep01_B_visual_lapse.png --out concepts/ep01_B_visual_4k.png
  3. Generate a 2.4x zoom sharpness A/B comparison sheet (1920x1080 crop):
       python tools/upgrade_map_4k.py --stage compare --old concepts/ep01_B_visual.png --new concepts/ep01_B_visual_4k.png --out renders/overnight_lab/mapB_24x_sharpness_ab.jpg
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def resolve(p):
    return p if os.path.isabs(p) else os.path.join(ROOT, p)


def run_apimart_jobs(jobs):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(jobs, tf, ensure_ascii=False, indent=2)
        tmp = tf.name
    try:
        p = subprocess.run([sys.executable, resolve("tools/apimart_gen.py"), tmp], cwd=ROOT)
        if p.returncode != 0:
            sys.exit(f"apimart_gen.py failed with rc={p.returncode}")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def stage_base(layout, orig, out_path):
    name = os.path.splitext(os.path.basename(out_path))[0]
    refs = [layout] + ([orig] if orig and os.path.exists(resolve(orig)) else [])
    prompt = (
        "Strictly top-down 90-degree orthographic aerial reconnaissance photograph of the exact Florida swamp island in Image 1 and Image 2: "
        "EVERY single shoreline edge, mud flat, dark round mud pool, wooden boardwalk on the left, fallen logs, and every single dead cypress tree trunk "
        "MUST stay in the EXACT pixel coordinates of Image 1 and Image 2 (zero layout drift). "
        "Re-light and re-texture the entire scene into our cold, eerie Lapse exclusion-zone atmosphere: "
        "heavy overcast dead-grey twilight sky (NO sunny golden hour, NO warm yellow sunlight, NO bright green park grass), "
        "oil-black mirror swamp water, dark wet mud, muted dead grey-olive marsh grass, bleached pale-grey dead cypress canopies, "
        "soft flat diffused overcast lighting with subtle cool wet specular sheen on the mud and water, ultra-sharp high-altitude reconnaissance clarity. "
        "No people, no boats, no labels, no text, no watermark."
    )
    run_apimart_jobs([{"name": name, "model": "gpt-image-2", "size": "16:9", "resolution": "2k", "refs": refs, "prompt": prompt}])
    gen_path = resolve(os.path.join("concepts", name + ".png"))
    if os.path.abspath(gen_path) != os.path.abspath(resolve(out_path)):
        os.makedirs(os.path.dirname(resolve(out_path)), exist_ok=True)
        Image.open(gen_path).save(resolve(out_path))
    print(f"[base] ready -> {out_path}", flush=True)


def stage_tile4k(base_path, out_path):
    im = Image.open(resolve(base_path)).convert("RGB")
    if im.size != (2048, 1152):
        im = im.resize((2048, 1152), Image.LANCZOS)

    # 2x2 overlapping tiles with 128px overlap in base space (256px overlap in 4K space)
    ov = 64  # half-overlap in base space -> tile size 1088 x 640 (16:9-ish; pad/crop exact 16:9: 1088 x 612!)
    tw, th = 1088, 612  # exact 16:9 ratio! (1088/612 = 16/9)
    # x ranges: [0, 1088] and [960, 2048] -> overlap 128px (960..1088)
    # y ranges: [0, 612]  and [540, 1152] -> overlap 72px  (540..612)
    coords = [
        ("tl", (0, 0, tw, th)),
        ("tr", (2048 - tw, 0, 2048, th)),
        ("bl", (0, 1152 - th, tw, 1152)),
        ("br", (2048 - tw, 1152 - th, 2048, 1152)),
    ]
    tmp_dir = resolve("renders/overnight_lab/_tiles")
    os.makedirs(tmp_dir, exist_ok=True)
    jobs = []
    prefix = os.path.splitext(os.path.basename(out_path))[0]
    for tag, box in coords:
        tile_in = os.path.join(tmp_dir, f"{prefix}_{tag}_in.png")
        im.crop(box).save(tile_in)
        rel_in = os.path.relpath(tile_in, ROOT).replace("\\", "/")
        jobs.append({
            "name": f"{prefix}_{tag}_2k",
            "model": "gpt-image-2",
            "size": "16:9",
            "resolution": "2k",
            "refs": [rel_in],
            "prompt": (
                "Ultra-sharp 4K aerial orthophoto detail enhancement of Image 1 (strict 1:1 pixel-aligned super-resolution): "
                "preserve the EXACT positions, shapes, colors, and flat cold overcast grey lighting of every tree branch, mud bank, shoreline, "
                "water ripple, log, boardwalk plank, and grass clump in Image 1. Do NOT move, add, or remove any object, and do NOT brighten or warm the lighting. "
                "Only sharpen and resolve crisp photorealistic micro-textures: fine cracked wet mud, individual marsh grass blades, crisp dead cypress bark and twigs, "
                "subtle dark water surface ripples, wet timber grain. Pure top-down 90-degree satellite/drone orthophoto sharpness. No text, no watermark."
            ),
        })

    run_apimart_jobs(jobs)

    # Stitch 4 enhanced tiles onto 4096 x 2304 canvas with smooth cosine feather blending in overlap zones
    W4, H4 = 4096, 2304
    acc = np.zeros((H4, W4, 3), dtype=np.float64)
    wsum = np.zeros((H4, W4, 1), dtype=np.float64)

    for tag, (x0, y0, x1, y1) in coords:
        dx0, dy0, dx1, dy1 = x0 * 2, y0 * 2, x1 * 2, y1 * 2
        dw, dh = dx1 - dx0, dy1 - dy0
        tile_out = resolve(os.path.join("concepts", f"{prefix}_{tag}_2k.png"))
        tim = Image.open(tile_out).convert("RGB").resize((dw, dh), Image.LANCZOS)
        arr = np.asarray(tim, dtype=np.float64)

        # Build 2D feather mask (fade only on interior edges that overlap another tile)
        wx = np.ones(dw, dtype=np.float64)
        wy = np.ones(dh, dtype=np.float64)
        ox = (tw * 2 - W4 // 2)  # 256px horizontal overlap
        oy = (th * 2 - H4 // 2)  # 144px vertical overlap
        if x0 > 0:
            wx[:ox] = 0.5 * (1 - np.cos(np.pi * np.linspace(0, 1, ox)))
        if x1 < 2048:
            wx[-ox:] = 0.5 * (1 + np.cos(np.pi * np.linspace(0, 1, ox)))
        if y0 > 0:
            wy[:oy] = 0.5 * (1 - np.cos(np.pi * np.linspace(0, 1, oy)))
        if y1 < 1152:
            wy[-oy:] = 0.5 * (1 + np.cos(np.pi * np.linspace(0, 1, oy)))

        mask = (wy[:, None] * wx[None, :])[:, :, None]
        acc[dy0:dy1, dx0:dx1] += arr * mask
        wsum[dy0:dy1, dx0:dx1] += mask

    stitched = np.clip(acc / np.maximum(wsum, 1e-6), 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(resolve(out_path)), exist_ok=True)
    Image.fromarray(stitched).save(resolve(out_path))
    print(f"[tile4k] stitched 4096x2304 -> {out_path}", flush=True)


def stage_compare(old_path, new_path, out_path):
    # Compare exact 2.4x zoom on the mud pool region (cx=1780, cy=708 in 2048x1152 space)
    im_old = Image.open(resolve(old_path)).convert("RGB")
    im_new = Image.open(resolve(new_path)).convert("RGB")
    zoom = 2.4
    cx, cy = 1620, 680  # right side mud flat + pool + trees in 2048x1152 space
    hw, hh = 2048 / (2 * zoom), 1152 / (2 * zoom)

    def crop_zoom(im):
        sx, sy = im.width / 2048.0, im.height / 1152.0
        box = (int((cx - hw) * sx), int((cy - hh) * sy), int((cx + hw) * sx), int((cy + hh) * sy))
        return im.crop(box).resize((960, 540), Image.LANCZOS)

    c_old = crop_zoom(im_old)
    c_new = crop_zoom(im_new)
    board = Image.new("RGB", (960 * 2 + 36, 540 + 60), (14, 16, 18))
    draw = ImageDraw.Draw(board)
    board.paste(c_old, (12, 48))
    board.paste(c_new, (960 + 24, 48))
    draw.text((16, 16), f"OLD: 2048x1152 Sunny Plate @ {zoom}x Zoom (853x480 upscaled)", fill=(230, 180, 140))
    draw.text((988, 16), f"NEW: 4096x2304 Cold-Lapse 4K Plate @ {zoom}x Zoom (1706x960 native)", fill=(160, 230, 200))
    os.makedirs(os.path.dirname(resolve(out_path)), exist_ok=True)
    board.save(resolve(out_path), quality=94)
    print(f"[compare] saved -> {out_path}", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", choices=("base", "tile4k", "compare"), required=True)
    ap.add_argument("--layout")
    ap.add_argument("--orig")
    ap.add_argument("--base")
    ap.add_argument("--old")
    ap.add_argument("--new")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    if args.stage == "base":
        stage_base(args.layout, args.orig, args.out)
    elif args.stage == "tile4k":
        stage_tile4k(args.base, args.out)
    elif args.stage == "compare":
        stage_compare(args.old, args.new, args.out)


if __name__ == "__main__":
    main()
