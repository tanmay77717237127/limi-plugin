# UI motion promo: how to use it

Turns your app's real screens into a polished launch video (drag and drop, typing, a smooth camera, results arriving), rendered to a 4K MP4 with Remotion.

## What you need

- A coding agent on your own machine: Claude Code, Codex, Cursor, Gemini CLI or VS Code. It does not run in Claude or ChatGPT on the web.
- Node 18 or newer, ffmpeg, and Python 3 with numpy. On a Mac: `brew install node ffmpeg && pip3 install numpy`.
- Internet access while it works (it installs Remotion and loads sounds and fonts).

## Install

**Claude Code**: unzip into your skills folder.

```bash
unzip ui-motion-promo.zip -d ~/.claude/skills/            # for you, in every project
# or, for one project (the whole team gets it through git):
unzip ui-motion-promo.zip -d <your-app-repo>/.claude/skills/
```

**Codex**: unzip into `~/.codex/skills/`. Codex runs with the network off by default; allow it for this task, because the skill installs packages and downloads sounds.

**Other agents**: put the `ui-motion-promo` folder where your agent loads skills, or point it at `SKILL.md` and ask it to follow it.

## Run it

Open the agent **inside your app's repo**, so it can read your real screens, colours, fonts and logo. Then ask in plain words, for example:

- "Make a 15-second launch video of our upload flow: drag the product photo in, then show the result. Light mode, our real UI."
- "Make a motion video like this ad: <link>. Show someone dragging two photos in and the shot coming back."
- "Animate our CRM board: a deal moves from Qualified to Won. 10 seconds, vertical."

The agent will look through your repo first, then ask one short message for anything it could not find (usually your logo, the real photos or data to show, and a reference video if you have one).

## What you get

- `out/promo-v1-4k.mp4` (4K, 60 fps), then a new numbered version for every change, so you can always go back.
- A short report: what changed, which frames it checked, and what it has not watched end to end.

## Giving feedback

- Name the version: "v3 is better than v4, keep v3's drag."
- Say what feels off in plain words: "too fast", "the camera moves too much", "the card should come in from below".
- Sound: it makes a short audition video with numbered options; reply like "drop 2, typing 1".

## Sounds

250 licensed UI sound effects are hosted at `https://onai.b-cdn.net/sfx/vector/` (full list in `references/sfx-library.md`), so videos can use them without downloading a pack.
