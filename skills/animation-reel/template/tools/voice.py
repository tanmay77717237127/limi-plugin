"""Reads every line of script.json aloud with Kokoro, a free voice that runs on this computer. Writes audio/<name>.wav.

  node film.mjs voice                 in the voice af_heart
  node film.mjs voice bf_emma         in another one; all of them: huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md

In script.json a line may add "say" (other spelling, for the voice only), "voice" and "speed" (1 is normal).
A line is read again only when its words or voice change. A recording you made yourself is never replaced."""
import json, sys, urllib.request, wave
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

FROM = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FILES = ("kokoro-v1.0.onnx", "voices-v1.0.bin")
LANG = dict(a="en-us", b="en-gb", e="es", f="fr-fr", h="hi", i="it", p="pt-br")
EXT = ("wav", "mp3", "m4a", "aac", "ogg", "flac")

home = Path.home() / ".cache/kokoro-onnx"
home.mkdir(parents=True, exist_ok=True)
for f in FILES:
    if (home / f).exists(): continue
    print(f"Getting {f} (once, about 350 MB in all)...", flush=True)
    part = home / f"{f}.part"
    with urllib.request.urlopen(FROM + f, timeout=60) as r, open(part, "wb") as out:
        size, got = int(r.headers["Content-Length"]), 0
        while block := r.read(1 << 20): got += out.write(block)
    if got != size: sys.exit(f"{f} did not arrive whole. Run the same command again.")
    part.replace(home / f)

kokoro = Kokoro(str(home / FILES[0]), str(home / FILES[1]))
chosen = sys.argv[1] if len(sys.argv) > 1 else None
audio = Path("audio"); audio.mkdir(exist_ok=True)
log = audio / "kokoro.json"                       # what was read, so your own recordings can be told apart
made = json.loads(log.read_text()) if log.exists() else {}

for line in json.load(open("script.json")):
    name, text = line["name"], line.get("say", line["text"])
    voice, speed = line.get("voice") or chosen or made.get(name, {}).get("voice", "af_heart"), line.get("speed", 1.1)
    if voice not in kokoro.get_voices(): sys.exit(f"There is no voice called {voice}. These are: {', '.join(sorted(kokoro.get_voices()))}")
    if voice[0] not in LANG: sys.exit(f"{voice} needs extra software this film does not install. Pick a voice that starts with one of: {', '.join(LANG)}")
    want, here = dict(text=text, voice=voice, speed=speed), [e for e in EXT if (audio / f"{name}.{e}").exists()]
    if here and name not in made: print(f"{name}: kept your own recording"); continue
    if here and made[name] == want: print(f"{name}: no change"); continue
    a, hz = kokoro.create(text, voice=voice, speed=speed, lang=LANG[voice[0]])
    with wave.open(str(audio / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(hz)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())
    made[name] = want; log.write_text(json.dumps(made, indent=1))
    print(f"{name}: {len(a) / hz:.1f} s, {voice}", flush=True)
print("Listen to audio/, then run: node film.mjs words")
