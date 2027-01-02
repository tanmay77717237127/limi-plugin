# Psychology animation

A free skill that turns one real idea about how people behave into a dark little animated film: 1080 by 1920, with a calm voice, music, sounds and one word at a time on screen.

Claude checks the idea, writes the story, then writes the code that draws it. The drawing happens on your computer. A complete 61 second film about a village that builds a wall comes with the skill, so you start from something that works.

See a film made with the same kit, its full script and every prompt: [How to make psychology animation videos with Claude](https://trylimi.com/guides/how-to-make-psychology-animation-videos).

## What it costs

- **A paid Claude plan**, because Claude Code needs one. See [Claude's plans](https://claude.com/pricing).
- **No other paid tool.** The drawing, voice, music and sounds are free and run on your computer.
- **One download of 354 MB**, the first time the free voice is used. Every later film uses the same copy.
- **ElevenLabs is optional.** If you have a recording from there, or of your own voice, the skill can use it instead.

## Install

```bash
npx skills add tanmay77717237127/limi-plugin --skill psychology-animation
```

Or download [psychology-animation-v1.zip](https://github.com/tanmay77717237127/limi-plugin/releases/download/psychology-animation-v1/psychology-animation-v1.zip) and tell Claude Code:

> I downloaded psychology-animation-v1.zip. Unzip it into ~/.claude/skills and check what my computer is missing.

You need [Node](https://nodejs.org) 20 or newer, [Python](https://www.python.org/downloads/) 3.10 to 3.14 and [ffmpeg](https://ffmpeg.org/download.html). On a Mac with [Homebrew](https://brew.sh), this gets all three:

```bash
brew install node python@3.13 ffmpeg
```

The film is drawn by a Chromium browser. If you don't have one it can use, setup downloads a small one.

## First prompt

> Use the psychology-animation skill to make a 20 second film. Suggest three real ideas with their sources, and show me the script first.

## Try the example yourself

```bash
bash ~/.claude/skills/psychology-animation/engine/setup.sh "my video"
cd "my video"
.venv/bin/python voice.py     # the voice, and the time of every word
node render.mjs still         # one picture per line, in sheet.jpg
node render.mjs full          # the film, out.mp4
```

Setup puts everything it installs inside the new folder. Two things are kept outside it, for your next film: the voice, in `~/.cache/kokoro`, and the small browser if it had to download one.

## Use your own voice

Record the whole script in one go, or make it in ElevenLabs, and save it in the film's folder. Then:

```bash
.venv/bin/python cut.py HOST=narration.mp3
.venv/bin/python voice.py
```

The pictures move to fit the new timing.

## What is tested

| Where | Status |
|---|---|
| Claude Code on a Mac (M5) | The example, 61 seconds, rendered in 40 seconds. A new 23 second film was made by following SKILL.md from an empty folder, and rendered in 15 seconds |
| Linux | Written for it. This version isn't tested there |
| Windows | Not tested. Setup is a bash script, so it needs WSL |
| Cursor, Codex and other coding apps | Not tested. The files and commands are the same |

Letters on screen cover English and Western European languages. The voice can read other languages, but you'd need to add a font.

## License

Shared with permission from its maker. Download it for free and use it to make your own videos, including paid work. Ask before you republish the skill itself. The full notice is in [LICENSE](LICENSE).

| Part | License |
|---|---|
| Drawing kit, example film, music and sounds | See [LICENSE](LICENSE). The music and sounds are made by code, with no recordings |
| Letters: Fraunces | [SIL Open Font License 1.1](engine/fonts/Fraunces-OFL.txt) |
| Voice: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), downloaded when you first use it | Apache 2.0 |
| Installed by setup: [Playwright](https://github.com/microsoft/playwright) (Apache 2.0), [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT), with espeak-ng and phonemizer (GPL 3.0) | They run on your computer and put no terms on your film |
