# Polish rules

Every rule here came from a version that looked cheap and was sent back. Each has its reason, so you can handle cases it does not name.

## Contents
- Size and framing
- Type and colour
- Icons and logos
- Cursor
- Drag and drop
- Motion blur
- Easing and timing
- Pacing and sync
- Camera
- Transitions
- Text on screen
- Work in progress and results
- Restraint
- Sound
- Chat flows
- Images
- Checking your work

## Size and framing

- **Build the UI at the size it will be seen.** Text 19-27px, icons 22-28px, rows about 66px on a 1920x1080 canvas. Building at real screen size (13px text) and zooming 2x made text soft and spacing uneven.
- **Let the UI fill about 90% of the frame height.** At 70% it read as tiny and far away. A result card should also fill the height, and keep that size from loading to done; a card that shrinks or leaves a blank band when its header goes looks broken.
- **Render at 4K and 60 fps.** `--scale=2` keeps small text sharp after compression; 60 fps makes camera moves and drags smooth. The template writes timings in 30 fps frames and doubles them (`TIME_SCALE`).
- **Do not put `overflow: hidden` on a scaled scene root.** It clipped a dragged photo at the scene edge.

## Type and colour

- **Load the font with its weights** (`loadFont("normal", { weights: ["400","500","600"] })`). Without them the browser fakes bold.
- **Headings are softer than you think.** Weight 550-600 in near-black (`#0D0D0D`) or dark grey (`#2F3337`), descriptions lighter (`#8B9096`). Pure black at 30px looked heavy.
- **One type size and one ink colour per role, the same in every scene.** Mixed blues and blacks on the closing lines read as unfinished.
- **Plain white page unless the product is dark.** Ambient colour glows and vignettes behind the UI were removed: "keep the bg white only".
- **Match the product's theme.** A dark video of a light product looks like a different app.

## Icons and logos

- **Use the product's own icon set, one stroke width.** Hand-drawn SVG icons came out uneven.
- **Use the real logo file, and only where asked.** A logo placed beside the closing line was removed; the end line stood better alone.
- **Equal spacing, aligned edges.** 24px icons with 24px gaps read as one row.

## Cursor

- **Draw it in screen space**, outside the camera layer, so it stays one size.
- **A macOS pointer, about 38x52px, dark fill, white outline, no shadow.**
- **Lock it to what it drags**: compute the item's grip point after its own rotation and scale every frame.
- **Click spring:** shrink about 15% on press, spring back on release.
- **Blur it with what it holds**, centred (see Motion blur).
- **After a drop, let go one beat later, glide off, then fade.**
- **A pure function of the frame** (`cursorAt(f)`), so `cursorAt(f-1)` gives its speed.

## Drag and drop

- **One continuous move from off-screen to the drop**, on the drag curve: it builds, peaks mid-way, glides into the drop. Each carry about 1.2s.
- **Carry it at its final size.** An item that grew or shrank as it landed was the first thing noticed; only a small lift (about 5%) and a lean of 2-6 degrees ease away on landing.
- **Dragged photos are cards with a slim glassy edge:** a 2px semi-white rim and a 1px faint outer hairline, kept after the drop, no shadow. A thick white frame looked clownish; a bare see-through cutout of a product looked wrong when the photo has a white background. Carry the real photo.
- **The drop hint stays until the card covers it.** Fading it early left an empty box before the drop; the opaque card hides it on landing.
- **Show the × after it lands**, then hold (see Pacing and sync).
- **No highlight border on the drop area.** It was removed every time.
- **Two drops: one from each side** (product from the left, inspiration from the right) into two boxes side by side, so each item travels a clear path.

## Motion blur

- **Sample around the present, not behind it.** Draw the mover at about 16 moments from half a frame before to half a frame after, and average them (`MotionBlur` in `src/light.tsx`). Remotion's `CameraMotionBlur` samples only the past, so it trails and reads as lag.
- **Only while it moves fast** (above about 6px a frame).
- **Camera moves blur along their direction only** (an SVG `feGaussianBlur` with `stdDeviation="x 0"`), proportional to speed, so the screen smears and lands sharp.

## Easing and timing

- **Three curves for three jobs.** Pop into place: strong ease-out `(0.23, 1, 0.32, 1)`. Carried by the cursor: drag curve `(0.4, 0, 0.2, 1)`. Camera move between screens: `(0.87, 0, 0.13, 1)`, measured from the Astra ad as a slow start, one very fast frame (about 200px) and a long soft settle; that slow-fast-slow is what feels produced.
- **Check a curve by its per-frame movement.** A spike then near-zero frames is a stall.
- **No bounce.** Things that arrive glide to rest on the strong ease-out, with no overshoot. Spring overshoots on entrances were called "AI bounce"; Astra's pieces travel a short way and settle softly.

## Pacing and sync

