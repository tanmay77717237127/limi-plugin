---
name: hand-drawn-animation
description: Makes a 9 to 15 second hand-drawn 2D cartoon with AI, one odd character, flat color, thin ink lines and one small movement in each shot. Use when someone asks for a hand-drawn animation, a 2D cartoon, a doodle or indie-style animated clip, a quirky character video, or wants their shop, product or idea as a small drawn film.
license: MIT
compatibility: Needs a tool that draws from a reference picture and one that moves a picture. Limi has both. Joining the clips needs Node 18 or newer and ffmpeg.
---

# Hand-drawn animation

One odd character, three or four drawings, one small movement in each. The film is 9 to 15 seconds, silent apart from small sounds, and it ends on a joke that gets a second to land.

The steps below are the ones that made our two sample films. Keep the prompt words as they are and change only what's in brackets: most of them say what must **not** change, and that is what holds the style.

## Before you start

- **Drawing and moving cost money.** With Limi connected, call each create tool once with `getCost: true`, add up the whole film (drawings, clips and one or two second tries), say the total and wait for a yes. Never go over it without asking again.
- **Read `list_models`, never name a model from memory.** For drawings pick one that takes reference photos. For clips pick one that takes a first frame (`startFrameUrl`), makes sound and does 3 second clips. The cheapest that does all three is fine: this style needs little movement.
- **Without Limi**, use whatever picture and video tools are connected, or write the prompts out for the person to paste into theirs. Connect Limi at `https://trylimi.com/mcp`.
- Run `ffmpeg -version`. If you can't run commands here, say now that you'll hand over numbered clips to join in a video editor.

## 1. Agree on the idea

An ordinary job, done by someone slightly impossible, and one thing that goes wrong or right at the end. A moon-headed man irons clouds, and one floats away. With no idea from the person, offer three, one line each.

For a business, give the shop, the product or the job one strange helper. Use only what the person tells you: no invented prices, results or claims.

Write the shots before drawing anything, and get a yes:

1. **At work.** The whole character, doing the job.
2. **Close.** The hands or the detail.
3. **The face.** Nearly nothing happens. Leave it out if three shots tell it.
4. **The change.** The joke.

Design an original character. Describe a look in plain words, never "in the style of" a living artist, a studio or a show.

## 2. Draw the character

`create_image`, 9:16, one or two tries:

> Flat hand-drawn 2D cartoon. Thin, slightly wobbly dark ink outlines. Flat matte colours, no shading and no gradients. Small imperfect details, like a person drew it. One plain background colour and nothing else behind. No 3D, no text, no logos. [Who they are and one impossible thing about them]. [Two or three details: hair, clothes, skin color]. They are [doing one ordinary job]. Plain [color] background. Medium shot from the front.

Show it and wait for a yes. Every later drawing copies this one, so fix it now.

## 3. Draw the other shots

One `create_image` each, with the first drawing as the only reference (`referenceImageUrls`):

> Same character, same line style and same flat colours as the reference picture. Plain background in the same colour, nothing else behind. No shading, no 3D, no text. New shot: [the shot in one sentence].

Don't describe the character again. Do name any object that must still be there ("she sits on the same wooden bench"), or it can vanish.

Put the drawings side by side and look at them yourself. Check the color of every object, the number of things, hands, and that nobody floats. Redraw what's wrong before you pay to move it.

## 4. Move one thing in each

One `create_video` per drawing: the drawing as `startFrameUrl`, 9:16, 720p, 3 seconds, 4 for the last one. Make **one clip first**, look at it, then the rest.

> Keep the drawing exactly as it is: same lines, same flat colours, same plain background. Hand-drawn 2D animation on twos, held drawings, slightly uneven lines. The camera is locked and never moves. Only this moves: [one or two small movements, in order]. Everything else stays still. No morphing, no new objects, no 3D, no motion blur, no text. Sound: [two quiet sounds]. No music, no voice.

Movements that worked:

- the iron slides slowly left and right over the cloud, a little steam rises, and the moon face does one slow sleepy blink
- the heavy eyelids close slowly, stay shut for a moment, then open halfway again
- the cloud on the far right slips off its pegs and floats straight up out of the picture while he watches it

`wait_generations`, save the clips, and compare the middle and end of each with its drawing. If an object changed color or shape, don't rush to pay again: hold the drawing still in that place instead (step 5). In this style it looks like a choice.

## 5. Join them

```bash
node join.mjs film.mp4 1.mp4@0.2-2.8 2.mp4@0.2-2.5 3.mp4@0.4-2.8 4.mp4 --hold 1.5
```

- `1.mp4@0.2-2.8` uses that part of a clip. Keep 2 to 3 seconds of each and leave the last one whole.
- `drawing.jpg@1.4` holds a drawing still for 1.4 seconds.
- `--hold` keeps the last picture up, so the joke lands.

It sets 12 drawings a second, which is where the hand-drawn stutter comes from, evens out the sound and cuts straight from shot to shot.

It also saves `film-sheet.jpg`, two pictures for every second. Look at it: does the story read without sound, does the action finish, is anything a different color from shot to shot? Fix it, then hand over the film.

## 6. Hand it over

Give the film, what it cost and the prompts you used. Say which shots are held drawings, if any. Ask the person to listen once: you can't hear it.

- **Never remove, crop or blur an AI mark** a tool puts on its pictures or clips. If the person wants none, make the film with a tool that doesn't add one.
- Don't promise views.
- To keep the film in Limi, use `get_upload_link` and follow its steps.
