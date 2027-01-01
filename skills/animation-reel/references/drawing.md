# Drawing the film

`src/` is your film, `kit/` is the toolbox. Change `src/` freely. Touch `kit/` only to add a missing tool. Sizes are in metres; people are about 1.4 tall, with their face at about 1.1. x is right, y is up, z comes towards us.

## Where things are

| File | What it gives you |
|---|---|
| `src/cast.ts` | your people, as plain numbers and colours |
| `src/sets.ts` | your places and props |
| `src/story.ts` | shots, camera, acting |
| `kit/rig.ts` | 16 `FACES`, 13 `POSES`, `walkPose`, `runPose`, `faceAt` (a face on any object) |
| `kit/people.ts` | `HAIR` styles, `bowtie`, `buttons`, `stranger(n)`: a different passer-by for every number |
| `kit/stage.ts` | `s.person`, `s.card` (any flat drawing), `s.burst`, `s.puff`, `s.glow`, `s.shadow` |
| `kit/setkit.ts` | walls, floors, tables, chairs, lamps, windows, curtains, shelves, plants, picture frames, painted surfaces |
| `kit/paint.ts` | outdoor surfaces: grass, cobbles, stone, planks, brick, roofs, house fronts, water, clouds |
| `kit/build.ts` | `Batch`, `boxGeo`, `quad`, `lam` for props of your own |
| `kit/lights.ts` | light presets: `day`, `golden`, `dawn`, `hall`, `evening`, `morning` |
| `kit/time.ts` | `wordsOf`, `captions`, camera moves, easing |
| `kit/pictures.ts` | picture files inside a scene, such as a character made in Limi |
| `tools/sound.py` | effects (`boing`, `thud`, `whoosh`, `pop`, `ding`, `claps`, `squeak`, `bell`, `honk`, `munch`) and a band (`bass`, `pluck`, `mar`, `reed`, `brush`, `kick`) |

## Acting

```ts
face: actFace(f, [[T.empty, "happy"], [sad, "sad", 6]])            // frame, face, frames to change over
pose: actPose(f, [[T.cam, "hips"], [hit, "orderOne", 8]])          // dips the other way first, overshoots, settles
face: actFace(f, [[0, { base: "smug", mo: 0.5 }]])                 // start from a face and change one number
```

- Change the face on the word that matters. Move the body 2 to 4 frames before the face.
- `dir` is where they face: 0 towards us, 90 to the right, 180 away. `watch: [x, y, z]` turns head and eyes to a point.
- `hands: ["open", "point"]` is their left hand, then their right. `hold` draws a thing in a hand.
- A prop can be a character: put `faceAt` on a card in front of it, as the coffee pot does.
- Give a crowd different start times, so they don't move as one.

## Camera

`D(position, lookAt, push(f, start, 0.002), { fov, c })` is a slow creep in. No shot is ever fully still. `c` is how soft the background is: 0 sharp, 5 medium, 9 close-up. A kick on an impact: `camera(keys, f, [[frame, 2]])`. Cut between shots; use `xf: 8` on a shot only for a change of time.

## Keep clear

- Captions sit at y 1206 of 1920. Keep faces and the joke above y 1150. Apps cover the bottom 400 and the right 180 below y 840.
- A title goes at y 170 to 400, on screen only for the hook.

## Things that will bite you

- People and cards are flat. Keep them 0.3 m in front of solid things, or the thing's ink lines draw over them.
- Don't stand someone inside a table's edge. Put them in front of it, or well behind.
- Blinks are automatic. Set `lid: 0` on a big reaction so it can't land on one.
- Walls close to the action block the light. If a room goes dark, build the walls in their own batch with `b.build(group, false)`.
- `lam`, `tex` and `picture` keep what they made under its name. Two different things need two different names.
- At most 8 lamps per shot. Lamps light people as well as the room.
- Every frame must come from `f` alone. No `Math.random`, no clock: parts are drawn out of order. Use `hh(i)` for a steady random number.
- Words in the script are found without their punctuation: `w("sell", "pounds")`. The second "empty" in one line can't be found by name; pick another word.
