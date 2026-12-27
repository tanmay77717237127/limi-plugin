# The scene file

One JSON file describes the blockout and the camera move. `scripts/render_blockout.py` reads it.

Everything is in metres. Put the origin at the plan's bottom-left corner: `x` runs right (east), `y` runs up the page (north), `z` is height above the floor.

```json
{
  "size": [960, 720],
  "fps": 24,
  "seconds": 15,
  "fov": 75,
  "eye": 1.5,
  "colors": { "wall": "#cfc8b8", "floor": "#8d8676", "sofa": "#b5525c", "glass": "#9fc4d6" },
  "shapes": [
    { "name": "living floor", "box": [0, 0, 22.8, 9.8], "z": [-0.1, 0], "color": "floor" },
    { "name": "north wall", "wall": [0, 9.8, 13, 9.8], "z": [0, 5], "color": "wall",
      "openings": [
        { "from": 0.3, "to": 4.3, "z": [0, 3.2], "glass": true },
        { "from": 5.0, "to": 5.9 }
      ] },
    { "name": "sofa seat", "box": [4.0, 3.2, 5.0, 7.0], "z": [0, 0.45], "color": "sofa" },
    { "name": "sofa back", "box": [4.0, 3.2, 4.3, 7.0], "z": [0.45, 0.85], "color": "sofa" },
    { "name": "stool", "cyl": [14.7, 3.9, 0.2], "z": [0, 0.68], "color": "sofa" },
    { "name": "tree crown", "ball": [9.6, 8.9, 1.9, 0.8], "color": "#3f7a4a" }
  ],
  "path": [
    { "at": [1.6, 0.9], "look": [5, 9] },
    { "at": [10.5, 1.9] },
    { "at": [20.6, 5.6], "look": [22.8, 5.2] }
  ]
}
```

## Settings

| Key | Meaning |
|---|---|
| `size` | the clip's width and height in pixels. `[960, 720]` is 4:3, `[1280, 720]` is 16:9, `[720, 1280]` is 9:16 |
| `fps`, `seconds` | frames each second and the clip's length |
| `fov` | how wide the lens sees, in degrees across the frame. 75 suits interiors |
| `eye` | camera height. 1.5 is a person's eye level |
| `colors` | names for hex colours, so each kind of thing keeps one colour |

## Shapes

Every shape takes a `name` (the warnings use it) and a `color` (a name from `colors` or a hex).

| Shape | Written as | Use it for |
|---|---|---|
| `box` | `[x0, y0, x1, y1]` with `"z": [bottom, top]`; `"turn": degrees` spins it about its centre | floors, ceilings, furniture, counters, cabinets, pools, decks |
| `wall` | `[x0, y0, x1, y1]`, its centre line from one end to the other, with `"z"` and `"thick"` (0.2 by default) | walls. `openings` cut doors and windows into it |
| `cyl` | `[centre x, centre y, radius]` with `"z"` | stools, columns, planters, lamp shades, tree trunks |
| `ball` | `[centre x, centre y, centre z, radius]` | tree crowns, round lamps |

An opening is `{ "from": a, "to": b, "z": [sill, head], "glass": true }`. `from` and `to` are metres along the wall from its first end. Without `z` it is a door 2.1 m high. With `"glass": true` it holds a pane you can see through; without it, it is an open doorway.

Any shape with `"glass": true` is see-through.

## The path

A list of points the camera passes through in order, as a smooth curve at steady speed, easing in and out.

- `at`: where the camera is, `[x, y]`.
- `look`: the point it looks at when it is there, `[x, y]` or `[x, y, z]`. Leave it out and the camera looks along the path, 3 m ahead.
- `eye`: a different camera height at that point.

Give the first and last points a `look`, so the clip opens and ends on what the user wants to see. Two points at the same place with different `look` values make the camera turn on the spot.

## Building it well

- Start with the floor, the ceiling and the walls of each room, then openings, then furniture.
- A ground slab outside, and whatever shows through the glass: a deck, a pool, a few trees. An empty view renders as a blank sky and the film invents the rest.
- Build furniture from two or three boxes so its kind is clear: a sofa is a seat and a back, a dining set is a top, a base and separate chairs, a kitchen is an island, a counter and tall cabinets.
- One colour for each kind of thing, and colours far apart from each other: walls, floor, ceiling, seating, tables, kitchen, glass, water, plants.
- Keep the path at least 0.6 m from walls and furniture.

Usual sizes when the plan gives none:

| Thing | Size |
|---|---|
| Door | 0.9 m wide, 2.1 m high |
| Kitchen counter, island | 0.92 m high, 0.6 m deep |
| Dining table | 0.75 m high |
| Seat | 0.45 m high |
| Bed | 0.5 m high, 1.6 by 2.0 m |
| Window sill | 0.9 m |
