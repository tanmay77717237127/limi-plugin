#!/usr/bin/env python3
"""Measure how a reference video's camera moves, frame by frame, so a move can be copied by its numbers.

  scripts/measure-camera.py ref.mp4 --from 3.9 --to 9.5

Prints the frame-to-frame shift of the whole picture (px per frame on a 1920-wide frame) at 30 fps, then each
move: when it starts, how long it lasts and its speed profile. A good reference move reads like
"4 8 12 16 29 45 80 202 40 24 12 8 4": slow start, one very fast frame, long soft settle.
Shift is found by phase correlation, so it measures the camera (or a whole screen sliding), not small UI changes.
Needs ffmpeg and numpy.
"""
import argparse, subprocess
import numpy as np

W, H = 480, 270

def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("video"); p.add_argument("--from", dest="start", type=float, default=0); p.add_argument("--to", type=float, default=None)
    a = p.parse_args()
    cmd = ["ffmpeg", "-v", "error", "-ss", str(a.start)]
    if a.to: cmd += ["-t", str(a.to - a.start)]
    cmd += ["-i", a.video, "-vf", f"fps=30,scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
    fr = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.uint8).reshape(-1, H, W).astype(float)
    speeds = []
    for i in range(1, len(fr)):
        A = np.fft.fft2(fr[i] - fr[i].mean()); B = np.fft.fft2(fr[i - 1] - fr[i - 1].mean())
        R = A * np.conj(B); r = np.fft.ifft2(R / (np.abs(R) + 1e-9)).real
        y, x = np.unravel_index(r.argmax(), r.shape)
        y = y - H if y > H / 2 else y; x = x - W if x > W / 2 else x
        speeds.append(np.hypot(x, y) * 1920 / W)
    # One move = moving frames with gaps of at most 2 still frames (sources at 24/25 fps repeat frames at 30).
    moves, cur, gap = [], [], 0
    for i, s in enumerate(speeds):
        if s > 0:
            cur += [(i - g, 0.0) for g in range(gap, 0, -1)] if cur else []
            cur.append((i, s)); gap = 0
        elif cur:
            gap += 1
            if gap > 2: moves.append(cur); cur, gap = [], 0
    if cur: moves.append(cur)
    for m in moves:
        if len(m) < 2: continue
        t = a.start + (m[0][0] + 1) / 30
        print(f"move at {t:.2f}s, {len(m)} frames, peak {max(s for _, s in m):.0f}px/frame: " + " ".join(f"{s:.0f}" for _, s in m))
    still = sum(1 for s in speeds if s == 0) / max(1, len(speeds))
    print(f"camera still {still:.0%} of frames (the rest is moving)")

if __name__ == "__main__":
    main()
