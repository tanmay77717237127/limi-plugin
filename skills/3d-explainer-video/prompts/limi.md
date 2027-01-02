# The same steps with Limi

Use this when Limi is connected (`https://trylimi.com/mcp`). The story, the plan and the edit don't change. Limi makes the
pictures, the clips and, if they want one, the voice. Every create tool spends the person's Limi balance.

## Models and price
1. `list_models` with type image and needs `reference-photos`: pick one that draws 9:16. Then type video: pick one with 9:16,
   `image-to-video` in `inputModes`, and a `minDurationSec` close to most of your shots. Read every limit there, never from
   memory. No sound is needed: the edit doesn't use the clips' own sound.
2. Work out the clip lengths, free:
   `python "$S/scripts/shots.py" prompts runs/x/plan.json --shortest <minDurationSec>`
3. Price everything before making anything. Call `create_image` (cast sheet), `create_images` (all stills) and
   `create_videos` (all clips, without `startFrameUrl` for now) with `getCost: true`. If a call takes fewer shots than you
   have, split it and add the totals. Add spares: about ten stills and two clips.
4. Say the full total and what it covers, and **wait for a clear yes**. If prices are hidden in their workspace, say that and
   ask first all the same. If a later price comes out higher, ask again.

## Voice
The free voice costs nothing. For a Limi voice: `list_models` with type audio, `show_voices` so they can listen, then one
`create_speech` for each line of `script.txt`, same voice and settings, priced with `getCost: true` first. Save each one as
`runs/x/vo/lines/1.mp3`, `2.mp3` and so on, then run `lines.py` without `--kokoro`.

## Cast sheet
`create_image`, 9:16, with the words in `refs/cast.txt`. `wait_generations`, save the picture as `refs/cast.png`, then look at
it and crop it as step 4 says. Send each crop to Limi with `get_upload_link` and its steps; the last step gives its link.

## Stills
Run `shots.py prompts` again, now that the crops exist: it rewrites each prompt and prints which refs go with it. Then
`create_images`, one request for each shot: the words in `prompts/s01.txt`, 9:16, and that shot's crops in
`referenceImageUrls`, in the order printed. Give the call an `idempotencyKey`, and use the same key again if it times out.
`wait_generations`, save each one as `shots/s01.png`, make the sheet, and **look at every still before paying for a clip**.

## Clips
`create_videos`, one request for each shot: `startFrameUrl` is that still's link, `prompt` is `prompts/s01_motion.txt`,
`duration` is the length printed, 9:16, and `generateAudio` false if the model has a sound switch. Get the price again with the
real settings. Make two first and look at them, then the rest. Save each one as `clips/s01.mp4` and go on to step 7.

A shot Limi refuses or that fails isn't charged: change the words and try that one again.

To keep the finished video in Limi: `get_upload_link`, then its steps.
