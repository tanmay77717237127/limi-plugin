# Using Limi

Limi is connected at `https://trylimi.com/mcp`. It adds voices, music, pictures and video. The film itself is drawn free on the computer.

**Every create tool spends the person's balance.** Call it once with `getCost: true`, say what it makes and the price, and wait for a yes. Never name a model from memory: read `list_models` for what exists today and what each can do.

## Voice

1. `list_models` with type audio, and `list_voices` with a model, for the voices. Offer two or three that suit the story. `show_voices` lets the person listen.
2. One `create_speech` per line in `script.json`, same voice and settings for all. One file per line keeps the timing exact, and one bad line can be made again alone.
3. `wait_generations`, then save each `audioUrl` as `audio/<name>.mp3`.
4. `node film.mjs words`, then `mix`.

Write numbers and years the way they are said ("nineteen ninety-one") if the voice reads them wrong, and keep the same number of words in `script.json`.

If the download is blocked, your sandbox can't reach Limi. Give the person the links and ask them to attach the files to the chat.

## Music

`create_music` for an instrumental a little longer than the film. Save it in `audio/` and call `song("audio/music.mp3")` in `mix.py` in place of the small band. The voice stays on top by itself.

## Pictures

- **A character sheet** to draw from: `create_image` of the lead, front view, plain background, flat cartoon shapes. Show it, agree on it, then rebuild it in `src/cast.ts`. The code version is the one that stays the same in every shot.
- **A picture inside the film**, such as a poster or a cut-out character: save it as a PNG and load it with `kit/pictures.ts`.
- **Their own product**: `list_products` or a photo they send. Use their real picture on a card rather than redrawing a logo.

## With no computer to draw on

Some chat apps can't run the template. The same story can still be made with Limi's video tools. It will look like an AI video, not like the drawn films, so say that before you start.

1. Agree on the script as usual. Keep it to what fits: `list_models` gives each video model's longest clip and whether it makes sound.
2. Make one picture of the lead with `create_image` and get a yes on it. Pass it as a reference to every clip, so the lead stays the same.
3. **One clip if the story fits in one.** Write the beats into the prompt in order, with the spoken line for each and a last moment that holds still.
4. **More than one only if you can join them.** Check that `ffmpeg` runs and that you can download the clips. Then make one clip per beat, trim each to its best part, and join them with the voice and music over the top:
   ```bash
   printf "file '%s'\n" 1.mp4 2.mp4 3.mp4 > list.txt
   ffmpeg -f concat -safe 0 -i list.txt -i voice.mp3 -map 0:v -map 1:a -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -shortest joined.mp4
   ```
   If you can't join them, hand over the clips numbered in order and say they still need joining in a video editor.

Price the whole set before the first clip, not one at a time.

## Saving the film to Limi

`get_upload_link`, then its steps, with `out/film.mp4`. The last step gives the link to send. If the film is over the size the tool allows, render it again with `--scale 0.667`.
