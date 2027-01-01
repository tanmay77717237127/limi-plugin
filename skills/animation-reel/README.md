# Animation reel

A free, open-source skill that turns a true story, or your own idea, into a finished cartoon short: 1080 x 1920, 20 to 60 seconds, with characters, sound effects, music and captions.

Your AI app checks the facts, writes the script, builds the scenes and looks at its own pictures before it renders. The drawing happens in code on your computer, so you can change one face, one word or one camera move without making the rest again.

The `template` folder is a complete 23 second film about the first webcam. It runs before you change a thing.

## Install

**Claude Code, Cursor, Codex, VS Code and most coding agents**

```bash
npx skills add tanmay77717237127/limi-plugin --skill animation-reel
```

**By hand, for Claude Code**

```bash
git clone --depth 1 https://github.com/tanmay77717237127/limi-plugin
mkdir -p ~/.claude/skills && cp -R limi-plugin/skills/animation-reel ~/.claude/skills/
```

You need [Node](https://nodejs.org) 20 or newer, [ffmpeg](https://ffmpeg.org/download.html), Python 3 and Chrome. With no Chrome, `npx playwright-core install chromium-headless-shell` gets a small browser just for drawing.

## First prompt

> Use the animation-reel skill to make a 30 second cartoon about a true story. Suggest three, tell me where the facts come from, and show me the script before you draw anything.

## Add voices and music with Limi

The skill works without an account: record your own voice, or leave it silent. To have a voice, a song or pictures made for you, connect [Limi](https://trylimi.com) with this address:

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
node film.mjs words --guide    # guessed timing, no voice needed
node film.mjs mix              # effects and music, made in code
node film.mjs render           # out/film.mp4
```

It took 24 seconds to render on a recent Mac laptop. A computer with no graphics card draws the same film in software and needs far longer; it can stop and carry on where it left off. `node film.mjs doctor` tells you what to expect.

## Where it runs

| Where | Status |
|---|---|
| Claude Code, Cursor, Codex and other agents on your own computer | Every command here is tested on a Mac. On plain Linux without a graphics card, drawing, stopping and carrying on are tested at 2 to 4 seconds a frame, but not yet a whole film |
| Windows | Written for it, not tested |
| Chat apps in a browser | Depends on what the app lets its workspace run. If it can't draw, the skill explains how to make the story with Limi's video tools, which looks different |

## Credits and licence

MIT, see [LICENSE](LICENSE). Built on [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) by Mr omi, also MIT: the outlines, lens blur, colour, light and painted surfaces in `template/kit` started there. We added the people, the acting, the sets, the sound, a renderer with no licence fee, word timing with no speech software, and the checks. We left out that project's pictures and notes from another channel.

Installed by npm, not copied here: three.js (MIT), postprocessing (Zlib), esbuild (MIT), playwright-core (Apache 2.0), Inter (SIL Open Font License).

The facts in the sample film come from the [University of Cambridge](https://www.cl.cam.ac.uk/coffee/qsf/timeline.html).
