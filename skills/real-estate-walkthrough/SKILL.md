---
name: real-estate-walkthrough
description: Turns a property's floor plan into a photorealistic walkthrough film with Limi, with every room at its real size and place. Use when someone sends a floor plan, site plan or CAD drawing and asks for a 3D walkthrough, a property tour, a fly-through, an architectural film, or a video of a house, villa, flat or office that is not built or not furnished yet.
---

# Real estate walkthrough

## What this does

A video model asked for "a walk through a villa" invents the villa. This skill gives it the real one to follow:

1. You build the property as a rough 3D model, called the blockout, from the floor plan at real size: flat-coloured boxes for walls, floors and furniture.
2. You move a camera through it along the path the user wants and render that as a short clip.
3. Limi turns the clip's first frame into one real-looking photo. That photo sets the look: materials, furniture, light.
4. Limi renders the blockout clip again as a real film, following the clip for where everything is and the photo for how it looks.

The blockout is where accuracy comes from. The film can only be as true to the property as the blockout is.

Asking for the walkthrough is the go-ahead to make it. Run the whole job to the end without stopping to ask, except where this skill says to ask.

Every Limi tool named below is on the Limi connector (`Limi:create_image`, `Limi:create_video` and so on).

## What they send

| Kind | What it looks like | What to do with it |
|---|---|---|
| Floor plan with sizes | a plan with written room sizes, wall lengths or a scale bar | build the blockout from it |
| Floor plan with no sizes | rooms drawn, nothing to measure from | ask for one real measurement, like the width of one room. A guessed scale gives rooms the wrong size, and the film sells a property that does not exist |
| Camera path | a line drawn on the plan, or words ("front door, through the living room, end at the kitchen sink") | follow it. With none, choose a path a visitor would walk and say which |
| Look references | photos of the decor, materials or furniture they want, a mood board, an earlier render | the look photo copies them |
| No look reference | | choose a look that fits the property and the place, and say what you chose in the plan |
| Heights | a section drawing, or ceiling heights written on the plan | use them. With none, use 2.7 m ceilings and say so |
| Their own blockout clip | a rough 3D clip they exported from Blender, SketchUp or similar | skip the build, use their clip, and take its first frame |
| Photos of a room that exists | a real, furnished room they want moving | this skill is not needed: one `Limi:create_video` with the photo as the first frame |

When the user says what a file is for, take their word. If you cannot tell whether a picture is the plan or a look reference, ask about that picture.

## Steps

1. **Read the plan.** Find the scale: written sizes first, the scale bar second. List each room the camera will see with its size in metres, and where its doors, windows and glass walls are. Convert feet to metres.
2. **Choose the shot.** The path, the length in seconds and the frame shape. One clip is one unbroken move. A walking pace is about 1.5 m of path for each second, so a 15 second clip covers 20 to 25 m. Take the model's longest clip from `list_models`.
3. **Say the plan in one short message, then carry on without waiting**: the rooms on the path, the path, the length, the look, anything you assumed, and the film's price from `create_video` with `getCost` true.
4. **Write the scene file**, following `references/scene-file.md`. Build what the camera sees on this path and what shows through glass; leave out rooms behind closed walls.
5. **Check the blockout before rendering it.** `python3 scripts/render_blockout.py scene.json out --check` writes `out/plan.png` (a top view with the path) and `out/sheet.jpg` (eight frames along the path). Look at both:
   - `plan.png` beside the floor plan: every room, wall, opening and piece of furniture is where the plan has it.
   - `sheet.jpg`: the camera stays inside the rooms, looks at what the user wanted to show, and ends on the right thing.
   - The script prints a warning for each thing the camera passes through.

   Fix the scene file and run the check again until all three are right. This costs nothing; a wrong blockout costs the whole film.
6. **Render the blockout clip.** The same command without `--check` adds `out/blockout.mp4` and `out/first.png`.
7. **Put the clip and the first frame in the workspace.** `get_upload_link` with `maxFiles` 2, then follow its steps for `blockout.mp4` and `first.png` with `curl`. If your sandbox cannot reach the upload link, give the user the two files and open `upload_file` for them to drop them in.
8. **Make the look photo.** One `create_image` request:
   - `referenceImageUrls`: `first.png` first, then their look references
   - `model`: `gpt-image-2.6-flare`, `imageSize` `2K`, the blockout's frame shape as `aspectRatio`
   - `prompt`: write it yourself. What we want: the blockout frame as a real photograph of the same room, with the camera and every wall, opening and object exactly where the blockout has them, the materials, furniture style and light of the look references, and nobody in the shot. Say what each plain block is ("the green ball by the glass is an olive tree"), because the image maker cannot tell a tree from a lamp in a blockout.

   Look at it with `preview_image` beside `first.png`. It passes when nothing has moved, been added or been dropped. If it misses, make it again once with the prompt changed to put right what missed.