- **Every motion finishes before the next starts.** The camera moving while a drag was still landing, or a drag starting during the camera move, read as "not synced". Order: camera lands, the drag runs, the item lands, its × shows, hold about 0.6s (Astra holds 0.6s after its drop), then the camera moves on.
- **Start the next beat after the camera has landed**, not on the same frame.
- **The last frame holds still** for 1.5-2s. A drifting final frame was called "not good".
- **Slow where the viewer reads, quick where they wait**, and pace with holds, not by speeding motion.
- **No state lasts past about 2s**, measured from Astra: 0.6-0.8s holds, about 2s for a list filling, each camera move about 0.7s. A 7.5s loading screen felt long; split long work into short steps (about 0.6s each) and a 1.2s build.
- **Length:** a hook + two drops + work + result + link landed at about 13-15s.

## Camera

- **Never zoom.** Push-ins read as generated and were removed. Keep one fixed zoom for the whole film.
- **One continuous shot, not clips.** Lay the screens out on one big page and move one camera across it: right into the next screen (it swipes in from the right), then down for a closing screen (the card goes up, the text rises from below). Fades and stitched cuts read as "editing clips together".
- **Between moves the camera is still**, like Astra's (still 74% of its UI shot). Life comes from the content: drags, typing, the loading glow, the build-up, and pieces arriving on their own. A per-frame creep pushed a long screen visibly off-centre, and a slow drift on the title and the finished result was rejected.
- **No 3D tilt.** A tilting plane was rejected.
- **Pieces arrive on their own, not only with the camera.** As the camera lands, each card rises in from below (about 120px over 0.7s on the strong ease-out), blurred along its travel while fast, settling softly with no bounce; several cards stagger about 5 frames apart, and a card's inner header blurs in after it. A screen that only slid in with the camera felt static; Astra's cards and table each move on their own.

## Transitions

- **The camera move is the transition** (see Camera). Avoid crossfades (two UIs at once look muddy), focus-pull dips and colour washes; they read as edits.
- **No empty frames.** An out-then-in cut left blank frames between screens; with one camera on one page there are none.

## Text on screen

- **One line per screen, plain words.** "Introducing Wings" opens; the close is the address alone (for example `trylimi.com/wings`), typed. Extra lines like "No account needed" or "Free product shots" under the title were removed.
- **Typing is letter by letter like a person or an LLM**, about 15 letters a second with uneven gaps and a pause after spaces, with a caret at the typing point that keeps blinking after. Lay the whole line out from the start (unshown letters at opacity 0) so typing never shifts the centring.
- **Status lines stream in letter by letter** with a soft front that arrives in the brand colour and settles to ink; one line every two beats.
- **No pills or backgrounds behind closing text.** A blue pill behind the address was removed.

## Work in progress and results

- **Show the work inside one card**, not on a separate text screen: a header with the product's own loading mark and the current step streaming in, over the product's own loading glow (for Limi, the `.aurora-placeholder` blue blobs).
- **Status copy names what happens to their files** ("Studying your inspiration…", "Putting your product in the frame…", "Shooting…", "Finishing the frame…"), not "Thinking". Reuse the product's own stage words where they exist.
- **The image builds like ChatGPT's image generation:** a frosted, heavily blurred version arrives first, then the sharp image sweeps down from the top behind a soft 220px edge, over about 1.5s.
- **When it is built, the header folds away while the image grows to fill the card**, so no blank band is left and the card keeps its size. (A white header panel sliding off the image was tried and rejected.)
- **No extra buttons or badges on the result** (a Download button and a done tick were tried and removed).

## Restraint

- **No shadows anywhere.** Shadows on cards, photos and the cursor read as AI-generated; use a hairline or nothing.
- **Animate causes, not decoration.** Bobbing cards, glows and pops on things that just sit there were removed.
- **When a polish pass is rejected, remove it whole.**

## Sound

`references/sfx.md` (linked from SKILL.md, step 7) has the hosted library, placement and auditions. In short: sound only what is visible, the user picks by ear, peaks land on their frames.

## Chat flows

- **Natural typing:** uneven per-key timing, short pause after spaces, longer after punctuation.
- **Stage the send:** click spring, button eases to stop, text fades, composer docks, then the sent message rises in. All on one frame was the most visible jump.
- **One fixed button slot** so nothing shifts.
- **Show work as it happens:** shimmering "Using …" line, steps that settle as the next starts.
- **Product photos go in with the prompt.**

## Images

- **Set a crop anchor per image** (`objectPosition`) after looking at each full photo.
- **Real images only**, from the product's own CDN, at original quality.

## Checking your work

- Render stills across every beat into one sheet (`scripts/check-frames.sh`); look before the full render, and at the frames around every drop, move and type.
- Measure the reference and your render: `scripts/measure-rhythm.py` for how much moves, `scripts/measure-camera.py` for each camera move's per-frame speed.
- Render the last frame of each composition; a frame past the end fails with "no such file".
- When you edit JSX by script, render one frame right after: a stray closing tag fails the whole bundle silently in the sheet script.
- **When you compress timing, render every frame once.** Keyframe arrays must keep increasing.
- **Derive layout from content**, and **define helpers before module-level use**.
- Say which frames you looked at and what you have not watched end to end.
