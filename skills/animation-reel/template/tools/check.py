"""Looks at every frame of a finished film: size, length, sound level, black, white or frozen stretches, sudden jumps,
and how long the ending is held. Writes out/check/ with a report and contact sheets. Run it with: node film.mjs check"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

vid, out = sys.argv[1], Path("out/check")
out.mkdir(parents=True, exist_ok=True)
film = json.load(open("out/film.json"))
words = json.load(open("src/words.json"))
planned = {f for a, b in film["planned"] for f in range(int(a) - 1, int(b) + 2)} | {f for s in film["shots"] for f in (s["a"] - 1, s["a"])}
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
report, problems = [], []


def expect(ok, line):
    report.append(("ok       " if ok else "LOOK AT  ") + line)
    if not ok: problems.append(line)


info = json.loads(run("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration", "-of", "json", vid).stdout)
pic = next(s for s in info["streams"] if s["codec_type"] == "video")
expect(any(s["codec_type"] == "audio" for s in info["streams"]), f"{pic['width']}x{pic['height']}, {float(info['format']['duration']):.1f} s, with sound")
log = run("ffmpeg", "-hide_banner", "-i", vid, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
log = log[log.rfind("Summary:"):].split()
if "I:" in log:
    loud, peak = float(log[log.index("I:") + 1]), float(log[log.index("Peak:") + 1])
    expect(-16 <= loud <= -12 and peak <= -1, f"loudness {loud} LUFS (aim for -14), peak {peak} dB (aim for -1 or lower)")

w, h = 180, 320
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
n = len(F)
luma = (F / 255 @ np.array([0.2126, 0.7152, 0.0722])).reshape(n, -1).mean(1)
move = np.abs(np.diff(F.astype(np.int16), axis=0)).mean(axis=(1, 2, 3))
spans, start = [], None
for i, still in enumerate(list(move < 0.02) + [False]):
    if still and start is None: start = i
    if not still and start is not None:
        if i - start >= 12: spans.append((start, i))
        start = None
expect(n == film["total"], f"{n} frames (the story has {film['total']})")
black = [i for i in range(n) if luma[i] < 0.04]; white = [i for i in range(n) if luma[i] > 0.93 and i not in planned]
expect(not black, f"black frames: {black[:20] or 'none'}"); expect(not white, f"white frames: {white[:20] or 'none'}")
expect(not spans, f"frozen for 12 frames or more: {spans[:20] or 'none'}")
across = np.abs(F[2:].astype(np.int16) - F[:-2]).mean(axis=(1, 2, 3))  # a glitch: one frame unlike both neighbours, which match each other
glitch = [i + 1 for i in range(n - 2) if min(move[i], move[i + 1]) > 2.5 * across[i] + 1 and i + 1 not in planned]
expect(not glitch, f"single odd frames: {glitch[:30] or 'none'}")
hold = n / 30 - words["words"][-1]["e"]
expect(1.4 <= hold <= 2.6, f"the ending is held {hold:.1f} s after the last word (aim for 1.5 to 2)")
if words.get("guide"): expect(False, "this film still has guessed timing and no voice")

for old in out.glob("sheet-*.jpg"): old.unlink()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-vf", "select='not(mod(n,6))',scale=162:-1,tile=10x3", "-fps_mode", "passthrough", str(out / "sheet-%02d.jpg")])
(out / "report.txt").write_text("\n".join(report) + "\n")
print("\n".join(report)); print(f"\nSheets, every 6th frame: {out}/sheet-*.jpg"); print("Nothing to fix." if not problems else f"{len(problems)} thing(s) to look at.")
