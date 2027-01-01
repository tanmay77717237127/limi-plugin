// The film: what happens, when, and where the camera is. Every time comes from a spoken word, so a new voice moves everything with it.
// Facts: University of Cambridge, The Trojan Room Coffee Pot Timeline, https://www.cl.cam.ac.uk/coffee/qsf/timeline.html
import { Film } from "../kit/engine";
import { camera, captions, clamp01, D, Key, lerp, push, V3, wordsOf } from "../kit/time";
import { actFace, actPose, Draw, FaceName, faceAt, walkPose } from "../kit/rig";
import { stranger } from "../kit/people";
import type { Stage } from "../kit/stage";
import { LEAD, SELLER } from "./cast";
import { SETS } from "./sets";
import WORDS from "./words.json";

const w = wordsOf(WORDS);
/** the frame each shot starts on: a breath before its line */
const T = { hook: 0, walk: w("walk") - 4, empty: w("walk", "and") - 3, cam: w("cam") - 4, web: w("web") - 4, crowd: w("crowd") - 4, sell: w("sell") - 4, end: w("end") - 5 };
const SOLD = w("sell", "pounds"), FAMOUS = w("crowd", "famous");

const shot = (f0: number, pos: V3, look: V3, fov: number, c: number, rate = 0.0018): Key[] => [{ f: f0, s: (f) => D(pos, look, push(f, f0, rate), { fov, c }) }];
const CAMS: Record<string, Key[]> = {
  hook: shot(T.hook, [0.55, 1.3, 1.5], [0.74, 1.0, -1.2], 36, 9, 0.003),
  walk: shot(T.walk, [-0.1, 1.35, 3.5], [0.05, 1.0, -0.6], 42, 4),
  empty: shot(T.empty, [0.1, 1.5, 1.75], [0.32, 1.12, -0.9], 40, 8, 0.003),
  cam: shot(T.cam, [-0.15, 1.35, 3.0], [0.0, 1.05, -0.9], 42, 5),
  web: shot(T.web, [0, 1.15, 3.3], [0, 0.92, 0.7], 32, 9, 0.003),
  crowd: shot(T.crowd, [0, 1.65, 4.9], [0, 0.88, 0], 40, 3),
  sell: shot(T.sell, [-0.15, 1.45, 4.5], [-0.12, 1.02, -0.6], 42, 4, 0.0025),
  end: shot(T.end, [-0.1, 1.3, 3.2], [-0.08, 1.0, -0.6], 37, 7, 0.0018),
};

/** the pot's face, painted on a card just in front of the glass */
const potFace = (s: Stage, f: number, x: number, y: number, z: number, keys: Parameters<typeof actFace>[1], size = 0.5, look: [number, number] = [0, 0]) => {
  const face = actFace(f, keys);
  s.card(`pot|${f}|${x}`, 320, 260, (p) => faceAt(p, 160, 112, 1.55, face, { look, t: f, lid: f % 74 < 3 ? 0.9 : 0 }), x, y, z, size, { order: 3 });
};
/** a mug in the right hand */
const mug: Draw["hold"] = (p, h) => { const [x, y] = h[1]; p.ell(x + 36, y - 10, 20, 22, null, 12); p.poly([[x - 32, y - 46], [x + 32, y - 46], [x + 27, y + 32], [x - 27, y + 32]], "#e2533d", 9); };

