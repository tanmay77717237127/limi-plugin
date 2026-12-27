#!/usr/bin/env python3
"""Render a flat-colour blockout walkthrough of a property from a scene file.

    python3 render_blockout.py scene.json out_dir --check   # plan.png, sheet.jpg, first.png
    python3 render_blockout.py scene.json out_dir           # the same, plus blockout.mp4

Needs numpy and Pillow, and ffmpeg for the clip (or: pip install imageio-ffmpeg).
Units are metres: x runs east, y runs north, z runs up. The scene file is described
in references/scene-file.md.
"""
import json
import math
import os
import shutil
import subprocess
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw

F = np.float32
INF = F(np.inf)
# Brightness of each box face, [axis][0 = faces the minus side, 1 = faces the plus side],
# so two walls that meet at a corner never share a tone.
FACE = np.array([[0.70, 0.82], [0.62, 0.90], [0.55, 1.00]], F)
LIGHT = np.array([0.40, 0.30, 0.86], F)
SKY_TOP = np.array([176, 200, 222], F)
SKY_LOW = np.array([226, 233, 238], F)


def fail(message):
    sys.exit("scene file: " + message)


def colour(value, palette):
    value = palette.get(value, value)
    if not (isinstance(value, str) and len(value) == 7 and value.startswith("#")):
        fail(f"colour {value!r} is neither a name in \"colors\" nor a hex like #a1b2c3")
    return np.array([int(value[i:i + 2], 16) for i in (1, 3, 5)], F)


