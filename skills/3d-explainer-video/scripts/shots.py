#!/usr/bin/env python3
"""Turns plan.json into stills and clips on VidLab, in parallel. Every paid call is logged by vl.py.
cast, images and clips cost money: they show the price and stop, and only go ahead with --yes.

  python3 shots.py prompts runs/x/plan.json [--shortest 3] # free: writes every prompt to prompts/, for Limi or any other tool
  python3 shots.py quote  runs/x/plan.json                 # free: today's full price for this plan from VidLab, nothing spent
  python3 shots.py cast   runs/x/plan.json                 # refs/cast.png: the cast + prop sheet every shot copies
  python3 shots.py crop   runs/x/plan.json --box HERO=30,610,320,1610 --box NEIGHBOR=... # one ref per cast member (free)
  python3 shots.py images runs/x/plan.json [--only s01,s02] [--model gpt-image-2]
  python3 shots.py clips  runs/x/plan.json [--only s03] [--model seedance-1.0-pro-fast] [--res 720p]
  python3 shots.py receipt runs/x/plan.json                # cost.json from the ledger

Each shot lists its "cast" (keys of plan["cast"]); only those refs are attached and only those people are allowed in.
Shots with "world": false (an analogy, a far-away place) get no refs and no cast rules.
Clip length comes from the narration: from the shot's first word to the next shot's first word, rounded up, 2 s minimum.
"""
import argparse, json, math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

import vl
from common import need

HERE = os.path.dirname(os.path.abspath(__file__))
VL = os.path.join(HERE, 'vl.py')
IMAGE_MODEL, CLIP_MODEL = 'gpt-image-2', 'seedance-1.0-pro-fast'


def load(p):
    plan = json.load(open(need(p, 'Copy plan.example.json there and fill it in.')))
    run = os.path.dirname(os.path.abspath(p))
    return plan, run


def timings(plan, run):
    """(start, end) of each shot on the final timeline, from the narration word times."""
    v = plan['voice']
    words = json.load(open(need(os.path.join(run, v['dir'], 'words.json'), 'Make the narration first (step 2).')))
    t = v.get('tempo', 1.0)
    said, heard = ' '.join(s['say'] for s in plan['shots']).split(), [x['w'] for x in words]
    if len(said) != len(heard):
        plain = lambda w: w.lower().strip('.,?!:;"\'')
        at = next((k for k, (a, b) in enumerate(zip(said, heard)) if plain(a) != plain(b)), min(len(said), len(heard)))
        sys.exit(f'The shots say {len(said)} words, the narration has {len(heard)}. They part ways near "{" ".join((said + [""])[max(0, at - 3):at + 3])}". '
                 'Make every "say" match the script, word for word.')
    out, i = [], 0
    for s in plan['shots']:
        n = len(s['say'].split())
        out.append([words[i]['start'] / t, words[i + n - 1]['end'] / t])
        i += n
    spans = []
    for k, (a, b) in enumerate(out):
        a = 0.0 if k == 0 else a
        nb = out[k + 1][0] if k + 1 < len(out) else b + plan.get('tail', 0.8)
        spans.append((a, nb))
    return spans


def seconds(span, shortest=2):
    return max(shortest, min(12, round(span[1] - span[0])))   # build.py stretches each clip to its exact span


def prompt(plan, s, keys):
    """keys = the cast members whose reference image is attached, in order."""
    is_cut = any(w in s['image'].lower() for w in ('cutaway', 'cross-section', 'cross section'))
    parts = []
    cast = plan['cast']
    who = s.get('cast', [])
    if keys:
        parts.append('The attached reference images show, in order: ' + ', '.join(keys) + '. Copy only how they look '
                     '(face, hair, clothes, colors, materials). Do NOT copy their pose, their place or the framing. '
                     'Make a NEW shot with its own camera angle and composition:')
    parts.append(s['image'])
    if is_cut and plan.get('cutaway'):
        parts.append(plan['cutaway'])
    if who:
        parts.append('In this shot: ' + ' '.join(f'{k}: {cast[k]}' for k in who if k in cast))
    people = [k for k in who if k in plan.get('people', [])]
    if s.get('world', True):
        if not people:
            parts.append('No people appear in this shot.')
        else:
            parts.append(f'Only {" and ".join(people)} appear{"s" if len(people) == 1 else ""} in this shot, each exactly once. No other people.')
        for k in plan.get('props', []):
            if k not in who:
                parts.append(plan.get('absent', {}).get(k, f'The {k.lower()} is not in this shot.'))
    parts.append(plan['style'])
    return '\n\n'.join(parts)


