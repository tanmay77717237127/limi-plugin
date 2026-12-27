# Sound effects

A licensed UI effects pack (Ocular Sounds *Vector*, 250 files) is hosted on the Limi CDN, so any video can use it directly by URL. `sfx-library.md` lists every file with its link and length. This file says which sounds go where and how to place them.

## Contents
- Rules
- Starter picks
- Placing a sound on its frame
- Typing sounds
- Letting the user choose

## Rules

- **Sound only what the viewer can see.** A click for a grab that happens off-screen was heard as "clicks and clicks with nothing clicking". Every sound needs a visible cause on that frame.
- **Effects, not music, unless the user asks.** A music bed changes the whole feel; only add one the user picked or approved.
- **The user's ear decides.** You cannot hear. Choose candidates by name and by measurement (length, onset, brightness), then let the user pick (see Letting the user choose). Repeated blind picks were rejected as "very bad".
- **No hit on every cut.** The reference launch films put no extra sound on their cuts; a soft whoosh on a camera move is enough.
- **Even the loudness.** Normalise every file to the same peak (about -4 dBFS) so no effect jumps out; the mix should peak near -6 dB.

## Starter picks

Tested in a launch video. Base: `https://onai.b-cdn.net/sfx/vector/Vector%20-%20Designed/`

| Moment (visible on screen) | File (folder/name) |
|---|---|
| Typing, one key per letter | `Text/UIClick_TEXT-Fruity Writing 03` (a 6.5s run of keystrokes; cut single keys from it, see below) |
| An item carried across the screen | `Movement/Whoosh/UIMvmt_WHOOSH-Slide Appear` |
| An item landing in a drop area | `Tiles/UIMisc_TILES-Paper Tiles 01` |
| A camera move between screens | `Movement/Full Screen Transition/UIMvmt_TRANSITION-Airy Transition Fast` |
| A result appearing | `Pop-Up/UIAlert_POPUP-Liquid PopUp 02` |
| A visible click on a button | `Click/UIClick_CLICK-Click Selection Pointer 02` |

Each file name ends in `_Ocular_Vector.wav`; spaces become `%20` in the URL.

## Placing a sound on its frame

Most files start with a little silence and peak a few frames in. Start each sound early by the time to its peak, so the peak lands on the event:

1. Download and measure: `scripts/prep-sfx.py <url> <name>` saves `public/sfx/<name>.wav`, normalised, and prints its **lead** (frames from the file's start to its peak, at 30 fps).
2. In the video, start the sound at `eventFrame - lead - 1`. The extra frame covers the encoder delay: rendered audio lands about one frame late.
3. Keep every cue in one list per scene (`{ at, sfx }`) next to the timing it follows, and add the scene's start when you place it on the video's timeline, so a retimed scene carries its sounds with it.

Remotion's `<Audio>` can play the CDN URL directly; local files from `prep-sfx.py` are better, because they are normalised and their leads are measured.

## Typing sounds

Long typing files are one take of many keys. Cut single keystrokes out of them and play one per letter (or one per two or three letters when the text streams fast), rotating through 4-6 different keys so it does not sound like a loop:

```bash
scripts/prep-sfx.py "<typing file url>" key --keys 6
```

This finds the keystrokes in the take, cuts six of them into `key1.wav` … `key6.wav`, and normalises each.

Cut from the decoded sound, not with `ffmpeg -ss` on the file: seeking into a compressed or padded file produced empty clips.

## Letting the user choose

Make a short audition video: one candidate per slot (about 1.5s), with its moment and number large on screen ("Drop 3") and the file name below, 3-4 candidates per moment. The user replies like "drop 2, cut 4, typing 1". It costs one render and ends the guessing.