def expand(scene):
    """Turn the scene's shapes into boxes, cylinders and balls ready to draw."""
    palette = scene.get("colors", {})
    prims = []

    def add(shape, kind, corners, **fields):
        prims.append(dict(
            kind=kind,
            name=shape.get("name", kind),
            col=colour(shape.get("color", "#bbbbbb"), palette),
            glass=bool(shape.get("glass")),
            corners=np.array(corners, F),
            **fields,
        ))

    def box(shape, cx, cy, hx, hy, z0, z1, degrees):
        a = math.radians(degrees)
        c, s = math.cos(a), math.sin(a)
        corners = [
            (cx + c * dx * hx - s * dy * hy, cy + s * dx * hx + c * dy * hy, z)
            for dx in (-1, 1) for dy in (-1, 1) for z in (z0, z1)
        ]
        add(shape, "box", corners,
            c=np.array([cx, cy, (z0 + z1) / 2], F),
            h=np.array([hx, hy, (z1 - z0) / 2], F), cs=(c, s))

    for i, shape in enumerate(scene.get("shapes", [])):
        where = f"shape {i} ({shape.get('name', 'no name')})"
        if "z" not in shape and "ball" not in shape:
            fail(f"{where} needs \"z\": [bottom, top] in metres")
        z0, z1 = shape.get("z", (0, 0))
        if "box" in shape:
            x0, y0, x1, y1 = shape["box"]
            box(shape, (x0 + x1) / 2, (y0 + y1) / 2, abs(x1 - x0) / 2, abs(y1 - y0) / 2,
                z0, z1, shape.get("turn", 0))
        elif "wall" in shape:
            x0, y0, x1, y1 = shape["wall"]
            length = math.hypot(x1 - x0, y1 - y0)
            if length == 0:
                fail(f"{where} starts and ends at the same point")
            ux, uy = (x1 - x0) / length, (y1 - y0) / length
            degrees = math.degrees(math.atan2(uy, ux))
            half = shape.get("thick", 0.2) / 2

            def piece(a, b, low, high, like=shape):
                if b - a > 1e-6 and high - low > 1e-6:
                    m = (a + b) / 2
                    box(like, x0 + ux * m, y0 + uy * m, (b - a) / 2, half, low, high, degrees)

            at = 0.0
            for hole in sorted(shape.get("openings", []), key=lambda h: h["from"]):
                a, b = hole["from"], hole["to"]
                if not (at - 1e-6 <= a < b <= length + 1e-6):
                    fail(f"{where}: opening {a} to {b} m does not fit a {length:.2f} m wall, "
                         "or overlaps the one before it")
                low, high = hole.get("z", (z0, min(z0 + 2.1, z1)))
                piece(at, a, z0, z1)
                piece(a, b, z0, low)
                piece(a, b, high, z1)
                if hole.get("glass"):
                    pane = dict(shape, color=hole.get("color", "glass" if "glass" in palette else "#9fc4d6"),
                                glass=True, name=shape.get("name", "wall") + " glass")
                    piece(a, b, low, high, pane)
                at = b
            piece(at, length, z0, z1)
        elif "cyl" in shape:
            cx, cy, r = shape["cyl"]
            corners = [(cx + dx * r, cy + dy * r, z) for dx in (-1, 1) for dy in (-1, 1) for z in (z0, z1)]
            add(shape, "cyl", corners, c=(cx, cy), r=r, z=(z0, z1))
        elif "ball" in shape:
            cx, cy, cz, r = shape["ball"]
            corners = [(cx + dx * r, cy + dy * r, cz + dz * r)
                       for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
            add(shape, "ball", corners, c=np.array([cx, cy, cz], F), r=r)
        else:
            fail(f"{where} has none of \"box\", \"wall\", \"cyl\", \"ball\"")
    if not prims:
        fail("\"shapes\" is empty")
    return sorted(prims, key=lambda p: p["glass"])  # glass is drawn over everything solid


def hit_box(p, o, D):
    c, s = p["cs"]
    rel = o - p["c"]
    origin = (c * rel[0] + s * rel[1], -s * rel[0] + c * rel[1], rel[2])
    dirs = (c * D[..., 0] + s * D[..., 1], -s * D[..., 0] + c * D[..., 1], D[..., 2])
    near = np.full(D.shape[:2], -INF, F)
    far = np.full(D.shape[:2], INF, F)
    axis = np.zeros(D.shape[:2], np.int8)
    for i in range(3):
        d = np.where(np.abs(dirs[i]) < 1e-9, F(1e-9), dirs[i])
        t1, t2 = (-p["h"][i] - origin[i]) / d, (p["h"][i] - origin[i]) / d
        lo, hi = np.minimum(t1, t2), np.maximum(t1, t2)
        axis = np.where(lo > near, i, axis)
        near, far = np.maximum(near, lo), np.minimum(far, hi)
    t = np.where((far >= near) & (near > 1e-3), near, INF)
    along = np.choose(axis, dirs)
    return t, FACE[axis, (along < 0).astype(np.int8)]


def hit_cyl(p, o, D):
    (cx, cy), r, (z0, z1) = p["c"], p["r"], p["z"]
    ox, oy, oz = o[0] - cx, o[1] - cy, o[2]
    dx, dy, dz = D[..., 0], D[..., 1], D[..., 2]
    a = np.maximum(dx * dx + dy * dy, F(1e-9))
    b = ox * dx + oy * dy
    disc = b * b - a * (ox * ox + oy * oy - r * r)
    side = (-b - np.sqrt(np.maximum(disc, 0))) / a
    z = oz + side * dz
    t = np.where((disc > 0) & (side > 1e-3) & (z >= z0) & (z <= z1), side, INF)
    shade = (0.72 + 0.18 * (ox + side * dx) / r).astype(F)
    safe_dz = np.where(np.abs(dz) < 1e-9, F(1e-9), dz)
    for plane, tone, wanted in ((z1, 1.0, dz < 0), (z0, 0.55, dz > 0)):
        cap = (plane - oz) / safe_dz
        x, y = ox + cap * dx, oy + cap * dy
        ok = wanted & (cap > 1e-3) & (x * x + y * y <= r * r) & (cap < t)
        t = np.where(ok, cap, t)
        shade = np.where(ok, F(tone), shade)
    return t, shade


def hit_ball(p, o, D):
    rel = o - p["c"]
    b = D @ rel
    disc = b * b - (rel @ rel - p["r"] ** 2)
    near = -b - np.sqrt(np.maximum(disc, 0))
    t = np.where((disc > 0) & (near > 1e-3), near, INF)
    normal = (rel + np.where(np.isfinite(t), t, 0)[..., None] * D) / p["r"]
    return t, (0.6 + 0.4 * np.maximum(normal @ LIGHT, 0)).astype(F)


HIT = {"box": hit_box, "cyl": hit_cyl, "ball": hit_ball}


def draw_frame(prims, size, fov, o, forward):
    w, h = size
    focal = (w / 2) / math.tan(math.radians(fov) / 2)
    right = np.cross(forward, (0, 0, 1)).astype(F)
    right /= np.linalg.norm(right)
    up = np.cross(right, forward).astype(F)
    u = (np.arange(w, dtype=F) - w / 2 + 0.5) / focal
    v = (h / 2 - np.arange(h, dtype=F) - 0.5) / focal
    D = forward.astype(F) + u[None, :, None] * right + v[:, None, None] * up
    D /= np.linalg.norm(D, axis=2, keepdims=True)

    blend = np.clip(D[..., 2] * 2.5, 0, 1)[..., None]
    sky = SKY_LOW + (SKY_TOP - SKY_LOW) * blend
    img = sky.copy()
    depth = np.full((h, w), INF, F)
    o = o.astype(F)

    for p in prims:
        rel = p["corners"] - o
        z = rel @ forward
        if z.max() < 0.05:
            continue  # wholly behind the camera
        if z.min() < 0.05:
            x0, x1, y0, y1 = 0, w, 0, h
        else:
            px = (rel @ right) / z * focal + w / 2
            py = h / 2 - (rel @ up) / z * focal
            x0, x1 = max(int(px.min()) - 1, 0), min(int(px.max()) + 2, w)
            y0, y1 = max(int(py.min()) - 1, 0), min(int(py.max()) + 2, h)
            if x0 >= x1 or y0 >= y1:
                continue
        t, shade = HIT[p["kind"]](p, o, D[y0:y1, x0:x1])
        seen = t < depth[y0:y1, x0:x1]
        part = img[y0:y1, x0:x1]
        if p["glass"]:
            part[seen] = part[seen] * 0.62 + p["col"] * 0.38
        else:
            depth[y0:y1, x0:x1][seen] = t[seen]
            part[seen] = p["col"] * shade[seen][:, None]

    haze = (np.clip(np.where(np.isfinite(depth), depth, 0) / 60, 0, 1) * 0.25)[..., None]
    return np.clip(img * (1 - haze) + sky * haze, 0, 255).astype(np.uint8)


def camera_track(scene):
    """Where the camera is and which way it looks on every frame."""
    keys = scene.get("path") or fail("\"path\" needs at least two points")
    if len(keys) < 2:
        fail("\"path\" needs at least two points")
    eye = scene.get("eye", 1.5)
    frames = round(scene["seconds"] * scene["fps"])
    P = np.array([[*k["at"], k.get("eye", eye)] for k in keys], float)

    def spline(Q, u):
        i = min(int(u), len(Q) - 2)
        t = u - i
        p0, p1, p2, p3 = Q[max(i - 1, 0)], Q[i], Q[i + 1], Q[min(i + 2, len(Q) - 1)]
        return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                      + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)

    us = np.linspace(0, len(P) - 1, 400 * (len(P) - 1) + 1)
    pts = np.array([spline(P, u) for u in us])
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    length = run[-1]

    # Ease in and out over the first and last tenth, steady speed between.
    x, e = np.linspace(0, 1, frames), 0.1
    eased = np.where(x < e, x * x / (2 * e),
                     np.where(x > 1 - e, (1 - e) - (1 - x) ** 2 / (2 * e), e / 2 + (x - e))) / (1 - e)
    if length > 1e-6:
        uf = np.interp(eased * length, run, us)
    else:
        uf = eased * (len(P) - 1)  # the camera stays put and only turns
    pos = np.array([spline(P, u) for u in uf])

    def ahead(u):  # the point 3 m further along the path
        s = np.interp(u, us, run) + 3.0
        if s <= length:
            return np.array([np.interp(s, run, pts[:, k]) for k in range(3)])
        tangent = pts[-1] - pts[-2]
        return pts[-1] + tangent / max(np.linalg.norm(tangent), 1e-9) * (s - length)

    if any("look" in k for k in keys):
        if length <= 1e-6 and not all("look" in k for k in keys):
            fail("a path that stays in one place needs \"look\" on every point")
        T = np.array([[*k["look"], P[i][2]][:3] if "look" in k else ahead(i) for i, k in enumerate(keys)], float)
        target = np.array([spline(T, u) for u in uf])
    else:
        target = np.array([ahead(u) for u in uf])

    look = target - pos
    look /= np.maximum(np.linalg.norm(look, axis=1, keepdims=True), 1e-9)
    half = max(scene["fps"] // 4, 1)  # smooth the turn over half a second
    padded = np.pad(look, ((half, half), (0, 0)), mode="edge")
    look = np.array([padded[i:i + 2 * half + 1].mean(axis=0) for i in range(frames)])
    look /= np.maximum(np.linalg.norm(look, axis=1, keepdims=True), 1e-9)
    return pos, look, length


def collisions(prims, pos, fps):
    """Name every shape the camera passes through, with the time it first does."""
    found = []
    for p in prims:
        if p["kind"] != "box":
            continue
        c, s = p["cs"]
        rel = pos - p["c"]
        local = np.stack([c * rel[:, 0] + s * rel[:, 1], -s * rel[:, 0] + c * rel[:, 1], rel[:, 2]], axis=1)
        inside = np.all(np.abs(local) < p["h"], axis=1)
        if inside.any():
            found.append((int(np.argmax(inside)) / fps, p["name"]))
    return sorted(found)


def draw_plan(prims, pos, eye, path_keys, out):
    """Top view cut at eye height, with the camera path, to lay beside the floor plan."""
    low = [p for p in prims if p["corners"][:, 2].min() <= eye]
    # Fit the picture to what stands up, so a wide ground slab does not shrink the house.
    tall = [p for p in low if p["corners"][:, 2].max() > 0.05] or low
    pts = np.concatenate([p["corners"][:, :2] for p in tall] + [pos[:, :2]])
    (x0, y0), (x1, y1) = pts.min(axis=0) - 1, pts.max(axis=0) + 1
    scale = 1100 / max(x1 - x0, y1 - y0)
    to_px = lambda x, y: ((x - x0) * scale, (y1 - y) * scale)
    img = Image.new("RGB", (int((x1 - x0) * scale), int((y1 - y0) * scale)), "white")
    d = ImageDraw.Draw(img, "RGBA")
    for p in sorted(low, key=lambda p: p["corners"][:, 2].max()):
        fill = tuple(int(v) for v in p["col"]) + ((110,) if p["glass"] else (255,))
        if p["kind"] == "box":
            k = p["corners"][::2, :2]  # the four bottom corners
            d.polygon([to_px(*k[i]) for i in (0, 1, 3, 2)], fill=fill, outline=(40, 40, 40, 255))
        else:
            cx, cy = (p["c"][0], p["c"][1])
            (ax, ay), (bx, by) = to_px(cx - p["r"], cy + p["r"]), to_px(cx + p["r"], cy - p["r"])
            d.ellipse([ax, ay, bx, by], fill=fill, outline=(40, 40, 40, 255))
    d.line([to_px(x, y) for x, y, _ in pos], fill=(220, 30, 30, 255), width=5)
    for i, k in enumerate(path_keys):
        x, y = to_px(*k["at"])
        d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(220, 30, 30, 255))
        d.text((x + 12, y - 8), str(i + 1), fill=(160, 0, 0, 255))
    bar = 5 * scale
    d.line([(20, img.height - 20), (20 + bar, img.height - 20)], fill=(0, 0, 0, 255), width=4)
    d.text((20, img.height - 40), "5 m", fill=(0, 0, 0, 255))
    img.save(out)


