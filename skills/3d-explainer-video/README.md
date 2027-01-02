# 3D explainer video

A skill for Claude Code that answers a "what happens if" question with a one minute 3D cartoon. Give it an idea ("bury a shipping container as a bunker"). It writes and checks the story, makes a cast sheet and 15-20 matching cutaway scenes, moves each one, adds a narrator, captions, music and fast camera whips, and ends on a twist. You get a 1080x1920 video with sound, and a cover.

## Install

1. Unzip.
2. Move the folder into `~/.claude/skills/`:
   ```bash
   mv 3d-explainer-video ~/.claude/skills/
   ```

## Use it

Open Claude Code in an empty folder and say:

> Use the 3d-explainer-video skill: if you put a pool on your roof, you get a sky pool. Show me the story and the full price before you make anything.

## What it needs

- [ffmpeg](https://ffmpeg.org/download.html) and Python 3.10 to 3.14, both free. Claude sets up the rest in the folder you opened.
- Something to make the pictures and clips. Pick one:
  - [Limi](https://trylimi.com/mcp), connected to Claude Code with `claude mcp add --transport http limi https://trylimi.com/mcp`
  - a VidLab API key in `VIDLAB_API_KEY` (vidlab.ai)
  - clips you already have
- A voice: the free one on your computer (about 350 MB, downloaded once), your own recording, a Limi voice, or ElevenLabs with your key in `ELEVENLABS_API_KEY`.

## What it costs

The story, the free voice, captions, music, camera moves and editing cost nothing. Pictures and clips are billed by Limi or VidLab, and an ElevenLabs voice by your plan there. Prices change, so the skill asks for today's full price and waits for your yes.

## If something stops

| It says | Do this |
|---|---|
| ffmpeg isn't installed | Install ffmpeg, then run it again |
| Python can't find numpy, PIL or kokoro_onnx | Run the install line it prints, inside `.venv` |
| The free voice isn't on this computer yet | `lines.py --get-voice`, once |
| The shots say 199 words, the narration has 202 | Fix the "say" line it points to in `plan.json` |
| clips/s03.mp4 is missing, too short or not 9:16 | Make or save that clip again. It lists every problem at once |

## What is tested

The free voice and the whole edit, on a Mac, with plain test clips. Paid pictures, clips and voices haven't been run by us, on Limi or on VidLab. Windows and Linux aren't tested.

## Credits and license

Shared with permission from its maker. Limi added a Limi route, a free voice, clearer errors and a price check before every paid step.

Use it free to make your own videos, including paid work. Ask before you republish the skill itself. See [LICENSE](LICENSE).

Captions use Arimo, SIL Open Font License, in `assets/fonts`. Installed by pip, not copied here: numpy (BSD), Pillow (MIT-CMU), kokoro-onnx (MIT), with espeak-ng and phonemizer (GPL 3.0). The Kokoro voice is Apache 2.0.
