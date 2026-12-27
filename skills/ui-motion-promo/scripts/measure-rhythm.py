#!/usr/bin/env python3
"""Measure a video's motion rhythm: how much changes each frame, and where it moves or holds.

Compare a render against a reference ad to see pacing problems the eye only feels:
start-stop twitching (many short MOVE/hold pieces), dead stretches (long holds), or a
camera that sits still. Needs ffmpeg and numpy.

  scripts/measure-rhythm.py out/promo.mp4                 # whole video
  scripts/measure-rhythm.py ref.mp4 --from 3.9 --to 9.5    # a section of a reference
"""
import argparse, subprocess, sys
import numpy as np

p = argparse.ArgumentParser()
p.add_argument("video")
p.add_argument("--from", dest="t0", type=float, default=0.0)
p.add_argument("--to", dest="t1", type=float, default=None)
p.add_argument("--fps", type=int, default=24, help="sampling rate; use the video's own rate when known")
p.add_argument("--threshold", type=float, default=0.4, help="mean pixel change (0-255) that counts as moving")
a = p.parse_args()

dur = a.t1 - a.t0 if a.t1 else None
cmd = ["ffmpeg", "-v", "error", "-ss", str(a.t0)] + (["-t", str(dur)] if dur else []) + [
    "-i", a.video, "-vf", f"fps={a.fps},scale=320:180,format=gray", "-f", "rawvideo", "-"]
raw = subprocess.run(cmd, capture_output=True).stdout
if not raw:
    sys.exit(f"ffmpeg read no frames from {a.video}")
frames = np.frombuffer(raw, np.uint8).reshape(-1, 180, 320).astype(np.float32)
energy = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))
moving = energy > a.threshold

pieces, start = [], 0
for i in range(1, len(moving) + 1):
    if i == len(moving) or moving[i] != moving[start]:
        pieces.append(("MOVE" if moving[start] else "hold", (i - start) / a.fps, a.t0 + start / a.fps))
        start = i

print(f"length {len(energy) / a.fps:.1f}s   moving {100 * moving.mean():.0f}% of the time   mean change {energy.mean():.2f}")
print(f"{len(pieces)} pieces (fewer, longer moves read as flowing; many short ones read as rushed):")
print("  " + "  ".join(f"{k}:{d:.2f}s@{t:.1f}" for k, d, t in pieces))
long_holds = [(d, t) for k, d, t in pieces if k == "hold" and d >= 0.5]
if long_holds:
    print("holds of 0.5s or more (check each is a deliberate beat):", ", ".join(f"{d:.1f}s at {t:.1f}s" for d, t in long_holds))
