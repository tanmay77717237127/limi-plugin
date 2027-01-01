# Animation reel

A free, open-source skill that turns a true story, or your own idea, into a finished cartoon short: 1080 x 1920, 20 to 60 seconds, with characters, sound effects, music and captions.

Your AI app checks the facts, writes the script, builds the scenes and looks at its own pictures before it renders. The drawing happens in code on your computer, so you can change one face, one word or one camera move without making the rest again.

The `template` folder is a complete 19 second film about the first webcam. It runs before you change a thing.

**New to this?** Follow the full guide, with every prompt to copy: [How to make viral animated shorts with Claude](https://trylimi.com/guides/how-to-make-animated-shorts).

## Install

**Claude Code, and other coding agents**

```bash
npx skills add tanmay77717237127/limi-plugin --skill animation-reel
```

**From the zip file**

Download [animation-reel-v1.zip](https://github.com/tanmay77717237127/limi-plugin/releases/download/animation-reel-v1/animation-reel-v1.zip) and tell Claude Code:

> I downloaded animation-reel-v1.zip. Unzip it into ~/.claude/skills and check what my computer is missing.

**By hand, for Claude Code**

```bash
git clone --depth 1 https://github.com/tanmay77717237127/limi-plugin
mkdir -p ~/.claude/skills && cp -R limi-plugin/skills/animation-reel ~/.claude/skills/
```

You need [Node](https://nodejs.org) 20 or newer, [ffmpeg](https://ffmpeg.org/download.html), Python 3 and Chrome. With no Chrome, `npx playwright-core install chromium-headless-shell` gets a small browser just for drawing.

## First prompt

> Use the animation-reel skill to make a 30 second cartoon about a true story. Suggest three, tell me where the facts come from, and show me the script before you draw anything.

## Add voices and music with Limi

The skill works without an account: it reads your script with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), a free voice that runs on your computer, or uses your own recordings. For more voices, a song or pictures, connect [Limi](https://trylimi.com) with this address:

```
https://trylimi.com/mcp
```

In Claude Code:

```bash
claude mcp add --transport http limi https://trylimi.com/mcp
```

Then type `/mcp`, choose limi and sign in. Steps for other apps are at [trylimi.com/mcp](https://trylimi.com/mcp). Voices, music and pictures use your Limi balance. The skill tells your AI app to show you the price and wait for a yes first.

## Try the film yourself

```bash
cd template
npm install
node film.mjs voice am_puck    # a free voice; the first time it downloads about 350 MB
node film.mjs words            # times the film to it (add --guide for guessed timing with no voice)
node film.mjs mix              # effects and music, made in code
node film.mjs render           # out/film.mp4
```

It took 24 seconds to render on a recent Mac laptop. A computer with no graphics card draws the same film in software and needs far longer; it can stop and carry on where it left off. `node film.mjs doctor` tells you what to expect.

## Where it runs

| Where | Status |
|---|---|
| Claude Code on a Mac | Tested, every command |
| Cursor, Codex, VS Code and other coding agents | Not tested. The files and commands are the same |
| Linux without a graphics card | It draws at 2 to 4 seconds a frame, and can stop and carry on. A whole film is not finished yet |
| Windows | Written for it, not tested |
| Claude on the web, ChatGPT, Limi chat | Not tested. It depends on what the app lets its workspace run. If it can't draw, the skill tells it to say so and explains how to make the story with Limi's video tools, which looks different |

## Credits and licence

MIT, see [LICENSE](LICENSE). Built on [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) by Mr omi, also MIT: the outlines, lens blur, colour, light and painted surfaces in `template/kit` started there. We added the people, the acting, the sets, the sound, a renderer with no licence fee, word timing with no speech software, the built-in free voice, and the checks. We left out that project's pictures and notes from another channel.

Installed by npm, not copied here: three.js (MIT), postprocessing (Zlib), esbuild (MIT), playwright-core (Apache 2.0), Inter (SIL Open Font License). Installed by pip when you first use the free voice: kokoro-onnx (MIT), with espeak-ng and phonemizer (GPL 3.0), which run on your computer and put no terms on the sound they make.

The facts in the sample film come from the University of Cambridge's [timeline](https://www.cl.cam.ac.uk/coffee/qsf/timeline.html) and [biography](https://www.cl.cam.ac.uk/coffee/qsf/coffee.html) of the coffee pot.

### What you hear and read in the sample film

| Part | Licence | The line that allows commercial use |
|---|---|---|
| Voice: Kokoro, `am_puck` (downloaded the first time you use it, not copied here) | Apache 2.0, [model card](https://huggingface.co/hexgrad/Kokoro-82M) and [voices](https://github.com/thewh1teagle/kokoro-onnx#license) | "With Apache-licensed weights, Kokoro can be deployed anywhere from production environments to personal projects", and "kokoro model and voices: Apache 2.0" |
| Music and effects | Ours, MIT with the skill | Made by `mix.py` and `tools/sound.py` from math and noise. No recordings or samples |
| Captions: Inter | [SIL Open Font License 1.1](https://github.com/rsms/inter/blob/master/LICENSE.txt) | "The requirement for fonts to remain under this license does not apply to any document created using the Font Software" |

A voice or song you add has its own licence. Check it before you publish.
