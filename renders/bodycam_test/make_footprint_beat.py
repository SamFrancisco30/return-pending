"""Footprint beat test: a long helmet-cam shot cut into the v4 SRS with dialogue running across the cuts.

SRS 1:03-1:13 (v4) -> HOUND helmet cam (take_mini, 11.4 s, camera tilts up along the trail) -> SRS 1:23.5-1:30.5 (v4).
HARLAN starts talking on the SRS and the picture cuts to the footprint mid-line; HOUND's new line triggers the tilt-up;
"Him." lands on the reeds and we cut back. Usage: python make_footprint_beat.py [take.mp4] [out_name]   Output: <out_name>.mp4 (+ _small).
"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
V4 = os.path.join(ROOT, "episodes/ep01_skunk/EP01_SKUNK_APE_v4.mp4")
AMB = os.path.join(ROOT, "audio/sfx/ep01/amb_swamp_day.wav")
VO = os.path.join(ROOT, "audio/vo/ep01_skunk")
W, H = 1920, 1080
MONO = "C:/Windows/Fonts/consola.ttf"
MONO_B = "C:/Windows/Fonts/consolab.ttf"
COL = {"HARLAN": (244, 226, 184), "HOUND": (166, 227, 110), "REYES": (185, 164, 255), "KNOX": (111, 220, 255)}

SRS1 = (63.0, 73.0)          # v4 seconds
SRS3 = (83.5, 90.5)
SLOW = 1.28                  # first 5 s of the take (hand on the print) stretched so the line lands before the tilt
BC_A, BC_B = 5.0 * SLOW, 5.0
BC = BC_A + BC_B             # 11.4 s
T_CUT1 = SRS1[1] - SRS1[0]   # 10.0
T_CUT2 = T_CUT1 + BC         # 21.4

# (speaker, text, wav, start on the global timeline, subtitle end)
LINES = [
    ("HARLAN", "Look at the size of that.", os.path.join(HERE, "vo_harlan_size.wav"), 9.2, 11.9),
    ("HOUND", "Knuckles. Heavy. This morning.", os.path.join(VO, "HOUND_a398bc2433.wav"), 12.0, 15.6),
    ("HOUND", "He went that way. Toward the flat.", os.path.join(HERE, "vo_hound_way.wav"), 15.7, 18.4),
    ("REYES", "What is that smell?", os.path.join(VO, "REYES_8524a06eb5.wav"), 18.7, 20.6),
    ("HOUND", "Him.", os.path.join(VO, "HOUND_a2498dab52.wav"), 20.75, 21.9),
]


def run(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + args, check=True)


def subtitle_png(who, text, path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tag_f, txt_f = ImageFont.truetype(MONO_B, 22), ImageFont.truetype(MONO, 32)
    tw, xw = d.textlength(who, font=tag_f), d.textlength(text, font=txt_f)
    bw = int(6 + 18 + tw + 22 + xw + 26)
    x0, y0, bh = (W - bw) // 2, 932, 56
    d.rectangle((x0, y0, x0 + bw, y0 + bh), fill=(14, 15, 14, 205))
    d.rectangle((x0, y0, x0 + 5, y0 + bh), fill=COL[who] + (255,))
    d.text((x0 + 24, y0 + bh / 2), who, font=tag_f, fill=COL[who] + (255,), anchor="lm")
    d.text((x0 + 24 + tw + 22, y0 + bh / 2), text, font=txt_f, fill=(236, 236, 230, 255), anchor="lm")
    im.save(path)


def hud_frames(n, start_sec):
    """One HUD frame per second: HOUND / HCAM-02 // ATC FIELD, REC dot and a ticking clock (as in v4 inserts)."""
    paths = []
    for i in range(n):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.text((50, 53), "HOUND", font=ImageFont.truetype(MONO_B, 27), fill=(245, 245, 240, 255), anchor="lm")
        d.text((50, 90), "HCAM-02  //  ATC FIELD", font=ImageFont.truetype(MONO, 21), fill=(225, 225, 220, 235), anchor="lm")
        d.ellipse((1658, 43, 1678, 63), fill=(230, 40, 40, 255))
        d.text((1692, 53), "REC", font=ImageFont.truetype(MONO_B, 27), fill=(245, 245, 240, 255), anchor="lm")
        s = start_sec + i
        d.text((1870, 90), f"17:13:{s:02d}", font=ImageFont.truetype(MONO, 21), fill=(225, 225, 220, 235), anchor="rm")
        p = os.path.join(HERE, f"_hud_{i:02d}.png")
        im.save(p)
        paths.append(p)
    return paths


