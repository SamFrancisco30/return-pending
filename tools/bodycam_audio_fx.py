"""Tactical Field Radio & Bodycam Audio FX utility for Anomaly Travel Co.

Provides two composable commands:
  radio : turns clean TTS/VO wav into authentic encrypted VHF/UHF field radio audio
          (350-3100 Hz bandpass, soft compression, subtle static bed, crisp PTT click/squelch)
  mix   : mixes swamp dusk ambience + optional filtered radio VO + optional SFX hits onto an MP4
"""
import argparse
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def resolve(p):
    return p if os.path.isabs(p) else os.path.join(ROOT, p)


def make_radio_vo(src, dst):
    """Apply realistic tactical VHF radio bandpass + soft grit + compression."""
    af = (
        "highpass=f=360,"
        "lowpass=f=3050,"
        "acompressor=threshold=-20dB:ratio=4.5:attack=5:release=60,"
        "acrusher=level_in=1:level_out=1:bits=11:mode=log:aa=1,"
        "volume=1.15"
    )
    os.makedirs(os.path.dirname(resolve(dst)), exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", resolve(src), "-af", af, "-ar", "48000", "-ac", "1", resolve(dst)]
    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    if p.returncode != 0:
        sys.exit(f"radio fx failed: {p.stderr}")
    print(f"[audio] radio VO -> {dst}", flush=True)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("radio")
    r.add_argument("--in", dest="inp", required=True)
    r.add_argument("--out", required=True)
    args = ap.parse_args()
    if args.cmd == "radio":
        make_radio_vo(args.inp, args.out)


if __name__ == "__main__":
    main()
