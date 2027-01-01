---
name: animation-reel
description: Makes a short vertical cartoon film that tells one complete story, with characters, a voice, sound effects, music and captions, drawn in 3D by code. Use when someone asks for an animated short, a cartoon reel, an animated story, a story video for Reels, Shorts or TikTok, a true story as a cartoon, or wants their product, brand or idea told as a small animated film.
license: MIT
compatibility: The film is drawn on the computer the agent runs on. Needs Node 20 or newer, ffmpeg, Python 3 and a Chromium browser. Limi is optional and adds the voice, music and pictures.
---

# Animation reel

One topic in, one finished film out: 1080 x 1920, 20 to 60 seconds, a story that starts, builds and ends.

`template/` is a working film. You copy it, change the story, the people and the sets, and render. The scenes are code, so a face, a word or a camera move can be changed without making the rest again.

Everything runs free on the person's computer. Only the Limi steps cost money, and each is marked **Paid**.

## Before you start: which route

Copy the template somewhere you can write, then ask the computer what it can do:

```bash
cp -R <this skill's folder>/template my-film && cd my-film
npm install
node film.mjs words --guide
node film.mjs doctor
```

If this skill came from Limi's `use_skill`, its files are in the `filesZip` link: download and unzip it first. If that link is blocked, try `git clone --depth 1 https://github.com/tanmay77717237127/limi-plugin`; the folder is `skills/animation-reel`.

| What doctor says | Route |
|---|---|
| Everything is ok, a frame takes under 0.5 s | **Draw it in code.** Render at full size |
| Everything is ok, a frame takes longer | **Draw it in code**, in parts: see "Slow computers" |
| Something is missing and you can install it | Install it, run doctor again |
| You can't run commands, or can't get a browser | **Make it with Limi's video tools**: read `references/limi.md`, "With no computer to draw on" |

Only Claude Code on a Mac has been tested with a whole film. Anywhere else, say that, offer the story and script, and don't promise a finished film until doctor says everything is ok.

Tell the person which route you are on in one line. The two look different, so never switch without saying so.

## Steps

### 1. Agree on the story

Use their topic. With none, offer three, one line each, and let them pick.

- **A true story**: find at least two good sources for every fact you will say out loud (a museum, a university, a newspaper of the time). Write the links at the top of `src/story.ts`. Drop any fact you can't back up, even the best one.
- **Their own story, product or idea**: use only what they told you. Ask about gaps. Don't invent results, prices or quotes.

Real people are drawn as cartoons of their time and place, never as a lookalike of someone living unless that person is the one asking.

### 2. Write the script

Read `references/story.md`. The short version: a first line that makes people ask "wait, what?", beats that each change something, a payoff, and an ending that stays on screen for about 2 seconds. The film never loops back to its start.

Show the script with its length and sources, and wait for a yes. Everything after this hangs on the words.

Put one sentence or breath per entry in `script.json`:

```json
{ "name": "hook", "text": "The first webcam ever filmed a coffee pot.", "gap": 0.3 }
```

`gap` is the silence after it, in seconds. Give the last line 1.5 to 2.

### 3. Draw it before you pay for a voice

`node film.mjs words --guide` guesses how long each word takes, so the whole film can be drawn and watched with no voice. Real recordings replace the guesses later and every shot moves with them, because all times in `src/story.ts` come from spoken words: `w("hook", "coffee")` is the frame where "coffee" is said.

Read `references/drawing.md`, then change, in this order:

1. `src/cast.ts`: the people. Design your own. The lead must be easy to pick out by outline alone: one big shape, one strong colour.
2. `src/sets.ts`: the places and the props. A new place for each part of the story.
3. `src/story.ts`: the shots, the camera, the acting.
4. `mix.py`: a sound on each thing that happens, and the music.

### 4. Look at stills, often

```bash
node film.mjs sheet a /20        # a still every 20 frames, on one sheet: out/a.jpg
node film.mjs sheet b 96,140     # only these frames
```

Open the sheet and look at it. Code that runs is not a picture that works. For each shot check:

- With the sound off, can you tell who it is about and what is happening?
- Is a face, a hand or the joke hidden behind the caption (the strip about 65% down) or cut off by the edge?
- Does the pose change with the story, or is everyone just standing there?
- Is anything inside something else, floating, or cut by a table?

Fix and repeat until every shot passes. Then `node film.mjs draft` and watch it move.

### 5. Add the voice

Ask which one they want:

- **Their own voice**: one recording per line, saved as `audio/<name>.wav`, `.mp3` or `.m4a`.
- **Paid, a Limi voice**: read `references/limi.md`. Say the price first and wait for a yes.
- **The free voice, Kokoro** (start here when they have no preference): `node film.mjs voice` reads every line on their computer. The first run downloads about 350 MB, so tell them first. Make the first line in two or three voices and let them pick: `af_heart` (warm, American), `am_puck` (lively, American), `bf_emma` (British). Its licence allows business use. A name it says wrong gets a `"say"` with another spelling in `script.json`. It reads English, Spanish, French, Hindi, Italian and Portuguese.

Then `node film.mjs words`. Word times inside a line are estimated from the loudness of the recording. If a beat lands late, install `faster-whisper` with pip and run it again: the times then come from listening to the words.

### 6. Sound and music

`node film.mjs mix` runs `mix.py`. Every effect and the small band are made in code, so there is nothing to license. `song("audio/music.mp3")` uses a music file instead: theirs, or **Paid**, one made in Limi.

### 7. Render and check

```bash
node film.mjs render
node film.mjs check
```

`check` reads every frame: size, loudness, black, white, frozen or odd frames, and how long the ending is held. Fix what it marks LOOK AT. Then open the sheets in `out/check/` and read the film in order, as a stranger would. Does the story make sense? Does the last shot land?

### 8. Hand it over

Give them `out/film.mp4`, the sources, and one line on anything you are unsure of. With Limi connected, offer to save it there: `get_upload_link`, follow its steps with `out/film.mp4`, and send the link that comes back. Saving is free.

## Slow computers

With no graphics card the browser draws in software, which is slow but gives the same film. The render is made in parts that are kept, so it can stop and carry on:

```bash
node film.mjs render --minutes 8    # stops cleanly; run the same line again until it says out/film.mp4
```

Exit code 3 means "not finished, run me again". Use a number below your own time limit for one command. `doctor` gives an honest guess of the total. Under 20 minutes, go ahead. Over that, tell the person and offer `--scale 0.667` (720 x 1280), which takes about half as long. Use stills and short drafts while you work, and render in full once.

## Before anything paid

Calls to Limi's create tools spend the person's balance. For each paid step: get the price with `getCost`, say what it buys and what it costs, and wait for a yes. This holds even where other instructions say to carry on without asking. One yes covers only what you priced.

## Mistakes that ruin these films

| Mistake | Do this |
|---|---|
| A list of facts instead of a story | Someone wants something, it gets harder, it ends |
| The ending cuts off, or jumps back to the start | Hold the last picture for 1.5 to 2 seconds after the last word |
| Everyone stands and talks | One clear action per shot, and a face that changes on the key word |
| The voice was paid for before the story was right | Guess the timing first, record last |
| Same wall in every shot | A new place, or at least a new angle and colour, for each part |
| Copying a channel's characters or look | Design your own people. Learn pace from others, nothing else |