def main():
    take = sys.argv[1] if len(sys.argv) > 1 else "take_mini.mp4"
    out = sys.argv[2] if len(sys.argv) > 2 else "footprint_beat"
    os.chdir(HERE)
    # picture
    run(["-ss", str(SRS1[0]), "-t", str(T_CUT1), "-i", V4, "-an", "-vf", "fps=30", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "_srs1.mp4"])
    run(["-ss", str(SRS3[0]), "-t", str(SRS3[1] - SRS3[0]), "-i", V4, "-an", "-vf", "fps=30", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "_srs3.mp4"])
    hud_frames(int(BC) + 1, 31)
    run(["-i", take, "-framerate", "1", "-i", "_hud_%02d.png", "-filter_complex",
         f"[0:v]scale={W}:{H},fps=30,split[a][b];[a]trim=0:5,setpts=(PTS-STARTPTS)*{SLOW}[a1];"
         f"[b]trim=5:10,setpts=PTS-STARTPTS[b1];[a1][b1]concat=n=2:v=1[c];"
         f"[1:v]fps=30,format=rgba[h];[c][h]overlay=shortest=0:eof_action=repeat,trim=0:{BC}[v]",
         "-map", "[v]", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "_bc.mp4"])
    with open("_vlist.txt", "w") as f:
        f.write("file _srs1.mp4\nfile _bc.mp4\nfile _srs3.mp4\n")
    run(["-f", "concat", "-safe", "0", "-i", "_vlist.txt", "-c", "copy", "_v.mp4"])

    # subtitles
    inputs, chain, last = ["-i", "_v.mp4"], [], "0:v"
    for i, (who, text, _, t0, t1) in enumerate(LINES):
        p = f"_sub_{i}.png"
        subtitle_png(who, text, p)
        inputs += ["-i", p]
        chain.append(f"[{last}][{i + 1}:v]overlay=enable='between(t,{t0},{t1})'[s{i}]")
        last = f"s{i}"

    # sound: v4 mix under the SRS shots, swamp ambience under the helmet cam, lines placed on the global timeline
    total = T_CUT2 + (SRS3[1] - SRS3[0])
    a_in = ["-ss", str(SRS1[0]), "-t", str(T_CUT1), "-i", V4, "-ss", "4", "-t", str(BC), "-i", AMB,
            "-ss", str(SRS3[0]), "-t", str(SRS3[1] - SRS3[0]), "-i", V4]
    n0 = len(inputs) // 2
    for _, _, wav, _, _ in LINES:
        a_in += ["-i", wav]
    af = [f"[{n0}:a]aresample=48000,aformat=channel_layouts=stereo[a1]",
          f"[{n0 + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-6dB,afade=t=in:d=0.08[a2]",
          f"[{n0 + 2}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.08[a3]",
          "[a1][a2][a3]concat=n=3:v=0:a=1[bed]"]
    mix = ["[bed]"]
    for i, (_, _, _, t0, _) in enumerate(LINES):
        ms = int(t0 * 1000)
        af.append(f"[{n0 + 3 + i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[l{i}]")
        mix.append(f"[l{i}]")
    af.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,atrim=0:{total}[aout]")
    run(inputs + a_in + ["-filter_complex", ";".join(chain + af), "-map", f"[{last}]", "-map", "[aout]",
                         "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", out + ".mp4"])
    run(["-i", out + ".mp4", "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "23", "-c:a", "aac", "-b:a", "160k", out + "_small.mp4"])
    for f in os.listdir(HERE):
        if f.startswith("_"):
            os.remove(os.path.join(HERE, f))
    print("done", round(total, 2))


if __name__ == "__main__":
    main()
