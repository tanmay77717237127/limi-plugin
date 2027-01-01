"""Joins one recording per script line into audio/voice.wav and works out when each word is spoken, into src/words.json.

  node film.mjs words           audio/<name>.wav (or .mp3, .m4a) for every line in script.json
  node film.mjs words --guide   no voice yet: fair guesses for the timing, so you can draw the film first

Lines are exact, because each has its own file. Words inside a line are spread over the parts where someone is speaking.
If faster-whisper is installed (pip install faster-whisper) its word times are used instead, which is closer."""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

HZ, FPS, START = 48000, 30, 0.06
EXT = ("wav", "mp3", "m4a", "aac", "ogg", "flac")
guide = "--guide" in sys.argv
script = json.load(open("script.json"))
norm = lambda s: re.sub(r"[^a-z0-9']", "", s.lower())


def weight(word):
    """roughly how long a word takes to say: its syllables; a number is read out digit pair by digit pair"""
    w = norm(word)
    return max(1, len(re.findall(r"[aeiouy]+", w)) - (w.endswith("e") and len(w) > 3)) + 1.6 * len(re.findall(r"\d", w)) / 2 + 0.25


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(HZ), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32)
    loud = np.where(np.abs(a) > 0.015)[0]
    if not len(loud): sys.exit(f"{path} is silent.")
    a = a[max(0, loud[0] - int(0.02 * HZ)): loud[-1] + int(0.06 * HZ)]
    return a / np.sqrt((a[np.abs(a) > 0.02] ** 2).mean()) * 0.1


def spread(a, words):
    """share the speaking time out by weight, skipping the pauses"""
    hop = HZ // 100
    level = np.array([np.sqrt((a[i: i + hop] ** 2).mean()) for i in range(0, len(a), hop)])
    speaking = np.convolve((level > 0.012).astype(float), np.ones(9), "same") > 0
    clock = np.cumsum(speaking) / max(1, speaking.sum())
    edges = np.cumsum([0] + [weight(w) for w in words]); edges = edges / edges[-1]
    at = [float(np.searchsorted(clock, e) * hop / HZ) for e in edges]
    return [(at[i], min(at[i + 1], len(a) / HZ)) for i in range(len(words))]


whisper = None
if not guide:
    try:
        from faster_whisper import WhisperModel
        whisper = WhisperModel("small.en", device="cpu", compute_type="int8")
    except Exception as e:
        print("Word times are estimated inside each line:", type(e).__name__)


def listen(a, words):
    """whisper's times where it heard the same words; None when it did not"""
    x = np.interp(np.arange(0, len(a) / HZ, 1 / 16000), np.arange(len(a)) / HZ, a).astype(np.float32)
    got = [w for s in whisper.transcribe(x, word_timestamps=True)[0] for w in s.words]
    if [norm(w.word) for w in got] != [norm(w) for w in words]:
        print("  heard:", " ".join(w.word.strip() for w in got))
        return None
    return [(float(w.start), float(w.end)) for w in got]


t, parts, out, lines = START, [], [], {}
for line in script:
    name, words, gap = line["name"], line["text"].split(), line.get("gap", 0.25)
    if guide:
        span = np.cumsum([0] + [weight(w) * 0.17 + (0.16 if re.search(r"[.,?!:]$", w) else 0) for w in words])
        length, times = float(span[-1]), list(zip(map(float, span[:-1]), map(float, span[1:])))
    else:
        path = next((p for p in (Path("audio") / f"{name}.{e}" for e in EXT) if p.exists()), None)
        if not path: sys.exit(f'No recording for the line "{name}". Save it as audio/{name}.wav, or run: node film.mjs words --guide')
        a = load(path); length = len(a) / HZ; parts.append((t, a))
        times = (listen(a, words) if whisper else None) or spread(a, words)
    out += [dict(w=w, s=round(t + s, 3), e=round(t + e, 3), g=name) for w, (s, e) in zip(words, times)]
    lines[name] = [round(t, 3), round(t + length, 3)]
    t += length + gap

frames = int(np.ceil(t * FPS))
Path("audio").mkdir(exist_ok=True)
v = np.zeros(int(frames / FPS * HZ) + HZ)
for at, a in parts: i = int(at * HZ); v[i: i + len(a)] += a
if guide: Path("audio/voice.wav").unlink(missing_ok=True)
else:
    with wave.open("audio/voice.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(HZ)
        w.writeframes((np.clip(v[: int(frames / FPS * HZ)], -1, 1) * 32767).astype("<i2").tobytes())
json.dump(dict(guide=guide, frames=frames, lines=lines, words=out), open("src/words.json", "w"), indent=1)
print(f"{frames} frames, {frames / FPS:.1f} seconds" + (" (guessed timing, no voice)" if guide else ""))
for name in lines:
    print(f"  {name}:", "  ".join(f"{x['w']} {round(x['s'] * FPS)}" for x in out if x["g"] == name))
hold = t - lines[script[-1]["name"]][1]
if hold < 1.5: print(f"The last line is held for {hold:.1f} s. Give it a gap of 1.5 to 2 so the ending lands.")
