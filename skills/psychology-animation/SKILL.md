---
name: psychology-animation
description: Makes a short vertical cartoon about one real idea from psychology, told as a dark little story with a calm voice, music and words on screen. Use when someone asks for a psychology video, a psychology animation, an animated short about how people think or behave, a dark parable, or a faceless story video for Reels, Shorts or TikTok.
compatibility: The film is drawn on the computer the agent runs on. Needs Node 20 or newer, Python 3.10 to 3.14, ffmpeg and a Chromium browser. Tested in Claude Code on a Mac.
---
# Psychology animation

A vertical video of 60 to 95 seconds, or 15 to 25 when the person wants it short. A strange little story in the dark, then the name of the real idea behind it, then your own life. Drawn in code: dark scenes, thin cream lines, one strong colour, a slow camera that never stops, one word at a time on screen.

You write three small files (`script.txt`, `cast.json`, `story.js`). The engine does the voice, the word timing, the drawing, the music and the mp4.

## Steps

1. **Agree on the idea.** One real, named concept (see the list below). Check it on the web before you write: that the name is right, what it really says, and whether later studies doubt it. Keep the link to the source: the person puts it in the description. If it is disputed, say so in the video or pick another one. Never invent a study, a number or a quote.
2. **Set up:** `bash "<this skill's folder>/engine/setup.sh" "my video"`, run from where the person wants the film. It makes a new folder with the engine and the example film, and installs what is needed inside that folder. It says so if something is missing: show the person the command and ask before you install anything outside the folder. Run every command below inside the new folder.
3. **Write `script.txt`** over the example, one line for each thing that happens, and pick a voice in `cast.json`. Show the script to the person with the source, and wait for their yes: everything after this hangs on the words.
4. **Make the voice:** `.venv/bin/python voice.py`. It writes `words.json`, the time of every word. The first time, it downloads the free voice, 354 MB, and keeps it for every later film: tell the person first. To use their own recording or one from ElevenLabs, see `references/engine.md`.
5. **Draw `story.js`.** Read `references/engine.md` first, and look at `example/story.js`, which is a full film. Write your own over the copy in the project: a new place, new people, a new object.
6. **Look:** `node render.mjs check` lists the lines with their times and shows errors. `node render.mjs still` puts one picture per line in `sheet.jpg`. Open it and look at it. Then `node render.mjs still 12.5 30` for full size pictures of the busy moments.
7. **Render once:** `node render.mjs full`. A one minute film takes about 2 minutes on 2 cores and under a minute on a recent Mac. It only redraws the parts that changed.
8. **Check `out.mp4`:** pull frames across the whole length and look at them. Measure the sound with `ffmpeg -hide_banner -i out.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -14` (about -16 LUFS, peak under -1). If you cannot hear, say so and ask the person to listen once.

## The story

| Part | Time | What it does |
|---|---|---|
| The odd fact | 0 to 5 s | The first line is already strange, and the first frame already shows it. No hello, no "did you know" |
| The parable | 5 to 40 s | One place, one simple action that repeats, one thing that slowly changes. Each time it gets a little worse |
| The turn | 3 to 6 s | One small person or animal breaks the pattern, or it is too late. Leave a silence |
| The name | 4 s | "Psychologists call it ..." with the title on screen, and one plain sentence that explains it. Say "sociologists" or "economists" when the idea is theirs |
| Your life | 10 to 25 s | One or two modern scenes everybody has lived through |
| The last picture | 5 to 8 s | Back to the first place, changed. One sentence the viewer can use today |

For 15 to 25 seconds, keep every part but give each one or two short lines: about 45 to 65 words in all, one place, and one modern scene or none.

Rules that make it work:

- **One change you can see.** Water that drops, a wall that grows, lights that go out. If you mute the film, the change must still tell the story.
- **Things, not ideas.** "His back was breaking", not "he was unhappy".
- **Short sentences**, 4 to 14 words. Around 2.7 words a second.
- **Nobody is a cartoon villain.** The people in it act the way anyone would.
- **The accent colour means one thing.** In the example, amber is the light people carry: the lanterns, the windows, the girl who says the truth. Do not spend it on decoration.
- **Never use names, faces or lines from another creator's film.** Invent your own place, people and object.
- **No politics by default.** If the person wants a society example, keep it general and fair, with no real people.
- Quotes, numbers and study results only when you have checked them.

Ideas that fit, each one still to be checked before you write: pluralistic ignorance, the bystander effect, the sunk cost fallacy, the tragedy of the commons, survivorship bias, the Abilene paradox, Goodhart's law, the cobra effect, learned helplessness (the original theory was later revised), hedonic adaptation, normalization of deviance, the spotlight effect, Chesterton's fence, the broken window fallacy, the Streisand effect. Skip the boiling frog as a fact: real frogs jump out.

## Before it goes out

- Every line of the script has its own picture or its own camera move.
- Captions do not sit on faces. Move them with `captionY`.
- The first frame looks good as a still, because it is the cover.
- On TikTok, YouTube and Instagram, use the setting for AI content if the platform asks for it. The voice is synthetic.
- Everything in the film is made here: drawings, music, sounds. The voice is Kokoro (Apache 2.0) and the font is Fraunces (OFL), so both can be used in videos that earn money.