export const FILM: Film = {
  id: "coffee", total: WORDS.frames, caps: captions(WORDS), sets: SETS,
  title: { lines: ["The first", "webcam"], a: 0, b: w("hook", "filmed"), y: 170, size: 118 },
  flash: [SOLD],
  shots: [
    { id: "hook", a: T.hook, set: "lab", light: "morning", rim: "#fff0cf" },
    { id: "walk", a: T.walk, set: "lab", light: "morning", rim: "#fff0cf" },
    { id: "empty", a: T.empty, set: "lab", light: "morning", rim: "#fff0cf" },
    { id: "cam", a: T.cam, set: "lab", light: "morning", rim: "#fff0cf" },
    { id: "web", a: T.web, set: "office", light: "evening", rim: "#ffd08a", lamps: [{ p: [0, 1.2, 1.4], r: 2.6, c: [0.5, 0.75, 0.7] }] },
    { id: "crowd", a: T.crowd, set: "office", light: "evening", rim: "#ffd08a", lamps: [{ p: [-1.15, 2.4, -0.6], r: 3.4, c: [1.4, 0.95, 0.5] }, { p: [1.15, 2.4, -0.6], r: 3.4, c: [1.4, 0.95, 0.5] }] },
    { id: "sell", a: T.sell, set: "sale", light: "evening", rim: "#ffd08a", lamps: [{ p: [0.3, 2.8, 0.6], r: 4, c: [1.7, 1.3, 0.8] }] },
    { id: "end", a: T.end, set: "sale", light: "evening", rim: "#ffd08a", lamps: [{ p: [0.3, 2.6, 0.5], r: 3.6, c: [1.9, 1.4, 0.8] }] },
  ],
  cam: (id, f) => camera(CAMS[id], f, [[SOLD, 2.5]]),
  cast: (s, id, f) => {
    if (id === "hook") potFace(s, f, 0.74, 1.07, -0.9, [[0, "suspicious"], [w("hook", "coffee"), "shock", 4]], 0.5, [-0.9, 0.1]);

    if (id === "walk") { // in from the left with a mug, full of hope
      const u = clamp01((f - T.walk) / (T.empty - T.walk)), step = walkPose(((f - T.walk) / 22) % 1);
      s.person(LEAD, lerp(-1.0, 0.1, u), 0, -0.35, { dir: 78, pose: { ...step, R: [14, -34, 42] }, face: "happy", hold: mug });
      potFace(s, f, 0.74, 1.07, -0.9, [[0, "nervous"]], 0.5, [-1, 0.2]);
    }
    if (id === "empty") {
      const sad = w("walk", "empty");
      s.person(LEAD, -0.02, 0, -0.55, { dir: 52, hold: mug, pose: actPose(f, [[T.empty, { base: "lookIn", sit: 0, R: [14, -34, 42] }], [sad, { base: "slump", R: [14, -44, 40] }, 10]]), face: actFace(f, [[T.empty, "happy"], [sad, "sad", 6]]) });
      potFace(s, f, 0.74, 1.07, -0.9, [[0, "nervous"], [sad, "cringe", 5]], 0.5, [-0.9, 0.5]);
    }
    if (id === "cam") {
      const hit = w("cam", "camera");
      s.person(LEAD, 0.02, 0, -0.1, { dir: 8, pose: actPose(f, [[T.cam, "hips"], [hit, "orderOne", 8]]), face: actFace(f, [[T.cam, "smug"], [hit, "delighted", 5]]), hands: ["open", "point"] });
      potFace(s, f, 0.74, 1.07, -0.9, [[0, "neutral"], [hit + 6, "horrified", 5]], 0.5, [-1, 0.1]);
      s.burst(hit, -0.42, 1.15, -0.95, 0.9);
    }
    if (id === "web" || id === "crowd") {
      const on = w("web", "internet");
      potFace(s, f, 0, 0.97, 1.13, [[0, "nervous"], [on, "happy", 6], [T.crowd, "happy"], [FAMOUS, "smug", 6]], 0.4);
      if (id === "crowd") for (let i = 0; i < 9; i++) { // one more person on every other frame, each with their own hop
        const at = T.crowd + i * 4, u = clamp01((f - at) / 9), back = i % 2, side = i - 4;
        if (u > 0) s.person(stranger(i + 1), side * 0.36, lerp(-1.2, 0, u * u * (3 - 2 * u)) + (f > FAMOUS ? 0.07 * Math.abs(Math.sin((f - FAMOUS + i * 5) * 0.28)) : 0), -0.45 - back * 0.6, { watch: [0, 1, 1], pose: f > FAMOUS + (i % 4) * 2 ? "cheer" : "stand", face: f > FAMOUS ? (i % 3 ? "delighted" : "laugh") : "shock", shadow: false });
      }
    }
    if (id === "sell") {
      s.person(SELLER, -0.62, 0, -0.5, { dir: 20, pose: actPose(f, [[T.sell, "hips"], [SOLD - 10, { base: "cheer", L: [12, -60, 20] }, 7], [SOLD, { base: "orderOne", R: [20, -10, 56] }, 4]]), face: actFace(f, [[T.sell, "smug"], [SOLD - 2, "delighted", 4]]), hands: ["fist", "fist"], hold: (p, h) => { const [x, y] = h[1]; p.line([[x, y], [x + 52, y - 46]], "#a86a3a", 12); p.poly([[x + 24, y - 78], [x + 84, y - 18], [x + 108, y - 42], [x + 48, y - 102]], "#a86a3a", 9); } });
      potFace(s, f, 0.3, 1.15, -0.38, [[0, "nervous"], [SOLD, "delighted", 5]], 0.5);
      for (let i = 0; i < 4; i++) s.person(stranger(i + 12), (i - 1.5) * 0.56, -0.74, 0.8, { dir: 180, pose: actPose((f + i * 9) % 30, [[0, "stand"], [6, { R: [12, 74, 20] }, 6], [22, "stand", 6]]), shadow: false });
    }
    if (id === "end") {
      const last = w("end", "empty");
      s.person(LEAD, -0.52, 0, -0.35, { dir: 24, hold: mug, lid: f > FILM.total - 24 ? 0 : undefined, watch: f > last + 8 ? undefined : [0.3, 1.2, -0.4], pose: actPose(f, [[T.end, { R: [14, -34, 42] }], [last + 8, { base: "slump", R: [14, -30, 44] }, 10]]), face: actFace(f, [[T.end, "neutral"], [last + 8, "deadInside", 7]]) });
      potFace(s, f, 0.3, 1.15, -0.38, [[0, "happy"], [last, "smug", 7]], 0.5, f > last + 14 ? [-0.9, 0.2] : [0, 0]);
    }
  },
};
