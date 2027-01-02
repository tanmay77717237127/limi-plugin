---
name: 3d-explainer-video
description: Makes a one minute vertical 3D cartoon that answers a "what happens if" question ("If you bury a shipping container in your backyard, you get a secret bunker"), with cutaway scenes, a calm narrator, captions on the spoken words, fast camera whips on the cuts, soft music and a twist. Writes and fact-checks the story, makes one cast sheet and 15-20 matching stills, moves each one, records the narration and edits it all on the person's computer into a 1080x1920 MP4 and a cover. Shows the full price and waits for a yes before anything paid. Use when asked for a 3D explainer video, a "what happens if" video, a "how does this work" short, a 3D cutaway story or an explainer reel.
compatibility: Runs commands on a computer with ffmpeg and Python 3.10 to 3.14. Pictures and clips come from Limi, from VidLab with the person's own key, or from files they already have. The voice can be free.
---

# 3D explainer video

The format: a calm narrator tells a short "what happens if..." story over clean 3D cartoon scenes, most of them
cutaways (the ground sliced like a cake, a house cut open, a pipe in cross-section). White captions, 2-5 words at a
time. A fast blurry camera whip on every cut. A neighbor who laughs at the plan. A real fact near the end ("That's why
dry docks sit on rows of little blocks"). A twist in the last line. 55-75 seconds.

It works for any topic where something weird turns out to make sense: engineering, animals, food, old jobs, odd laws.

**Keep it a cartoon.** No realistic gore or injuries, no sexual content, no real person's face or voice, and no medical
advice. Leave out dares and anything dangerous to copy. Design your own characters, and never copy a creator's or a
channel's. Objects, buildings, food, nature and everyday science are the best topics.

You give this skill:
- **a topic or a "what happens if" idea** ("bury a shipping container as a bunker", "a town where every house has a
  basement pool", "why ships sit on blocks in dry dock"). `prompts/ideas.md` has 24 ready ones.
- optional: **your app or shop** for a call to action pill at the end ("Your app: link in bio").

You get back `video.mp4` (1080x1920, 30 fps, sound), `cover.jpg` and, when VidLab made the pictures, `cost.json`.

## Before you start: three ways to make the pictures and clips
Ask which one they want. The story, the plan and the edit are the same for all three.

| route | pictures and clips | narration | who bills |
|---|---|---|---|
| **VidLab**, this kit's own route | `shots.py` with their VidLab key: gpt-image-2 and seedance-1.0-pro-fast unless they pick others | `voice.py` with their ElevenLabs key | VidLab and ElevenLabs |
| **Limi**, when it's connected | Limi's tools, from this chat: read `prompts/limi.md` | a Limi voice, or the free one | the Limi balance |
| **Their own files** | stills and clips from any tool, saved as `clips/s01.mp4` and so on | their own recording, or the free one | nobody here |

The free voice is Kokoro. It runs on their computer and its licence allows business use.

**The price comes first, every time.** Get today's full price, say it, and wait for a clear yes before the first paid
picture, clip or voice. Never quote a price or a model's limits from memory:
- VidLab: `shots.py quote` asks VidLab for today's price of the whole plan. `cast`, `images` and `clips` stop at the price
  until you add `--yes`. Add it only after the person's yes.
- Limi: `getCost: true` on the same tool and settings, and `list_models` for models and limits.

One yes covers only what you priced. Remakes past that need a new one. In the worked example 10 of 29 stills were made
again, so price some spares.

## What you need
- ffmpeg, and Python 3.10 to 3.14
- For the VidLab route: a VidLab API key (vidlab.ai) in `VIDLAB_API_KEY` (or the path of a file holding it in
  `VIDLAB_KEY_FILE`), and an ElevenLabs API key in `ELEVENLABS_API_KEY` (elevenlabs.io, Profile, API keys). Have them check
  that their ElevenLabs plan has the characters left and allows business use.
- For the Limi route: Limi connected at `https://trylimi.com/mcp`

Never write a key into the run folder or print it.

Set up once, in the folder where the videos will live:
```bash
python3 --version   # newer than 3.14? Use python3.12 or another from 3.10 to 3.14 on the next line
python3 -m venv .venv && source .venv/bin/activate
pip install -r "<this skill's folder>/requirements.txt"
python "<this skill's folder>/scripts/lines.py" --get-voice   # only for the free voice: about 350 MB, once. Tell them first
```
Start every later command from that folder with the same two lines. Keep the quotes, so folders with spaces work:
```bash
source .venv/bin/activate
S="<this skill's folder>"
```
If you can't run commands here, say so now: you can still write the story and the prompts, but not make the finished film.

## The steps
One folder per video: `runs/<name>/`. Copy `$S/plan.example.json` to `runs/<name>/plan.json`. Every paid VidLab or
ElevenLabs call adds a line to `runs/<name>/ledger.jsonl`. `x` below is the name.

### 1. Write the story (Claude, $0)
Read `prompts/story.md` first. It has the beat structure and the rules. In short:
1. **Hook** = the whole video in one line: "If you [do the weird thing], you [get the surprising result]."
2. **Do it**: 1-2 lines of the plan going ahead. Second person ("you dig", "you pour").
3. **The foil**: a neighbor laughs, with one short quoted line.
4. **"But..."**: the first problem shows up as something you can see (a crack, a sag, water dropping).
5. **"You see,"**: the reason, with an everyday comparison ("like a parked truck", "like a beach ball in a pool").
6. **"So, you..."**: the fix. Then a second "But" and a second fix.
7. **"That's why..."**: the real-world fact this explains.
8. **Twist**: the last line pays off the foil or the hook. End on the line, no moral.

180-220 words for 55-65 s (the narrator runs about 3.4 words a second). Grade 3 words. Spell numbers out ("nine
high"). Every line must be something you can show. Check facts: find two sources that don't copy each other for the reason
and the "That's why" line, and read the sentence in each yourself. Drop any fact or number you can't back up. Show the
person the story with its links and wait for their yes. Save it as `runs/x/script.txt`, one sentence or two per line.

### 2. Narration
Pick one. Each writes `voice.mp3` and `words.json` (every word's start and end), which time the cuts and the captions.

**The free voice, $0:**
```
python "$S/scripts/lines.py" --script runs/x/script.txt --out runs/x/vo --kokoro am_michael
```
`af_heart` and `bm_george` are two others. It reads one line at a time.

**Their own recording, or a Limi voice:** one file for each line of `script.txt`, saved as `runs/x/vo/lines/1.mp3`, `2.mp3`
and so on. Then the same command without `--kokoro`.

**ElevenLabs, on their plan:**
```
python "$S/scripts/voice.py" --script runs/x/script.txt --out runs/x/vo        # says how many characters it will use
python "$S/scripts/voice.py" --script runs/x/script.txt --out runs/x/vo --yes  # after their yes
```
Default voice: Eric, a calm, smooth, American stock voice. `--voice <id>` for another. Never clone a real person's voice.

A good pace is 3.2-3.6 words a second: set `"tempo": 1.08` in the plan's `voice` block to speed the voice up in the edit
for free (no second take needed), or 1 to leave it. Word times from ElevenLabs are measured. The other two are exact for
each line and estimated inside it.

### 3. Shot list (Claude, $0)
Fill `plan.json`:
- `style`: the render look, the same words in every prompt. Ends with "no text, no letters, no numbers".
- `cutaway`: the cross-section words, added to every shot that says "cutaway" or "cross-section".
- `cast`: one line per character, prop and place (`HERO`, `NEIGHBOR`, `CONTAINER`, `SETTING`). `people` lists the
  humans, `props` the things that must NOT show up when a shot doesn't list them, `absent` what to say instead.
- `shots`: one per 1.5-5 s of narration. `say` = the exact words of the script it covers (all `say`s together must be
  the whole script, word for word, or the scripts stop and say where they differ). `image` = the still. `motion` = what
  moves in the clip. `cast` = who and what is in it.
  `"world": false` for analogy shots and far-away places (a cargo ship at sea, a beach ball in a pool).
About 60% of shots should be cutaways. Show the analogy literally (ten cars stacked on the lawn). Keep the camera at
the same height across a run of shots so the whips feel like one camera.
```
python "$S/scripts/shots.py" quote runs/x/plan.json      # VidLab: shot count, seconds of video, today's total. Makes nothing
```
Say the total, with the remakes, and wait for a clear yes. On Limi, get the price as `prompts/limi.md` says.

### 4. Cast sheet, then one ref per character
```
python "$S/scripts/shots.py" cast runs/x/plan.json --yes        # -> refs/cast.png
```
Look at it. gpt-image-2 usually draws everyone together in the setting instead of a plain sheet. That's fine and gives a
better look to copy, but **never use the whole sheet as the reference**: every shot then copies its layout (our first
batch had the neighbor in 13 of 18 shots, the hero twice in one frame and the container standing on the lawn when it
should be buried). Cut one ref per character instead (free):
```
python "$S/scripts/shots.py" crop runs/x/plan.json --box HERO=30,610,320,1610 --box NEIGHBOR=320,690,660,1510 \
  --box CONTAINER=640,730,1120,1210 --box SETTING=0,180,1152,600
```
Boxes are pixels of `refs/cast.png`. Keep each box clean (no slice of the next person). A shot gets only the refs of
who is in it, plus "only X appears, each exactly once" and "there is NO container above ground" lines.

### 5. Stills
```
python "$S/scripts/shots.py" images runs/x/plan.json --parallel 10 --yes        # ~2.5 min for 19
python "$S/scripts/sheet.py" runs/x/shots/s*.png --height 420 --cols 10 --out runs/x/stills_sheet.jpg
```
Look at the sheet yourself before paying for any clip, and show it to the person. Redo a shot (`--only s04,s07`) if:
someone is in it who shouldn't be, a person shows up twice, a buried thing is above ground, there are letters anywhere, or the shot doesn't show its line. A "content_policy" fail
is not charged: reword (we lost one on rising water around a box) and run it again.

### 6. Clips
```
python "$S/scripts/shots.py" clips runs/x/plan.json --only s03,s12 --yes   # test 2 first, look at them
python "$S/scripts/shots.py" clips runs/x/plan.json --only s01,s02,... --parallel 9 --yes   # the rest, ~2 min
python "$S/scripts/sheet.py" runs/x/clips/s*.mp4 --fps 1 --height 300 --cols 16 --out runs/x/clips_sheet.jpg
```
Clip length = the shot's narration span rounded to the nearest second (2 s minimum, or `--shortest` for a model that starts
higher). The edit stretches each clip to its exact span, and stops if a clip is missing, damaged, not 9:16, or less than
half as long as its line. Redo a clip if a face melts, text appears, or the thing that should move doesn't.

### 7. Edit
```
python "$S/scripts/build.py" runs/x/plan.json --preview   # half size, ~25 s: check the timing
python "$S/scripts/build.py" runs/x/plan.json             # video.mp4 + cover.jpg + captions.json + mix.wav, ~50 s
python "$S/scripts/sheet.py" runs/x/video.mp4 --fps 1 --height 420 --cols 12 --out runs/x/video_sheet.jpg
```
What it does, all in code:
- every clip stretched to its span, upscaled to 1080x1920, a slow push, pull or drift on each (8 moves in turn)
- a 3-frame motion-blur whip out and in on every cut (every third one vertical), so the camera feels fast
- a punch-in halfway through any shot over 3.8 s, so nothing sits still
- captions: Arimo (an Arial/Helvetica twin) 80 px, white, soft dark shadow, centered at 69% height, 2 lines max, beats
  broken on commas and periods, never ending on "a", "the" or "your", a lone "So," joins the next beat
- sound (`sound.py`): the narration, a soft major-key pluck and pad bed 22 dB under it, a whoosh on every cut. $0,
  nothing to license. On TikTok you can add a trending sound at low volume in the app.
- `"cta": {"text": "Your app: link in bio", "seconds": 3.5}` in the plan adds a white pill near the top for the last
  seconds. Leave it out for a pure story.

Look at the sheet and a few full-size frames. Captions must sit on the picture, never over a face: move them
with `"caption_y"` in the plan (1330 is the default, 1920 the bottom).

### 8. Receipt and side by side
```
python "$S/scripts/shots.py" receipt runs/x/plan.json      # VidLab route
python "$S/scripts/side_by_side.py" runs/x/first.mp4 runs/x/video.mp4 --out runs/x/side_by_side.mp4 \
  --left "First cut" --right "Final"
```
The second line is optional: it puts two versions of their own video next to each other, to choose between them.

Give them the video, the cover, the sources, what it really cost, and one line on anything you're unsure of. You can't hear
it, so ask them to listen once. Never crop, blur or cover an AI mark a tool puts on its pictures, and add the app's AI label
where its rules ask for one. Don't promise views.

## Gotchas
- The whole-sheet reference leaks its layout into every shot. Crop one ref per character (step 4).
- Say where everyone is in every shot ("He is alone on the deck", "Nobody is outside"). Unlisted people appear otherwise.
- A buried thing needs "the container is only underground, never on the lawn" in the shot, or it stands next to the hole.
- The same goes for the `SETTING` crop: if it shows the thing that gets buried, that thing turns up on the lawn. Crop it out.
- Describe a face by what it does ("raised eyebrows, round cheeks, a big closed smile"), or a laugh can come out sad.
- Edit-style wording ("change the box to...") makes gpt-image-2 copy the ref's framing. Always "Make a NEW shot with its
  own camera angle".
- For "the box drops INTO the hole and lands exactly here", use a model that takes an end frame too: `vl.py clip --end` with
  wan-3.0, wan-4-preview or gemini-omni on VidLab, or `endFrameUrl` on Limi.
- A shot shorter than the model's shortest clip still costs the whole clip. Merge tiny lines into the shot before or after.
- The narration's word list must match the shots' `say` lines word for word: `shots.py` stops when they don't.
- No text in any prompt ever reaches the picture: every word on screen is drawn by `build.py`.

## Worked example
`examples/shipping-container-bunker/`: "If you bury a shipping container in your backyard, you get a secret bunker."
The roof sags in the first rain (a container is only strong at its four corners, and ten cars of wet dirt on top), concrete
walls, then the whole box floats up out of the lawn (a beach ball in a pool), strapped to a slab ("That's why the fuel
tanks under every gas station are strapped to concrete"), and the neighbor who called it a dumpster bangs on the hatch
in the tornado. 59.8 s, 19 shots. `plan.example.json` has every setting, `script.txt` the story, `prompts-sent.txt` every
prompt sent, `vo/words.json` and `captions.json` the timing, `ledger.jsonl` and `cost.json` what that one run cost in
December 2026, which is not today's price.

What went into it: 1 cast sheet and 29 stills on gpt-image-2 at 2k (19 kept, 10 made again), and 19 clips, 58 seconds, on
seedance-1.0-pro-fast at 720p, first frame only. That clip model kept the faces and the houses the same as the still and
moved things like real objects: cars stacked and crushed a container, a concrete block rose out of a lawn, a beach ball
shot out of a pool.

## Files
| file | what it does |
|---|---|
| `scripts/voice.py` | ElevenLabs narration + every word's timing |
| `scripts/lines.py` | the free voice, or your own recordings line by line, + every word's timing |
| `scripts/shots.py` | the prompts as files, the quote, the cast sheet, the ref crops, the stills, the clips (in parallel), the receipt |
| `scripts/vl.py` | VidLab: balance, free quotes, images (new or with refs), clips (first frame or start+end), the ledger |
| `scripts/build.py` | the edit: stretch, camera moves, whips, punch-ins, captions, CTA pill, cover |
| `scripts/sound.py` | the music bed and the whooshes, mixed under the narration |
| `scripts/sheet.py` | images or video frames in one sheet, to check by eye |
| `scripts/side_by_side.py` | two versions of your video next to each other, no gap, black header |
| `scripts/common.py` | the caption font and the error messages the others share |
| `prompts/story.md` | the beat structure and the rules |
| `prompts/limi.md` | the same steps with Limi's tools |
| `prompts/ideas.md` | 24 story ideas ready to write |
| `plan.example.json` | the plan format, filled in for the example |

Font: Arimo (SIL Open Font License), in `assets/fonts`, kept as text.
