# Hand-drawn animation

A small, free skill that makes a 9 to 15 second hand-drawn 2D cartoon: one odd character, flat color, thin ink lines, one small movement in each shot.

See two films made with these steps, and every prompt: [How to make hand-drawn 2D animation with AI](https://trylimi.com/guides/how-to-make-hand-drawn-animation-with-ai).

## Install

```bash
npx skills add tanmay77717237127/limi-plugin --skill hand-drawn-animation
```

Or download [hand-drawn-animation-v1.zip](https://github.com/tanmay77717237127/limi-plugin/releases/download/hand-drawn-animation-v1/hand-drawn-animation-v1.zip) and tell Claude Code:

> I downloaded hand-drawn-animation-v1.zip. Unzip it into ~/.claude/skills and check that I have ffmpeg.

## First prompt

> Use the hand-drawn-animation skill to make a 12 second cartoon. Suggest three odd characters, and show me the price first.

## What it needs

- **Something that draws and something that moves a drawing.** [Limi](https://trylimi.com/mcp) has both. In Claude Code: `claude mcp add --transport http limi https://trylimi.com/mcp`. Drawings and clips use your Limi balance, and the skill asks before it spends.
- **[Node](https://nodejs.org) 18 or newer and [ffmpeg](https://ffmpeg.org/download.html)** to join the clips. Both are free.

The skill itself is free, and the prompts work in other picture and video tools too.

## Join clips you already have

```bash
node join.mjs film.mp4 1.mp4@0.2-2.8 2.mp4 drawing.jpg@1.4 4.mp4 --hold 1.5
```

## What is tested

The prompts made both sample films, by hand, before they were written down as a skill. `join.mjs` is tested on a Mac with those clips. A whole film made by an agent following the skill isn't tested yet.

MIT, see [LICENSE](LICENSE).
