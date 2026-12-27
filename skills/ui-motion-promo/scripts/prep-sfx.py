#!/usr/bin/env python3
"""Download a sound effect, normalise it and measure where it peaks, so it can be placed on its frame.

  scripts/prep-sfx.py <url-or-path> <name>            -> public/sfx/<name>.wav, prints its lead in frames
  scripts/prep-sfx.py <url-or-path> key --keys 6      -> public/sfx/key1.wav ... key6.wav (single keystrokes)

Lead = frames (at 30 fps) from the file's start to its loudest moment. Start the sound at eventFrame - lead - 1.
Needs ffmpeg and numpy. Run from the Remotion project folder.
"""
import argparse, os, subprocess, sys, urllib.request, wave
import numpy as np

SR = 48000

def load(src: str) -> np.ndarray:
    if src.startswith("http"):
        path = os.path.join("/tmp", os.path.basename(urllib.parse.unquote(src.split("?")[0])) or "sfx.wav")
        urllib.request.urlretrieve(src, path)
        src = path
    # Decode to raw samples; cutting decoded samples is exact, seeking with ffmpeg -ss produced empty clips.
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    if a.size == 0:
        sys.exit(f"No audio decoded from {src}")
    return a

def save(path: str, a: np.ndarray, peak_db: float) -> None:
    a = a / (np.abs(a).max() + 1e-9) * 10 ** (peak_db / 20)
    fade = min(len(a), int(SR * 0.012))
    a[-fade:] *= np.linspace(1, 0, fade)  # no click at the cut
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((a * 32767).astype(np.int16).tobytes())

def envelope(a: np.ndarray) -> np.ndarray:
    return np.convolve(np.abs(a), np.ones(240) / 240, "same")  # 5 ms

def main() -> None:
    import urllib.parse  # noqa: F401  (used by load)
    p = argparse.ArgumentParser()
    p.add_argument("src"); p.add_argument("name")
    p.add_argument("--keys", type=int, default=0, help="cut this many single keystrokes from a typing take")
    p.add_argument("--out", default="public/sfx")
    # -4 dBFS per effect leaves room for two sounds overlapping without clipping; the mix then peaks near -6 dB.
    p.add_argument("--peak", type=float, default=-4.0)
    args = p.parse_args()
    os.makedirs(args.out, exist_ok=True)
    a = load(args.src)
    env = envelope(a)
    if args.keys:
        e = env / env.max(); hits, last = [], -SR
        for i in range(1, len(e)):
            # A keystroke = the envelope crossing 35% of the take's peak; 40 ms apart, since real keys are 60 ms+ apart.
            if e[i] > 0.35 >= e[i - 1] and i - last > SR * 0.04:
                hits.append(i); last = i
        if len(hits) < args.keys:
            sys.exit(f"Found only {len(hits)} keystrokes; ask for fewer.")
        # Skip the first few (often a softer start) and spread the picks across the take.
        picks = [hits[int(j)] for j in np.linspace(min(3, len(hits) - args.keys), len(hits) - 1, args.keys)]
        for k, h in enumerate(picks, 1):
            # Start 6 ms before the crossing to keep the attack; 110 ms holds one key's click and its short ring.
            s = max(0, h - int(0.006 * SR))
            save(f"{args.out}/{args.name}{k}.wav", a[s:s + int(0.11 * SR)], args.peak)
        print(f"{args.keys} keystrokes -> {args.out}/{args.name}1..{args.keys}.wav, lead 0 frames")
        return
    save(f"{args.out}/{args.name}.wav", a, args.peak)
    lead = round(env.argmax() / SR * 30)
    print(f"{args.out}/{args.name}.wav  {len(a) / SR:.2f}s  lead {lead} frames (start it at eventFrame - {lead} - 1)")

if __name__ == "__main__":
    main()
