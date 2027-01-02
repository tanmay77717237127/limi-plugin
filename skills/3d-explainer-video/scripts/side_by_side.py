#!/usr/bin/env python3
"""Two videos next to each other, no gap, one black header with both labels. For comparing two versions of your own video.

  python3 side_by_side.py runs/x/first.mp4 runs/x/video.mp4 --out runs/x/side_by_side.mp4 \
      --left "First cut" --left-note "19 shots" --right "Final" --right-note "17 shots" [--audio right|left] [--loops 1]

1080 wide: two 540x960 panels under a 110 px header = 1080x1070. It lasts as long as the shorter video.
"""
import argparse, os, shutil, tempfile
from common import caption_font, need, run, video_info
from PIL import Image, ImageDraw

HEAD = 110


def header(path, left, lnote, right, rnote):
    im = Image.new('RGB', (1080, HEAD), (0, 0, 0))
    d = ImageDraw.Draw(im)
    b, r = caption_font(38), caption_font(34)
    for x0, a, note in ((0, left, lnote), (540, right, rnote)):
        sa = a
        sb = f'  {note}' if note else ''
        wa, wb = d.textlength(sa, font=b), d.textlength(sb, font=r)
        x = x0 + (540 - wa - wb) / 2
        d.text((x, HEAD / 2), sa, font=b, fill=(255, 255, 255), anchor='lm')
        d.text((x + wa, HEAD / 2 + 2), sb, font=r, fill=(170, 170, 165), anchor='lm')
    im.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('first'); ap.add_argument('second')
    ap.add_argument('--out', required=True)
    ap.add_argument('--left', default='First cut'); ap.add_argument('--left-note', default='')
    ap.add_argument('--right', default='Final'); ap.add_argument('--right-note', default='')
    ap.add_argument('--audio', choices=['right', 'left'], default='right')
    ap.add_argument('--loops', type=int, default=1)
    a = ap.parse_args()
    for p in (a.first, a.second):
        need(p, 'Check the name.')
    folder = tempfile.TemporaryDirectory()
    tmp = folder.name
    hp = os.path.join(tmp, 'head.png')
    header(hp, a.left, a.left_note, a.right, a.right_note)
    d = min(video_info(a.first)[2], video_info(a.second)[2])
    pre = f'[0:v]trim=duration={d:.3f},setpts=PTS-STARTPTS,fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920'
    fc = (f'{pre},'
          f'scale=540:960:flags=lanczos,setsar=1[l];'
          f'[1:v]trim=duration={d:.3f},setpts=PTS-STARTPTS,fps=30,scale=540:960:force_original_aspect_ratio=increase:flags=lanczos,crop=540:960,setsar=1[r];'
          f'[l][r]hstack=inputs=2[v];[2:v][v]vstack=inputs=2,format=yuv420p[o];')
    ai = 1 if a.audio == 'right' else 0
    fc += f'[{ai}:a]atrim=duration={d:.3f},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, d - 0.3):.3f}:d=0.3[au]'
    one = os.path.join(tmp, 'one.mp4')
    run(['ffmpeg', '-v', 'error', '-y', '-i', a.first, '-i', a.second, '-loop', '1', '-t', f'{d:.3f}', '-i', hp,
         '-filter_complex', fc, '-map', '[o]', '-map', '[au]', '-t', f'{d:.3f}', '-c:v', 'libx264', '-crf', '17',
         '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', one])
    if a.loops > 1:
        lst = os.path.join(tmp, 'l.txt')
        open(lst, 'w').write(f"file '{one}'\n" * a.loops)
        run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', a.out])
    else:
        shutil.move(one, a.out)
    print(f'wrote {a.out} (1080x{HEAD + 960}, {d * a.loops:.1f} s, sound: {a.audio})')


if __name__ == '__main__':
    main()
