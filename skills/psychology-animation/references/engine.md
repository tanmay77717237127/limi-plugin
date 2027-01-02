# The engine

## script.txt and cast.json

```
HOST: Every night, the whole village carried stones up a hill.
HOST: [0.5] Silence. Then, one by one, a hundred stones hit the ground.
```
`[0.5]` adds a pause in seconds before the line. Lines are numbered from 1: `L1`, `L2`.

`{"HOST":{"voice":"am_onyx","speed":1.08,"pitch":0.97}}`. Calm, low voices that fit: `am_onyx`, `am_fenrir`, `am_michael`, `bm_george`, `af_heart`. 

**Another voice** (optional). One recording per line goes in `lines/01.mp3`, `lines/02.mp3` and so on, and wins over the free voice. One long recording of the whole script, from a microphone or from ElevenLabs, is cut into the lines for you:

```
.venv/bin/python cut.py HOST=narration.mp3
.venv/bin/python voice.py
```

## story.js

```js
import {C, person, moon, sky} from './kit.js';
function hill(g, t, f) { /* draw the world at second t */ }
export default {
  accent: '#f2a93b',            // the one strong colour
  scenes: {hill, meeting},      // each one draws a whole world
  cuts: [[0,'hill'], ['L15','meeting',.7], ['L17','hill',.8]],   // moment, scene, seconds of fade
  camera: {hill: [[0,-560,120,1.55], ['L2end',470,-190,1.35], ['end',0,-300,.6]]},  // moment, x, y, zoom
  values: {wall: [[0,.1], ['L8',.26], ['L8end',1]]},   // numbers that change slowly
  title: {at:'L13:pluralistic', until:'L14end', lines:['Pluralistic','Ignorance'], y:.22},
  strong: ['moon','alone'],     // caption words in the accent colour
  captionY: .70, captionSize: 62, captions: true, tail: 2.4, music: true,
  sounds: [[0,'night',.9], ['L2-.2','stone',.8], on => [[on('L5')+1,'boom',.5]]],
};
```

**A moment** is a number of seconds, or `L7` (line 7 starts), `L7end`, `L7:raised` (the word "raised" in line 7), `end`, and any of them with `+.4` or `-.2`. Always tie things to words, never to seconds, so a new voice keeps the film in sync.

**The camera** looks at the point x, y. The picture is 1080 wide and 1920 high, so with zoom 1 you see x from -540 to 540 around it. It glides through all the points without stopping. Give every scene at least two points. Zoom 0.6 is the whole place, 1.2 is a group, 2.3 is one person. To put the ground in the lower third, set y about `190/zoom` above the ground.

**In a scene**, `f` gives you:
- `f.v('wall')` the value now
- `f.since('L10')` seconds since that moment, negative before it
- `f.k('L4','L4end')` 0 to 1 between two moments, smooth
- `f.on('L4')` the second of that moment
- `f.left f.right f.top f.bottom` the edges of what the camera sees, `f.sees(x, r)` to skip what is outside
- `f.cam.x f.cam.y f.cam.z`. For depth, draw far things inside `at(g, f.cam.x*.3, 0, 0, 1, g => ...)`: they move slower

Draw from back to front: sky, stars, moon, far hills, trees, the big object, the ground, people, light. Fill the sky and the ground from edge to edge using `f.left` and `f.right`.

## kit.js

**person(g, t, {...})** 200 high, feet at x, y.
- `x y s dir(1 or -1) seed` (the seed picks clothes, skin and hair)
- `pose` and `to` with `k` from 0 to 1 to move between two poses. Names: stand carry back kneel sit up point talk think sad laugh raise give hide hug. Or give your own: `{hip, lean, head, fL, fR, hL, hR}` (feet from the ground, hands from the shoulders, front is positive x)
- `walk: .9` steps a second, `stride`. Move x yourself, about `walk * stride * 2` a second, or the feet slide
- `coat pants skin hair style(short long bun bald) hat(wide cap chef hood top crown) hatColor beard apron scarf dress jacket old kid eyes:'closed'`
- `hold: (g, p) => ...` draws a thing in the hands. `p.hand`, `p.back`, `p.shoulder`, `p.hip` are points
- `lantern: 1` or `'back'`, `lit`, `ghost: .9` for a dashed copy that shows what somebody really feels

**Places:** sky stars moon cloud hills tree(round pine bare) grass buried house windowLit skyline fence lamp water fish bird table chair door stone stoneWall lantern bubble

**Air:** glow rain(snow with the last value 1) smoke dust

**Your own shapes:** `S(g, path, fill)` a filled SVG path with the thin line, `L(g, path, strength, width)` only the line, `ell box` make paths, `at(g, x, y, turn, scale, draw)`, `mix dark light rgba grad`, `ss(t,a,b)` smooth step, `hash(n)` a fixed random number, `wob(t, speed, shift)`. Never use Math.random: the film would flicker.

## Sounds

`stone steps night bell murmur low laugh water fire wind rise boom thunder` and more: the full list is in `audio.py` (search for `'stone'`). The number after the name is the volume, 0 to 1. Add your own in the same place: each one is a line of numpy.

The slow dark music is made in `audio.py` and gets louder toward the end. Use `music: false` to leave it out.

## If something is wrong

- *Cannot read the moment* or *does not say*: the word is not in that line. Look at `script.txt`.
- A number read badly by the voice: write it in words, or `{1986|nineteen eighty six}` to show one thing and say another.
- A letter on screen looks like another font: the font here covers English and Western European letters only. Put a font for your language in `fonts/Fraunces.css`.
- Feet slide: match `walk` and `stride` with the speed of x.
- The picture feels empty: more zoom, or `buried(...)` in the ground.
- Too slow to draw: skip what is outside with `f.sees`.