def run_vl(args):
    r = subprocess.run([sys.executable, VL] + args, capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip().splitlines()
    print('\n'.join(out[-3:]), flush=True)
    return r.returncode


def run_all(jobs, parallel):
    """runs the calls side by side and says which ones failed"""
    with ThreadPoolExecutor(parallel) as ex:
        failed = [j[j.index('--what') + 1] for j, code in zip(jobs, ex.map(run_vl, jobs)) if code]
    if failed:
        sys.exit(f'{len(failed)} of {len(jobs)} failed: {", ".join(failed)}. See the messages above, then run them again with --only.')


def go_ahead(a, price, what):
    """the price first; spending only with --yes"""
    print(f'{what}: ${price:.2f} on VidLab')
    if not a.yes:
        sys.exit('Nothing was made. Tell the person the price, wait for a clear yes, then run this again with --yes.')


def pick(plan, a):
    """the shots named in --only, or all of them"""
    ids = [s['id'] for s in plan['shots']]
    wrong = [x for x in (a.only.split(',') if a.only else []) if x not in ids]
    if wrong:
        sys.exit(f'No shot called {", ".join(wrong)} in the plan.')
    return [s for s in plan['shots'] if not a.only or s['id'] in a.only.split(',')]


def write_cast(plan, run):
    os.makedirs(os.path.join(run, 'refs'), exist_ok=True)
    p = ('Character and prop reference sheet for a 3D animated explainer, on a plain light grey studio background, '
         'everything full body, front three-quarter view, evenly spaced and not overlapping. ' + plan.get('cast_sheet', '') +
         '\n\n' + ' '.join(f'{k}: {v}' for k, v in plan['cast'].items()) + '\n\n' + plan['style'])
    path = os.path.join(run, 'refs', 'cast.txt')
    open(path, 'w').write(p)
    return path


def cmd_cast(plan, run, a):
    path = write_cast(plan, run)
    go_ahead(a, vl.price_of(a.model, vl.image_input(a.model, open(path).read())), 'The cast sheet')
    run_all([['image', '--run', run, '--what', 'cast sheet', '--prompt-file', path, '--out', os.path.join(run, 'refs', 'cast.png'), '--model', a.model]], 1)


def cmd_crop(plan, run, a):
    """Cut one reference image per cast member out of the cast sheet: --box HERO=x0,y0,x1,y1 (pixels of refs/cast.png)."""
    from PIL import Image
    im = Image.open(need(os.path.join(run, 'refs', 'cast.png'), 'Make the cast sheet first (step 4).')).convert('RGB')
    plan.setdefault('refs', {})
    for b in a.box:
        k, xy = b.split('=')
        box = [int(v) for v in xy.split(',')]
        out = f'refs/{k.lower()}.png'
        im.crop(box).save(os.path.join(run, out))
        plan['refs'][k] = out
        print(f'{k} -> {out} {box[2] - box[0]}x{box[3] - box[1]}')
    json.dump(plan, open(a.plan, 'w'), indent=1)


def refs_of(plan, run, s):
    refs = plan.get('refs', {})
    return [k for k in s.get('cast', []) if k in refs and os.path.exists(os.path.join(run, refs[k]))] if s.get('world', True) else []


def write_motion(plan, run, s):
    mp = os.path.join(run, 'prompts', s['id'] + '_motion.txt')
    open(mp, 'w').write(s['motion'] + ' ' + plan.get('motion_suffix', ''))
    return mp


def cmd_prompts(plan, run, a):
    """Every prompt as a file, and what each one needs. Free, and sends nothing anywhere."""
    for d in ('prompts', 'shots', 'clips'):
        os.makedirs(os.path.join(run, d), exist_ok=True)
    write_cast(plan, run)
    todo = pick(plan, a)
    words = os.path.join(run, plan['voice']['dir'], 'words.json')
    lengths = {s['id']: s.get('seconds') or seconds(sp, a.shortest) for s, sp in zip(plan['shots'], timings(plan, run))} if os.path.exists(words) else {}
    for s in todo:
        keys = refs_of(plan, run, s)
        open(os.path.join(run, 'prompts', s['id'] + '.txt'), 'w').write(prompt(plan, s, keys))
        write_motion(plan, run, s)
        print(f"{s['id']}  clip {lengths.get(s['id'], '?')} s  refs: {', '.join(plan['refs'][k] for k in keys) or 'none'}")
    print(f"{len(todo)} shots -> prompts/. Save the stills as shots/<id>.png and the clips as clips/<id>.mp4"
          + (f". {sum(lengths[s['id']] for s in todo)} s of clips in all" if lengths else '. Clip lengths appear once the narration is made'))


def cmd_images(plan, run, a):
    os.makedirs(os.path.join(run, 'shots'), exist_ok=True)
    os.makedirs(os.path.join(run, 'prompts'), exist_ok=True)
    refs = plan.get('refs', {})
    todo = pick(plan, a)
    go_ahead(a, len(todo) * vl.price_of(a.model, vl.image_input(a.model, 'a picture')), f'{len(todo)} stills on {a.model}')
    jobs = []
    for s in todo:
        keys = refs_of(plan, run, s)
        pf = os.path.join(run, 'prompts', s['id'] + '.txt')
        open(pf, 'w').write(prompt(plan, s, keys))
        args = ['image', '--run', run, '--what', f'{s["id"]} still', '--prompt-file', pf, '--out', os.path.join(run, 'shots', s['id'] + '.png'),
                '--model', a.model]
        for k in keys:
            args += ['--ref', os.path.join(run, refs[k])]
        jobs.append(args)
    run_all(jobs, a.parallel)


def cmd_clips(plan, run, a):
    os.makedirs(os.path.join(run, 'clips'), exist_ok=True)
    os.makedirs(os.path.join(run, 'prompts'), exist_ok=True)
    spans = timings(plan, run)
    chosen = [s['id'] for s in pick(plan, a)]
    jobs, price = [], {}
    for s, sp in zip(plan['shots'], spans):
        if s['id'] not in chosen:
            continue
        if s.get('still'):
            continue   # drawn in code with a camera move, no clip
        secs = s.get('seconds') or seconds(sp, a.shortest)
        need(os.path.join(run, 'shots', s['id'] + '.png'), 'Make the stills first (step 5).')
        if secs not in price:
            price[secs] = vl.price_of(a.model, vl.clip_input(a.model, 'a clip', secs, a.res))
        mp = write_motion(plan, run, s)
        jobs.append(['clip', '--run', run, '--what', f'{s["id"]} clip {secs}s', '--start', os.path.join(run, 'shots', s['id'] + '.png'),
                     '--prompt-file', mp, '--seconds', str(secs), '--out', os.path.join(run, 'clips', s['id'] + '.mp4'),
                     '--model', a.model, '--res', a.res])
    go_ahead(a, sum(price[int(j[j.index('--seconds') + 1])] for j in jobs), f'{len(jobs)} clips on {a.model} {a.res}')
    run_all(jobs, a.parallel)


def cmd_quote(plan, run, a):
    """Today's prices, asked from VidLab. Nothing is made."""
    spans = timings(plan, run)
    n = len(plan['shots'])
    secs = [s.get('seconds') or seconds(sp, a.shortest) for s, sp in zip(plan['shots'], spans) if not s.get('still')]
    still = vl.price_of(a.model_image, vl.image_input(a.model_image, 'a picture'))
    clip = {x: vl.price_of(a.model, vl.clip_input(a.model, 'a clip', x, a.res)) for x in sorted(set(secs))}
    stills, clips = (n + 1) * still, sum(clip[x] for x in secs)
    print(f'{n} shots, narration {spans[-1][1]:.1f} s, {len(secs)} clips = {sum(secs)} s of video')
    print(f'  stills: {n} + 1 cast sheet on {a.model_image} = ${stills:.2f}')
    print(f'  clips on {a.model} {a.res} = ${clips:.2f}')
    print(f'ESTIMATE: ${stills + clips:.2f} if every shot lands first time, ${stills + clips + 10 * still + 2 * max(clip.values()):.2f} with 10 stills and 2 clips made again.')
    print('An ElevenLabs narration is billed on your ElevenLabs plan.')


def cmd_receipt(plan, run, a):
    rows = [json.loads(l) for l in open(need(os.path.join(run, 'ledger.jsonl'), 'Nothing was paid for in this folder.')) if l.strip()]
    tot, chars = {}, 0
    for x in rows:
        b = x.get('bucket', 'video')
        if b == 'voice':
            chars += x.get('chars', 0)
            continue
        tot.setdefault(b, [0.0, 0])
        tot[b][0] += x['usd']; tot[b][1] += 1
    stills = sum(x['usd'] for x in rows if x.get('bucket', 'video') == 'video' and ('still' in x['what'] or 'cast' in x['what']))
    clips = sum(x['usd'] for x in rows if x.get('bucket', 'video') == 'video' and 'clip' in x['what'])
    out = {'video_usd': round(tot.get('video', [0])[0], 2), 'stills_usd': round(stills, 2), 'clips_usd': round(clips, 2),
           'paid_calls': sum(n for _, n in tot.values()), 'elevenlabs_chars': chars,
           'buckets': {b: {'usd': round(u, 2), 'calls': n} for b, (u, n) in tot.items()}}
    json.dump(out, open(os.path.join(run, 'cost.json'), 'w'), indent=2)
    print(f"THIS VIDEO on VidLab: ${out['video_usd']:.2f} (stills ${stills:.2f}, clips ${clips:.2f}, {out['paid_calls']} paid calls)")
    print(f"Narration: {chars} characters on your ElevenLabs plan.  -> cost.json")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['prompts', 'quote', 'cast', 'crop', 'images', 'clips', 'receipt'])
    ap.add_argument('--box', action='append', default=[])
    ap.add_argument('plan')
    ap.add_argument('--only')
    ap.add_argument('--model')
    ap.add_argument('--res', default='720p')
    ap.add_argument('--parallel', type=int, default=6)
    ap.add_argument('--yes', action='store_true', help='the person has seen the price and said yes')
    ap.add_argument('--shortest', type=int, default=2, help="your clip model's shortest clip, in seconds")
    a = ap.parse_args()
    plan, run = load(a.plan)
    a.model = a.model or (CLIP_MODEL if a.cmd in ('clips', 'quote') else IMAGE_MODEL)
    a.model_image = IMAGE_MODEL
    {'prompts': cmd_prompts, 'quote': cmd_quote, 'cast': cmd_cast, 'crop': cmd_crop, 'images': cmd_images, 'clips': cmd_clips, 'receipt': cmd_receipt}[a.cmd](plan, run, a)


if __name__ == '__main__':
    main()