SCENE = {}


def setup(path):
    scene = json.load(open(path))
    for key in ("shapes", "path", "seconds", "fps", "size"):
        if key not in scene:
            fail(f"\"{key}\" is missing")
    pos, look, length = camera_track(scene)
    SCENE.update(scene=scene, prims=expand(scene), pos=pos, look=look, length=length)


def render(i):
    s = SCENE["scene"]
    return draw_frame(SCENE["prims"], s["size"], s.get("fov", 75), SCENE["pos"][i], SCENE["look"][i]).tobytes()


def find_ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("no ffmpeg found: install it, or run: pip install imageio-ffmpeg")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 2:
        sys.exit(__doc__)
    scene_path, out = args
    check_only = "--check" in sys.argv
    os.makedirs(out, exist_ok=True)
    setup(scene_path)
    scene, prims, pos = SCENE["scene"], SCENE["prims"], SCENE["pos"]
    w, h = scene["size"]
    fps, frames = scene["fps"], len(pos)

    print(f"{len(prims)} shapes, {frames} frames, {w}x{h}, path {SCENE['length']:.1f} m "
          f"in {scene['seconds']} s ({SCENE['length'] / scene['seconds']:.2f} m/s)")
    for when, name in collisions(prims, pos, fps):
        print(f"WARNING the camera passes through \"{name}\" at {when:.1f} s: move the path or the shape")

    draw_plan(prims, pos, scene.get("eye", 1.5), scene["path"], os.path.join(out, "plan.png"))

    picks = [round(i * (frames - 1) / 7) for i in range(8)]
    with Pool(initializer=setup, initargs=(scene_path,)) as pool:
        stills = [Image.frombytes("RGB", (w, h), b) for b in pool.map(render, picks)]
        stills[0].save(os.path.join(out, "first.png"))
        tw = 480
        th = round(tw * h / w)
        sheet = Image.new("RGB", (tw * 4, th * 2))
        for n, (i, still) in enumerate(zip(picks, stills)):
            tile = still.resize((tw, th), Image.LANCZOS)
            ImageDraw.Draw(tile).text((8, 6), f"{i / fps:.1f} s", fill="white", stroke_width=2, stroke_fill="black")
            sheet.paste(tile, ((n % 4) * tw, (n // 4) * th))
        sheet.save(os.path.join(out, "sheet.jpg"), quality=88)
        print("wrote plan.png, first.png, sheet.jpg")
        if check_only:
            return

        clip = os.path.join(out, "blockout.mp4")
        encoder = subprocess.Popen(
            [find_ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
             "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-crf", "18", "-movflags", "+faststart", clip],
            stdin=subprocess.PIPE)
        for data in pool.imap(render, range(frames), chunksize=4):
            encoder.stdin.write(data)
        encoder.stdin.close()
        if encoder.wait() != 0:
            sys.exit("ffmpeg could not write the clip")
        print(f"wrote blockout.mp4 ({os.path.getsize(clip) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
