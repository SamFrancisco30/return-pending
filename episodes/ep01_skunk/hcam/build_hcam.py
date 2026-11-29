"""Build the four ep01 helmet-cam clips: trim take -> 1920x1080 30fps 3.0 s, clean + HUD, contact sheet."""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FF = r"C:\Sam\renderer\node_modules\ffmpeg-static\ffmpeg.exe"
H = r"C:\Sam\episodes\ep01_skunk\hcam"
import tempfile
TMP = tempfile.mkdtemp(prefix="hcam_hud_")
os.makedirs(TMP, exist_ok=True)
BOLD = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 28)
REG = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 22)

SHOTS = [  # id, take, start s, wearer, cam, timecode, degraded
    ("hcam_booth", "takes/booth_t1.mp4", 1.8, "HOUND", "HCAM-02", (17, 12, 48), False),
    ("hcam_print", "takes/print_t1.mp4", 0.5, "HOUND", "HCAM-02", (17, 13, 31), False),
    ("hcam_spores", "takes/spores_t1.mp4", 0.3, "REYES", "HCAM-03", (17, 15, 25), True),
    ("hcam_wall", "takes/wall_t2.mp4", 0.0, "HOUND", "HCAM-02", (17, 38, 52), False),
]


def hud_png(path, name, cam, tc, degraded):
    W, Hh = 1920, 1080
    txt = Image.new("RGBA", (W, Hh), (0, 0, 0, 0))
    d = ImageDraw.Draw(txt)
    items = [((50, 62), name, BOLD, (246, 240, 230, 255), "ls"),
             ((50, 97), f"{cam}  //  ATC FIELD", REG, (232, 226, 214, 235), "ls"),
             ((1692, 62), "REC", BOLD, (246, 240, 230, 255), "ls"),
             ((1870, 97), "%02d:%02d:%02d" % tc, REG, (246, 240, 230, 255), "rs")]
    if degraded:
        items.append(((50, 1047), "SIGNAL  DEGRADED", REG, (240, 198, 128, 255), "ls"))
    # soft drop shadow
    sh = Image.new("RGBA", (W, Hh), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sh)
    for (x, y), s, f, c, a in items:
        ds.text((x + 2, y + 2), s, font=f, fill=(0, 0, 0, 150), anchor=a)
    ds.ellipse((1668 - 10 + 2, 54 - 10 + 2, 1668 + 10 + 2, 54 + 10 + 2), fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(2.5))
    # faint soft scrim behind each text block so the HUD reads on a bright sky
    sc = Image.new("RGBA", (W, Hh), (0, 0, 0, 0))
    dsc = ImageDraw.Draw(sc)
    blocks = [(36, 34, 350, 108), (1650, 34, 1884, 108)] + ([(36, 1024, 270, 1056)] if degraded else [])
    for b in blocks:
        dsc.rounded_rectangle(b, 14, fill=(0, 0, 0, 70))
    sc = sc.filter(ImageFilter.GaussianBlur(16))
    sh = Image.alpha_composite(sc, sh)
    for (x, y), s, f, c, a in items:
        d.text((x, y), s, font=f, fill=c, anchor=a)
    d.ellipse((1668 - 10, 54 - 10, 1668 + 10, 54 + 10), fill=(226, 52, 42, 255))
    Image.alpha_composite(sh, txt).save(path)


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-2000:]); sys.exit(1)


ONLY = set(sys.argv[1:])  # optional shot ids: rebuild only these clips (the sheet is always rebuilt)
for sid, take, ss, name, cam, (h, m, s), deg in [x for x in SHOTS if not ONLY or x[0] in ONLY]:
    clean = os.path.join(H, sid + "_clean.mp4")
    vf = ("trim=start=%.3f:duration=3.0,setpts=PTS-STARTPTS,fps=30,"
          "scale=1920:1080:flags=lanczos,unsharp=5:5:0.45:5:5:0.0,format=yuv420p" % ss)
    run([FF, "-v", "error", "-y", "-i", os.path.join(H, take), "-vf", vf, "-frames:v", "90",
         "-an", "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-r", "30", clean])
    pngs = []
    for k in range(3):
        t = h * 3600 + m * 60 + s + k
        p = os.path.join(TMP, f"{sid}_{k}.png")
        hud_png(p, name, cam, (t // 3600, t // 60 % 60, t % 60), deg)
        pngs.append(p)
    args = [FF, "-v", "error", "-y", "-i", clean]
    for p in pngs:
        args += ["-i", p]
    fc = "[0:v][1:v]overlay=enable='lt(t,1)'[a];[a][2:v]overlay=enable='between(t,1,2-0.001)'[b];" \
         "[b][3:v]overlay=enable='gte(t,2)',format=yuv420p[v]"
    run(args + ["-filter_complex", fc, "-map", "[v]", "-frames:v", "90", "-an", "-c:v", "libx264",
                "-crf", "18", "-preset", "slow", "-r", "30", os.path.join(H, sid + ".mp4")])
    print("built", sid)

# contact sheet: one frame per second of each final (HUD) clip, at t = 0, 1, 2 and the last frame
rows = []
for sid, *_ in SHOTS:
    out = os.path.join(TMP, sid + "_row.png")
    run([FF, "-v", "error", "-y", "-i", os.path.join(H, sid + ".mp4"),
         "-vf", "select='eq(n,0)+eq(n,30)+eq(n,60)+eq(n,89)',scale=640:360,tile=4x1",
         "-frames:v", "1", out])
    rows.append(Image.open(out).convert("RGB"))
sheet = Image.new("RGB", (2560 + 0, 360 * len(rows)), (0, 0, 0))
for i, r in enumerate(rows):
    sheet.paste(r, (0, 360 * i))
sheet.save(os.path.join(H, "hcam_sheet.jpg"), quality=90)
print("sheet done")