9. **Render the film.** One `create_video` request:
   - `videoReferenceUrls`: the blockout clip
   - `referenceImageUrls`: the look photo
   - `videoModel`: `higgsfield/magi-2`, `duration`: the blockout's length, `aspectRatio`: the blockout's frame shape, `generateAudio` false
   - `prompt`: write it yourself. What we want: the blockout clip as a real architectural film, following it exactly (the same single camera path, speed and framing, every object in the same place, size and shape, no cuts), with the materials, light and colour of the look photo. Then walk through the areas in the order the camera meets them and say what each block becomes and what it is made of, ending with what the last frame lands on. The look photo shows only the first view, so the areas after it get their look from these words. Say which walls and floors stay bare too, because the film fills an empty wall with furniture of its own. Name the clip and the photo the way the model's `promptReferenceToken` in `list_models` shows.
10. **Wait**: `wait_generations` with the id, again until it is done. A film takes several minutes.
11. **Check the film.** If you can download it, pull frames at the times `sheet.jpg` shows and compare them pair by pair: the same view, the same objects, nothing invented, nothing melting. If it misses, render once more with the prompt changed to put right what missed. One correction, so a film that will not come right does not eat the user's credits. If you cannot pull frames, say in the report that the film is unchecked.
12. **Show the film and report**, in the same turn: one `get_generations` call. Say what was made, what was assumed, what was corrected and what still misses.

When a call goes wrong:

- A timeout on a create call: send the same call again with the same `idempotencyKey`, so nothing is charged twice.
- A request refused for lack of credits: stop and tell the user what was made and what was not.
- The model is busy or refuses the clip: read the refusal, fix what it names (the clip's length or size), and send again once.

## More shots of the same property

Keep `scene.json` and the first look photo. For each new shot, add the shapes its path needs, render a new blockout clip, and make its look photo with the first look photo among the references, so every room belongs to the same house.

A tour longer than one clip is several clips. Break the path at a doorway, and start each clip where the last one ended, looking the same way, so they cut together.

## Examples

<example>
Files: 1 a villa floor plan with room sizes and a scale bar, a red line drawn from the front door to the kitchen. 2 a photo of a living room with a teak ceiling and terracotta sofas.
Request: "Make a walkthrough along this path, in this style."

- 1 is the plan and the path, 2 is the look reference.
- Message: "Building the great room (22.8 by 9.8 m, 5 m ceiling) from your plan. The camera walks from the front door past the living and dining areas to the kitchen window: 24 m in 15 seconds, 4:3. Look: your photo. The film costs 472 credits."
- Scene file, check, fix the dining table that sat 1 m too far east, check again, render.
- Upload, look photo from the first frame and photo 2, film from the blockout clip and the look photo.
- Wait, compare frames, show the film and report.
</example>

<example>
Files: one flat's floor plan, sizes in feet, no path, no photos.
Request: "3D tour of this apartment."

- Convert the sizes to metres. No heights given: 2.7 m ceilings.
- Message: "Building the entry, living room and kitchen of the flat. No path was drawn, so the camera walks in from the front door, crosses the living room to the balcony doors and turns to the kitchen: 14 m in 10 seconds. No look was given, so I am using warm modern: oak floor, white walls, linen sofa. Ceilings assumed at 2.7 m."
- The rest as above.
</example>

<example>
Files: a hand sketch of a house layout with room names and no sizes or scale.
Request: "Make a walkthrough video."

- Nothing to measure from.
- Message: "I can build this at real size once I have one measurement. How wide is the living room, wall to wall?"
</example>

## Common mistakes

| Mistake | What happens | Do this |
|---|---|---|
| Film made from words alone, with no blockout clip | the model invents a different house | always send the blockout clip |
| Scale guessed from a plan with no sizes | rooms come out the wrong size | ask for one real measurement |
| Blockout rendered without the check | a wall or sofa in the wrong place is paid for in the film | run `--check` and look at `plan.png` and `sheet.jpg` first |
| Camera path through furniture or a wall | the film melts the object as it passes | fix every warning the script prints |
| Everything one grey | the film cannot tell a sofa from a counter | give each kind of thing its own flat colour |
| Look references sent with the film instead of the look photo | another room's layout leaks into the film | the film gets the blockout clip and the look photo only |
| Blocks left unnamed in the prompts | a tree comes out as a lamp | say what each plain block is |
| The film re-rendered again and again | credits run away | one correction, then report |
