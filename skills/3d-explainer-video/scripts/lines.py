#!/usr/bin/env python3
"""Narration without ElevenLabs: one recording for each line of script.txt, joined and timed on this computer.

  python3 lines.py --get-voice                                        # once: downloads the free Kokoro voice, about 350 MB
  python3 lines.py --script runs/x/script.txt --out runs/x/vo --kokoro am_michael   # the free voice reads every line
  python3 lines.py --script runs/x/script.txt --out runs/x/vo                       # your own or Limi's: vo/lines/1.mp3, 2.mp3 ...

Writes voice.mp3 + words.json, the same two files voice.py makes. Lines are timed exactly; the words inside a line are
timed by their length and the pauses. Nothing leaves this computer, and only --get-voice uses the internet.
"""
import argparse, hashlib, json, os, re, sys, urllib.request
from common import SETUP, need, run
import numpy as np

SR, GAP = 44100, 0.22
TYPES = ('wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg')
HOME = os.path.join(os.path.expanduser('~'), '.cache', 'kokoro-onnx')
SOURCE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
FILES = {'kokoro-v1.0.onnx': '7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5',
         'voices-v1.0.bin': 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'}


def get_voice():
    os.makedirs(HOME, exist_ok=True)
    for name, wanted in FILES.items():
        path, seen = os.path.join(HOME, name), hashlib.sha256()
        if os.path.exists(path):
            print(f'{name}: already here')
            continue
        print(f'Getting {name} from {SOURCE}', flush=True)
        try:
            with urllib.request.urlopen(SOURCE + name, timeout=60) as r, open(path + '.part', 'wb') as f:
                while block := r.read(1 << 20):
                    seen.update(block)
                    f.write(block)
        except OSError as e:
            sys.exit(f'The download stopped: {e}. Run the same command again.')
        if seen.hexdigest() != wanted:
            os.remove(path + '.part')
            sys.exit(f"{name} isn't the file we expected, so it was deleted. Run the same command again.")
        os.replace(path + '.part', path)
    print(f'The free voice is in {HOME}')


def read_aloud(lines, voice, speed):
    if any(not os.path.exists(os.path.join(HOME, f)) for f in FILES):
        sys.exit("The free voice isn't on this computer yet. It's a download of about 350 MB, once: lines.py --get-voice")
    try:
        from kokoro_onnx import Kokoro
    except ImportError as e:
        sys.exit(f"Python can't find {e.name}. {SETUP}")
    k = Kokoro(*(os.path.join(HOME, f) for f in FILES))
    english = sorted(v for v in k.get_voices() if v[0] in 'ab')
    if voice not in english:
        sys.exit(f'There is no English voice called {voice}. Pick one: {", ".join(english)}')
    for i, line in enumerate(lines, 1):
        a, sr = k.create(line, voice=voice, speed=speed, lang='en-us' if voice[0] == 'a' else 'en-gb')
        yield np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a)
        print(f'line {i} of {len(lines)}', flush=True)


def recordings(lines, folder):
    found = [[p for p in (os.path.join(folder, f'{i}.{t}') for t in TYPES) if os.path.exists(p)] for i in range(1, len(lines) + 1)]
    wrong = [str(i) for i, f in enumerate(found, 1) if len(f) != 1]
    if wrong:
        sys.exit(f"Save one recording for each line as {folder}/1.mp3, 2.mp3 and so on. Missing, or saved twice: {', '.join(wrong)}.")
    for (p,) in found:
        yield np.frombuffer(run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', SR, '-f', 'f32le', '-']), np.float32).astype(float)


def tidy(a, i):
    """no silence at the ends, and every line equally loud"""
    loud = np.where(np.abs(a) > max(np.abs(a).max(initial=0) * 0.02, 1e-4))[0]
    if len(loud) < SR // 10:
        sys.exit(f'The recording of line {i} is silent.')
    a = a[max(0, loud[0] - SR // 50):loud[-1] + SR * 6 // 100]
    return a * 0.1 / np.sqrt((a[np.abs(a) > np.abs(a).max() * 0.05] ** 2).mean())


def weight(word):
    """roughly how long a word takes to say: its syllables"""
    w = re.sub(r'[^a-z]', '', word.lower())
    return max(1, len(re.findall(r'[aeiouy]+', w)) - (w.endswith('e') and len(w) > 3)) + len(re.findall(r'\d', word)) + 0.25


def word_times(a, words):
    """the speaking time shared out by syllables, skipping the pauses"""
    hop = SR // 100
    level = np.array([np.sqrt((a[i:i + hop] ** 2).mean()) for i in range(0, len(a), hop)])
    clock = np.cumsum(np.convolve(level > level.max() * 0.08, np.ones(7), 'same') > 0).astype(float)
    edges = np.cumsum([0] + [weight(w) for w in words])
    at = np.searchsorted(clock / clock[-1], edges / edges[-1]) * hop / SR
    return list(zip(at, at[1:]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--get-voice', action='store_true')
    ap.add_argument('--script'); ap.add_argument('--out')
    ap.add_argument('--kokoro', metavar='VOICE', help='read it with a free voice, like am_michael, af_heart or bm_george')
    ap.add_argument('--speed', type=float, default=1.0)
    a = ap.parse_args()
    if a.get_voice:
        return get_voice()
    if not a.script or not a.out:
        ap.error('--script and --out are needed')
    lines = [l.strip() for l in open(need(a.script, 'Write the story first (step 1).')) if l.strip()]
    if not lines:
        sys.exit(f'{a.script} is empty.')
    folder = os.path.join(a.out, 'lines')
    sounds = read_aloud(lines, a.kokoro, a.speed) if a.kokoro else recordings(lines, folder)
    t, parts, words = 0.05, [np.zeros(int(0.05 * SR))], []
    for i, (line, sound) in enumerate(zip(lines, sounds), 1):
        sound = tidy(sound, i)
        ws = line.split()
        words += [{'w': w, 'start': round(float(t + s), 3), 'end': round(float(t + e), 3)} for w, (s, e) in zip(ws, word_times(sound, ws))]
        parts += [sound, np.zeros(int(GAP * SR))]
        t = sum(map(len, parts)) / SR
    os.makedirs(a.out, exist_ok=True)
    raw, mp3 = os.path.join(a.out, 'voice.f32'), os.path.join(a.out, 'voice.mp3')
    np.concatenate(parts).clip(-1, 1).astype('<f4').tofile(raw)
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', raw, '-b:a', '192k', mp3])
    os.remove(raw)
    json.dump(words, open(os.path.join(a.out, 'words.json'), 'w'), indent=0)
    print(f'{len(lines)} lines, {len(words)} words, {words[-1]["end"]:.1f} s -> {mp3}')


if __name__ == '__main__':
    main()
