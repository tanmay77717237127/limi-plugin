// People: a small 3D skeleton (legs, egg body, arms, round head, hair) projected flat and inked. Turn them any way, or walk the
// camera round them, and they stay solid. Faces and poses are plain numbers, so any face or pose blends into any other.
import { Pen, INK, P2, rad, mul, mix, blobPts, ellPts, thickAngle, curve, taper } from "./toon";

export const CW = 1100, CH = 1300, CY = 1220, CU = 0.00216; // card size, floor line, metres per unit
export type P3 = [number, number, number]; // x = their left/right (screen right when facing us), y up, z forward
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const L = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- faces: every value blends ----------------
export type Face = {
  /** upper lid open 0..1.3 */ up: number; /** lower lid pushed up 0..1 */ sq: number; /** right eye closed more 0..1 */ asy: number;
  /** eye white size */ ball: number; /** pupil size */ pup: number; /** closed-eye arch: 1 happy, -1 sleepy */ arch: number; /** lid slant: + angry, - sad */ slant: number;
  bi: number; bo: number; /** brow inner / outer, + = down; bl = lift of one brow */ bl: number;
  /** mouth: half width, smile, open, roundness, teeth, skew, wobble */ mw: number; mc: number; mo: number; mr: number; mt: number; ms: number; mv: number;
  sweat: number; tears: number; /** hair curl: -1 droops, 0 normal, 1 on end */ curl: number;
};
const N: Face = { up: 0.82, sq: 0.05, asy: 0, ball: 1, pup: 1, arch: 0, slant: 0, bi: 0, bo: 0, bl: 0, mw: 6, mc: 0.1, mo: 0, mr: 0, mt: 0, ms: 0, mv: 0, sweat: 0, tears: 0, curl: 0 };
const F = (o: Partial<Face>): Face => ({ ...N, ...o });
export const FACES = {
  neutral: F({}),
  happy: F({ up: 0.95, sq: 0.25, mw: 11, mc: 1, bi: -3, bo: -2, curl: 0.2 }),
  delighted: F({ up: 1.15, sq: 0.1, ball: 1.12, pup: 1.35, mw: 15, mc: 1, mo: 0.75, mt: 1, bi: -9, bo: -7, curl: 0.55 }),
  smug: F({ up: 0.42, sq: 0.28, mw: 10, mc: 0.9, ms: 1, bi: 1, bo: -4, bl: 6, curl: 0.25 }),
  suspicious: F({ up: 0.42, sq: 0.38, asy: 0.45, mw: 7, mc: -0.3, ms: -0.9, bi: 5, bo: -2, bl: 8, slant: 0.35, curl: 0.35 }),
  horrified: F({ up: 1.3, ball: 1.32, pup: 0.42, mw: 11, mc: -0.7, mo: 1.25, mr: 0.55, mt: 0.6, bi: -13, bo: -5, sweat: 1, curl: 1 }),
  shock: F({ up: 1.3, ball: 1.25, pup: 0.5, mw: 7, mc: 0, mo: 1.5, mr: 1, bi: -11, bo: -10, curl: 0.9 }),
  deadInside: F({ up: 0.34, sq: 0.06, ball: 1, pup: 0.62, mw: 8, mc: 0, bi: -1, bo: 2, slant: -0.18, curl: -1 }),
  nervous: F({ up: 1.02, ball: 1.05, pup: 0.6, mw: 10, mc: 0.1, mv: 1, bi: -7, bo: 2, slant: -0.3, sweat: 1, curl: -0.3 }),
  cringe: F({ up: 0.7, sq: 0.3, ball: 1.05, pup: 0.55, mw: 15, mc: -0.15, mo: 0.42, mr: 0.9, mt: 2, bi: -8, bo: 3, sweat: 0.6, curl: -0.4 }),
  sad: F({ up: 0.75, pup: 1.2, mw: 8, mc: -0.9, bi: -9, bo: 4, slant: -0.5, curl: -0.8 }),
  crying: F({ up: 0.03, sq: 0.9, arch: -0.8, mw: 13, mc: -0.6, mo: 1, mr: 0.3, mt: 0.5, mv: 0.4, bi: -9, bo: 5, tears: 1, curl: -0.9 }),
  angry: F({ up: 0.6, sq: 0.2, pup: 0.7, mw: 9, mc: -0.9, bi: 8, bo: -5, slant: 0.7, curl: 0.7 }),
  laugh: F({ up: 0.02, sq: 0.95, arch: 1, mw: 17, mc: 1, mo: 1.1, mt: 1, bi: -7, bo: -5, curl: 0.5 }),
  closed: F({ up: 0, sq: 0.95, arch: 0.7, mw: 8, mc: 0.9, curl: 0 }),
  sip: F({ up: 0.5, sq: 0.25, mw: 3, mc: 0, mo: 0.5, mr: 1, bi: -2, bo: -3, curl: 0.3 }),
};
export type FaceName = keyof typeof FACES;
export const mixFace = (a: Face, b: Face, t: number): Face => { const o = {} as Face; for (const k of Object.keys(a) as (keyof Face)[]) o[k] = L(a[k], b[k], t); return o; };
type FK = FaceName | (Partial<Face> & { base?: FaceName });
const toF = (k: FK): Face => (typeof k === "string" ? FACES[k] : { ...FACES[k.base ?? "neutral"], ...k });
const ease = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
/** face over time: [[frame, face, blend frames = 6], ...]. The lids dip in the middle of a change, as real ones do. */
export const actFace = (f: number, keys: [number, FK, number?][]): Face => {
  let c = toF(keys[0][1]);
  for (const [t, k, d = 6] of keys.slice(1)) { if (f < t) break; const u = ease((f - t) / d); c = mixFace(c, toF(k), u); if (u < 1) c = { ...c, up: c.up * (1 - 0.55 * Math.sin(Math.PI * u)) }; }
  return c;
};

// ---------------- poses: every value blends ----------------
export type Pose = {
  /** whole body, degrees: lean = sideways, bend = forward */ lean: number; bend: number; /** 0..1 knees */ crouch: number; /** units */ hipX: number; rise: number; /** stretch > 1 > squash */ sq: number;
  headYaw: number; headTilt: number; nod: number; /** neck out/in, units */ crane: number;
  /** hands from the shoulder, in % of head width: x out to their side, y up, z forward */ L: P3; R: P3; /** feet offsets, units */ fL: P3; fR: P3; /** thighs forward on a chair */ sit: number; shrug: number;
};
const B: Pose = { lean: 0, bend: 0, crouch: 0, hipX: 0, rise: 0, sq: 1, headYaw: 0, headTilt: 0, nod: 0, crane: 0, L: [12, -92, 8], R: [12, -92, 8], fL: [0, 0, 0], fR: [0, 0, 0], sit: 0, shrug: 0 };
const Q = (o: Partial<Pose>): Pose => ({ ...B, ...o });
export const POSES = {
  stand: Q({}),
  hips: Q({ L: [34, -52, 6], R: [34, -52, 6], hipX: 14, lean: -4, headTilt: 6 }),
  orderOne: Q({ R: [22, 42, 30], L: [4, -66, 34], lean: -3, headTilt: -5, sq: 1.03 }),
  recoil: Q({ lean: 0, bend: -24, crouch: 0.2, L: [44, 26, 34], R: [44, 26, 34], crane: -10, sq: 1.05, shrug: 14, fR: [10, 0, -60] }),
  slump: Q({ bend: 20, L: [6, -98, 22], R: [6, -98, 22], nod: -14, sq: 0.94, crane: 16, crouch: 0.15 }),
  cheek: Q({ R: [-14, 22, 46], L: [-10, -44, 52], bend: 16, headTilt: 13, sit: 1 }),
  sit: Q({ sit: 1, L: [-4, -46, 52], R: [-4, -46, 52], bend: 6 }),
  sitUp: Q({ sit: 1, L: [6, -40, 54], R: [6, -40, 54], sq: 1.06, crane: 12 }),
  lookIn: Q({ bend: 34, L: [-6, -50, 40], R: [-6, -50, 40], crane: 26, nod: -6, sit: 1 }),
  shrug: Q({ L: [48, -14, 26], R: [48, -14, 26], shrug: 22, headTilt: 10 }),
  arms: Q({ L: [-26, -38, 44], R: [-26, -46, 50], lean: 3, headTilt: -5 }),
  cheer: Q({ L: [30, 82, 10], R: [30, 82, 10], sq: 1.08, rise: 20 }),
  hide: Q({ L: [-20, 30, 52], R: [-20, 30, 52], crouch: 0.5, bend: 18, shrug: 20 }),
};
export type PoseName = keyof typeof POSES;
type PK = PoseName | (Partial<Pose> & { base?: PoseName });
const toP = (k: PK): Pose => (typeof k === "string" ? POSES[k] : { ...POSES[k.base ?? "stand"], ...k });
export const mixPose = (a: Pose, b: Pose, t: number): Pose => { const o = {} as Record<string, unknown>; for (const k of Object.keys(a) as (keyof Pose)[]) { const x = a[k], y = b[k]; o[k] = Array.isArray(x) ? x.map((v, i) => L(v, (y as P3)[i], t)) : L(x as number, y as number, t); } return o as Pose; };
/** out past the mark, then settle */
export const spring = (u: number, k = 1.5) => { const x = cl(u) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2; };
/** pose over time, with a small dip the other way before each move: [[frame, pose, frames = 9], ...] */
export const actPose = (f: number, keys: [number, PK, number?][]): Pose => {
  let c = toP(keys[0][1]);
  for (const [t, k, d = 9] of keys.slice(1)) { if (f < t - 3) break; const to = toP(k); if (f < t) { c = mixPose(c, to, -0.07 * ((f - t + 3) / 3)); break; } const u = (f - t) / d; c = mixPose(c, to, L(-0.07, 1, spring(u))); if (u < 1) c = { ...c, sq: c.sq * (1 + 0.05 * Math.sin(Math.PI * cl(u) * 2)) }; }
  return c;
};
/** run cycle, phase 0..1; k = how wild */
export const runPose = (ph: number, k = 1): Pose => { const a = ph * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), lift = (v: number) => 120 * k * Math.max(0, v); return Q({ bend: 16 * k, rise: 34 * k * Math.abs(s), sq: 1 + 0.05 * Math.cos(2 * a), lean: 4 * s,
  fL: [0, lift(c), 130 * k * s], fR: [0, lift(-c), -130 * k * s], L: [16, -34 + 50 * k * Math.max(0, -s), -54 * s * k + 14], R: [16, -34 + 50 * k * Math.max(0, s), 54 * s * k + 14] }); };
export const walkPose = (ph: number): Pose => { const a = ph * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return Q({ rise: 7 * Math.abs(c) - 7, lean: 1.5 * s, fL: [0, 34 * Math.max(0, c), 62 * s], fR: [0, 34 * Math.max(0, -c), -62 * s], L: [10, -90, -24 * s], R: [10, -90, 24 * s] }); };

// ---------------- who ----------------
type Ball = [number, number, number, number]; // x, y, z, r in head half-widths from the head centre
export type Hair = { col: string; /** each group is wrapped in one smooth outline; drawn in front or behind by its depth */ mass: Ball[][]; /** hairline height over the brow (-1 chin .. 1 crown) by angle from the nose, in degrees */ line?: (lon: number) => number; shine?: string };
export type Who = {
  n: string; seed: number; skin: string; /** head half-width, head height/width */ A?: number; hh?: number; torso?: number; legs?: number; /** torso half width, depth, pear (+ = wide hips) */ tw?: number; td?: number; pear?: number;
  top: string; pants: string; shoes: string; boot?: number; sleeve?: number; cuff?: string | null; skirt?: string; hair?: Hair; ears?: boolean; lash?: boolean; brow?: string; browW?: number; tache?: string; eye?: number; nose?: number;
  glasses?: number; glassCol?: string; /** extra drawing on the body and head; p3 puts a 3D point on the card */ onBody?: (p: Pen, g: Geo) => void; onHead?: (p: Pen, g: HeadGeo) => void; neckless?: boolean;
};
export type Geo = { at: (v: P3) => { p: P2; d: number }; yaw: number; T: P2[]; cx: number; top: number; bot: number; a: number; light: number; hands: P2[] };
export type HeadGeo = { at: (lon: number, lat: number, r?: number) => { p: P2; k: number }; ball: (b: Ball) => { p: P2; d: number; r: number }; yaw: number; A: number; H: number; u: number; c: P2; light: number; f: Face; /** which head, when there are several */ i: number };
export type HandShape = "fist" | "open" | "point" | "thumb" | "up1" | "none";
export type Draw = { yaw: number; face: Face; pose: Pose; look?: [number, number]; lid?: number; light?: number; rim?: string; hands?: [HandShape, HandShape]; /** draw only part of them */ only?: "head" | null; /** more than one head: offsets in units, own tilt and face */ heads?: { dx: number; dy?: number; tilt?: number; face?: Face }[]; t?: number; /** things held: drawn at each hand, above or below it */ hold?: (p: Pen, hands: [P2, P2], g: Geo) => void };

const hull = (pts: P2[]): P2[] => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const half = (l: P2[]) => { const h: P2[] = []; for (const q of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s), ...half(s.reverse())]; };
const SKIN_SH: P3 = [0.93, 0.8, 0.8], CLOTH_SH: P3 = [0.62, 0.6, 0.76];

/** warm edge light on the side the light comes from, inside the ink */
const rimLight = (p: Pen, pts: P2[], light: number, col: string, w: number, a = 0.75) => { const g = p.g; g.save(); p.path(pts, true); g.clip(); const dx = Math.cos(light) * w, dy = Math.sin(light) * w; g.beginPath(); g.rect(-400, -400, 2400, 2600); pts.forEach(([x, y], i) => (i ? g.lineTo(x - dx, y - dy) : g.moveTo(x - dx, y - dy))); g.closePath(); g.globalAlpha = a; g.fillStyle = col; g.fill("evenodd"); g.restore(); };

export const person = (p: Pen, w: Who, o: Draw) => {
  const A = w.A ?? 118, H = A * (w.hh ?? 0.95), HH = 2 * H, u = A / 50, P = o.pose, light = o.light ?? rad(-125), ow = 5.2 * u, thick = thickAngle(light), t = o.t ?? 0;
  const ya = rad(o.yaw), cy = Math.cos(ya), sy = Math.sin(ya), X0 = CW / 2, sit = P.sit;
  const Th = (w.torso ?? 1.05) * HH, Lg = (w.legs ?? 1.25) * HH * (1 - 0.34 * P.crouch) * (1 - 0.3 * sit), TW = (w.tw ?? 0.72) * A, TD = (w.td ?? 0.62) * A;
  const sqY = P.sq, sqX = 1 / Math.sqrt(P.sq), hipY = Lg + P.rise, lean = rad(P.lean), bend = rad(P.bend);
  const X = (v: P3): P2 => [X0 + v[0] * cy + v[2] * sy, CY - v[1]], dep = (v: P3) => -v[0] * sy + v[2] * cy;
  // upper body: local (from the hip) -> squash -> bend forward -> lean -> world
  const up = (v: P3): P3 => { const x = v[0] * sqX, y = v[1] * sqY, z = v[2] * sqX, y1 = y * Math.cos(bend) - z * Math.sin(bend), z1 = y * Math.sin(bend) + z * Math.cos(bend); return [P.hipX + x * Math.cos(lean) + y1 * Math.sin(lean), hipY + y1 * Math.cos(lean) - x * Math.sin(lean), z1]; };
  const stroke2 = (pts: P2[], wd: number, col: string) => { p.stroke(pts, wd + 2 * ow * 0.85); p.stroke(pts, wd, col); };

  // ---- legs ----
  const legs = ([["L", -1, P.fL], ["R", 1, P.fR]] as const).map(([, s, f]) => { const hip: P3 = [P.hipX + s * 0.36 * TW, hipY + 6, 0], foot: P3 = [s * (0.42 * TW + 4) + f[0], 16 + f[1], f[2] + sit * 0.62 * HH]; const mid: P3 = [(hip[0] + foot[0]) / 2 + s * (4 + 26 * P.crouch), (hip[1] + foot[1]) / 2 + (sit ? 0.5 * Lg * sit : 0), (hip[2] + foot[2]) / 2 + 14 + 54 * P.crouch + 0.3 * f[1] + 0.2 * HH * sit]; return { s, hip, mid, foot, d: dep(mid) }; }).sort((a, b) => a.d - b.d);
  const drawLeg = (l: (typeof legs)[0]) => {
    const H2 = X(l.hip), M = X(l.mid), F2 = X(l.foot), lw = (w.boot ? 11 : 9) * u, b = w.boot ?? 0.8;
    p.stroke(curve(H2, M, F2), lw + 1.7 * ow); p.stroke(curve(H2, M, F2), lw, w.pants);
    const toe = X([l.foot[0] + l.s * 10, l.foot[1] + 2, l.foot[2] + 34 * b]), heel = X([l.foot[0], l.foot[1] + 3, l.foot[2] - 12 * b]), bw = 17 * u * b;
    if (w.boot) { stroke2([F2, [F2[0], F2[1] - 17 * u]], 15 * u * b, w.shoes); p.stroke([[F2[0] - 7.5 * u, F2[1] - 20 * u], [F2[0] + 7.5 * u, F2[1] - 20 * u]], 5 * u, mix(w.shoes, "#ffffff", 0.35)); }
    stroke2([[heel[0], heel[1] - 4 * u], [toe[0], toe[1] - 4 * u]], bw, w.shoes); p.stroke([[heel[0] - 2 * u, heel[1] + bw * 0.32 - 3 * u], [toe[0] + 2 * u, toe[1] + bw * 0.32 - 3 * u]], 3 * u, w.boot ? "#f6ead2" : INK);
  };

  // ---- body contour ----
  const aT = Math.hypot(TW * cy, TD * sy) * sqX, c0 = X(up([0, 0, 0])), c1 = X(up([0, Th, 0])), tilt = Math.atan2(c1[0] - c0[0], c0[1] - c1[1]), tl = Math.max(0.5 * Th, Math.hypot(c1[0] - c0[0], c1[1] - c0[1])), tc: P2 = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
  const T = blobPts(tc[0], tc[1], { a: aT, b: tl / 2 + 10 * u, nTop: 2.1, nBot: 2.7, egg: w.pear ?? 0.1, asym: 0, rot: tilt, noise: 0.006, seed: w.seed + 7 });
  const at = (v: P3) => { const q = up(v); return { p: X(q), d: dep(q) }; };
  const geo: Geo = { at, yaw: o.yaw, T, cx: tc[0], top: c1[1], bot: c0[1], a: aT, light, hands: [] };

  // ---- arms: two bones, elbow out and down ----
  const armL = 0.98 * HH;
  const arms = ([[-1, P.L, 0], [1, P.R, 1]] as const).map(([s, h, i]) => {
    const sh = up([s * TW * 0.8, Th * 0.84 + P.shrug, 0]); const raw: P3 = [s * h[0] * u, h[1] * u, h[2] * u], l0 = Math.hypot(...raw), k = Math.min(1, armL / l0), hd: P3 = [sh[0] + raw[0] * k, sh[1] + raw[1] * k, sh[2] + raw[2] * k];
    const l = Math.min(l0, armL), off = Math.sqrt(Math.max(0, (armL / 2) ** 2 - (l / 2) ** 2)), nd: P3 = [s * 0.75, -0.62, -0.25], el: P3 = [(sh[0] + hd[0]) / 2 + nd[0] * off, (sh[1] + hd[1]) / 2 + nd[1] * off, (sh[2] + hd[2]) / 2 + nd[2] * off];
    return { s, i, sh: X(sh), el: X(el), hd: X(hd), d: 0.4 * dep(el) + 0.6 * dep(hd), high: hd[1] > hipY + Th * 0.6 };
  });
  geo.hands = [arms[0].hd, arms[1].hd];
  const drawArm = (a: (typeof arms)[0]) => {
    const sw = (w.sleeve ?? 11) * u, col = a.d < 0 ? mul(w.top, [0.8, 0.78, 0.88]) : w.top, c = curve(a.sh, [a.el[0] * 0.8 + 0.1 * (a.sh[0] + a.hd[0]), a.el[1] * 0.8 + 0.1 * (a.sh[1] + a.hd[1])], a.hd, 14), pre = c.slice(0, -2), dx = a.hd[0] - c[10][0], dy = a.hd[1] - c[10][1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const hs = o.hands?.[a.i] ?? "fist", hr = 8.2 * u, hx = a.hd[0], hy = a.hd[1], skin = a.d < 0 ? mul(w.skin, [0.92, 0.84, 0.86]) : w.skin;
    if (hs !== "none") {
      const fing = (ang: number, len: number, wd = 6.2) => { const ca = Math.cos(ang), sa = Math.sin(ang), q: P2[] = [[hx + ca * 4 * u, hy + sa * 4 * u], [hx + ca * len * u, hy + sa * len * u]]; p.stroke(q, wd * u + 1.5 * ow); return () => p.stroke(q, wd * u, skin); };
      const ang = Math.atan2(uy, ux), F2: (() => void)[] = [];
      if (hs === "open") for (const q of [-0.95, -0.32, 0.3, 0.9]) F2.push(fing(ang + q, 17, 5.4)); if (hs === "point") F2.push(fing(ang, 24)); if (hs === "up1") F2.push(fing(-Math.PI / 2 - a.s * 0.05, 27, 7)); if (hs === "thumb") F2.push(fing(-Math.PI / 2 - a.s * 0.2, 19, 7));
      p.ell(hx, hy, hr, hr, skin, 2 * ow * 0.8); F2.forEach((d) => d()); p.ell(hx, hy, hr, hr, skin, 0);
    }
    p.stroke(pre, sw + 1.7 * ow); p.stroke(pre, sw, col); if (o.rim && a.d > -20) { const rx = Math.cos(light) * sw * 0.3, ry = Math.sin(light) * sw * 0.3; p.g.globalAlpha = 0.5; p.stroke(pre.slice(2).map(([x, y]) => [x + rx, y + ry] as P2), sw * 0.2, o.rim); p.g.globalAlpha = 1; }
    if (w.cuff !== null) { const e = pre[pre.length - 1], cw = sw * 0.72; const q: P2[] = [[e[0] - uy * cw, e[1] + ux * cw], [e[0] + uy * cw, e[1] - ux * cw]]; p.stroke(q, 6 * u + 1.6 * ow); p.stroke(q, 6 * u, w.cuff ?? mul(w.top, [0.82, 0.8, 0.85])); }
  };

  // ---- head ----
  const fc = o.face, hyaw = o.yaw + P.headYaw, neck = up([0, Th + H * 0.82, P.crane * 2.2 + 4]), hcx = X(neck)[0], hcy = X(neck)[1], A0 = A * (1 + 0.5 * (sqX - 1)), tiltH = rad(P.headTilt * (cy >= -0.2 ? 1 : -1)) + tilt * 0.55;
  const wrap = (((hyaw + 180) % 360) + 360) % 360 - 180, ab = Math.abs(wrap), fy = Math.sign(wrap) * (ab < 90 ? 64 * Math.sin(rad(ab)) : 64 + (ab - 90) * 1.3), hy2 = rad(wrap); // cheat: a side view still shows an eye
  const pit = rad(P.nod + P.bend * 0.25);
  const ball = (b: Ball) => { const x = b[0] * A0, y = b[1] * A0 * Math.cos(pit) + b[2] * A0 * Math.sin(pit) * 0.6, z = b[2] * A0; return { p: [x * Math.cos(hy2) + z * Math.sin(hy2), -y] as P2, d: -x * Math.sin(hy2) + z * Math.cos(hy2), r: b[3] * A0 }; };
  const on = (lon: number, lat: number, r = 1) => { const a = rad(lon + fy), cl2 = Math.cos(rad(lat)); return { p: [Math.sin(a) * A0 * r * cl2, -Math.sin(rad(lat) + pit * 0.9) * H * r] as P2, k: Math.cos(a) }; };
  const head1 = (hi: number, dx: number, dy: number, dt: number, fc: Face) => {
    const g = p.g; g.save(); g.translate(hcx + dx, hcy + H * 0.82 - dy); g.rotate(tiltH + rad(dt)); g.translate(0, -H * 0.82);
    const lt = light - tiltH, h = w.hair, masses = (h?.mass ?? []).map((m) => { const b = m.map(ball); return { h: hull(b.flatMap((q) => ellPts(q.p[0], q.p[1], q.r, q.r, 0, 360, 0, 22))), d: b.reduce((s, q) => s + q.d, 0) / b.length, b }; });
    const drawMass = (m: (typeof masses)[0], far: boolean) => { const c = far ? mul(h!.col, [0.78, 0.76, 0.84]) : h!.col; p.shadedFill(m.h, c, mul(c, [0.66, 0.62, 0.74]), lt, A0 * 0.9, 0.5, 0.9, 1.4); if (o.rim) rimLight(p, m.h, lt, o.rim, 5 * u, 0.55); p.inkRing([...m.h].reverse().reverse(), ow, thick, 0.3);
      if (h!.shine && !far) { const q = m.b[0]; p.arc(q.p[0], q.p[1], q.r * 0.62, q.r * 0.62, 205, 265, 4.4 * u, h!.shine); } };
    masses.filter((m) => m.d < 0.02 * A0).sort((a, b) => a.d - b.d).forEach((m) => drawMass(m, m.d < -0.25 * A0));
    if (w.ears !== false) for (const s of [-1, 1]) { const e = ball([s * 1.0, -0.08, -0.05, 0.17]); if (e.d > -0.5 * A0) { p.ell(e.p[0], e.p[1], e.r * 0.85, e.r, w.skin, ow * 1.3); p.arc(e.p[0], e.p[1], e.r * 0.4, e.r * 0.5, 120, 300, 2.4 * u); } }
    const C = blobPts(0, 0, { a: A0, b: H, nTop: 2, nBot: 2.35, egg: -0.07, asym: 0.05 * Math.sin(hy2), rot: 0, noise: 0.006, seed: w.seed });
    const ns = on(0, -6, 1.03), nr = (w.nose ?? 6.5) * u, nose = ab > 38 && ab < 125; if (nose) p.ell(ns.p[0], ns.p[1], nr, nr * 0.95, w.skin, ow * 1.7);
    p.shadedFill(C, w.skin, mul(w.skin, SKIN_SH), lt, A0, 0.45, 0.95, 1.35);
    if (o.rim) rimLight(p, C, lt, o.rim, 5 * u, 0.5);
    if (h) { // hair covers all but the face window
      const line = h.line ?? (() => 0.42), win: P2[] = []; for (let l = -88; l <= 88; l += 4) { const a = Math.max(-90, Math.min(90, l + fy)); win.push([Math.sin(rad(a)) * A0 * 1.01, -line(l) * H - Math.sin(pit) * H * 0.5]); }
      p.clip(C, () => { p.g.save(); p.g.beginPath(); p.g.rect(-500, -500, 1000, 1000); if (ab < 150) { const e = win.length - 1; win.forEach(([x, y], i) => (i ? p.g.lineTo(x, y) : p.g.moveTo(x, y))); p.g.lineTo(win[e][0], 600); p.g.lineTo(win[0][0], 600); p.g.closePath(); } p.g.clip("evenodd"); p.shadedFill(C, h.col, mul(h.col, [0.66, 0.62, 0.74]), lt, A0, 0.45, 0.9, 1.35); if (o.rim) rimLight(p, C, lt, o.rim, 5 * u, 0.55);
        if (h.shine) p.arc(-0.1 * A0, 0.1 * H, A0 * 0.72, H * 0.8, 215, 258, 5 * u, h.shine); p.g.restore(); if (ab < 150) p.stroke(win, 3.6 * u); });
    }
    p.inkRing(C, ow, thick); if (nose) p.ell(ns.p[0], ns.p[1], nr, nr * 0.95, w.skin, 0);
    const hg: HeadGeo = { at: on, ball, yaw: wrap, A: A0, H, u, c: [0, 0], light: lt, f: fc, i: hi };
    drawFace(p, w, fc, o, on, fy, u, A0);
    masses.filter((m) => m.d >= 0.02 * A0).sort((a, b) => a.d - b.d).forEach((m) => drawMass(m, false));
    w.onHead?.(p, hg); g.restore();
  };
  const head = () => (o.heads ?? [{ dx: 0 }]).forEach((q, i) => head1(i, q.dx, q.dy ?? 0, q.tilt ?? 0, q.face ?? fc));
  if (o.only === "head") { head(); return; }
  arms.filter((a) => a.d < -6).forEach(drawArm);
  legs.forEach(drawLeg);
  p.gradFill(T, w.top, mul(w.top, CLOTH_SH), light, 0.3); if (o.rim) rimLight(p, T, light, o.rim, 6 * u, 0.55);
  p.clip(T, () => w.onBody?.(p, geo)); p.inkRing(T, ow, thick);
  const low = arms.filter((a) => a.d >= -6 && !a.high), high = arms.filter((a) => a.d >= -6 && a.high);
  low.forEach(drawArm); head(); high.forEach(drawArm); o.hold?.(p, [arms[0].hd, arms[1].hd], geo); void t;
};

/** a face on anything flat (a toaster, a cake): centre x,y and size u (2.4 = a person) */
export const faceAt = (p: Pen, x: number, y: number, u: number, f: Face, o: { look?: [number, number]; lid?: number; t?: number } = {}, w: Partial<Who> = {}) => drawFace(p, { n: "", seed: 1, skin: "#fff", top: "#fff", pants: "#fff", shoes: "#fff", ...w }, f, { yaw: 0, face: f, pose: POSES.stand, ...o }, (lon, lat) => ({ p: [x + lon * 0.95 * u, y - lat * 0.85 * u], k: 1 }), 0, u, 50 * u);
const drawFace = (p: Pen, w: Who, f: Face, o: Draw, on: (a: number, b: number, r?: number) => { p: P2; k: number }, fy: number, u: number, A: number) => {
  const look = o.look ?? [0, 0], lid = cl(1 - (o.lid ?? 0)), es = w.eye ?? 1, back = Math.abs(fy) > 100;
  if (back) return;
  for (const s of [-1, 1]) {
    const e = on(s * 17.5, 3); if (e.k < 0.2) continue; const [x, y] = e.p, k = 0.35 + 0.65 * e.k, r = 11.5 * u * es * f.ball, rx = r * k, asy = s > 0 ? 1 - f.asy : 1, oU = f.up * lid * asy, oL = 1 - f.sq;
    const close = (q: number) => -f.arch * 0.55 * r * (1 - q * q) + s * q * f.slant * -0.5 * r * cl(f.up * 2), top = (q: number) => L(close(q), -r * Math.sqrt(1 - q * q), cl(oU, 0, 1.05)), bot = (q: number) => L(close(q), r * Math.sqrt(1 - q * q), cl(oL * Math.min(1, lid * 1.4)));
    const qs = Array.from({ length: 17 }, (_, i) => -1 + i / 8), U = qs.map((q) => [x + q * rx, y + top(q)] as P2), D = qs.map((q) => [x + q * rx, y + bot(q)] as P2), openH = bot(0) - top(0);
    if (openH > 2.2 * u) { const shape = [...U, ...[...D].reverse()]; p.poly(shape, "#fffdf6", 0); p.clip(shape, () => { const pr = 4.9 * u * es * f.pup; p.ell(x + look[0] * rx * 0.55, y - look[1] * r * 0.5 + 0.5 * u, pr * (0.5 + 0.5 * k), pr * 1.12, INK, 0); }); p.stroke(D, 2.2 * u); }
    p.stroke(U, (w.lash ? 4.4 : 3.8) * u);
    if (w.lash) { const c = s > 0 ? U[15] : U[1]; for (const [dx, dy] of [[7, -5], [5.5, -9.5]]) p.stroke([c, [c[0] + s * dx * u * k, c[1] + dy * u]], 3 * u); }
    if (f.tears > 0.05) { const q = ((o.t ?? 0) * 0.06 + (s > 0 ? 0.5 : 0)) % 1; p.stroke([[x + s * 2 * u, y + 7 * u], [x + s * 5 * u, y + 30 * u * f.tears]], 8 * u, "#8ed0ff"); p.ell(x + s * 5 * u, y + (20 + 26 * q) * u, 5 * u, 6.5 * u, "#b8e4ff", 2 * u); }
    const by = y - r - 6.5 * u + (1 - cl(oU)) * 4 * u, lift = s > 0 ? f.bl : 0, bw = (w.browW ?? 5) * u;
    taper(p, [x - s * 8.5 * u * k, by + (f.bi - lift * 0.6) * u], [x + s * 9.5 * u * k, by + (f.bo - lift) * u], bw, bw * 0.55, w.brow ?? INK);
  }
  const n = on(0, -7, 1.02); if (Math.abs(fy) < 42) p.stroke(curve([n.p[0] + 2.5 * u, n.p[1] - 4 * u], [n.p[0] + 6 * u, n.p[1] + 1 * u], [n.p[0] + 0.5 * u, n.p[1] + 2.5 * u]), 2.8 * u);
  const m = on(0, -27), k = 0.3 + 0.7 * Math.max(0, m.k), mx = m.p[0] - Math.sin(rad(fy)) * 5 * u, my = m.p[1] - 1 * u, W = f.mw * u, qs = Array.from({ length: 29 }, (_, i) => -1 + i / 14);
  const mid = (q: number) => f.mc * 0.42 * W * (1 - q * q) - f.mc * 0.2 * W - f.ms * q * 0.28 * W + f.mv * 2.2 * u * Math.sin(q * 9 + 0.35 * (o.t ?? 0)), dr = (q: number) => Math.sqrt(Math.max(0, 1 - q * q));
  const U = qs.map((q) => [mx + q * W * k, my + mid(q) - f.mr * f.mo * 0.45 * W * dr(q)] as P2), D = qs.map((q) => [mx + q * W * k, my + mid(q) + f.mo * (1 - 0.45 * f.mr) * 0.95 * W * dr(q)] as P2);
  if (f.mo > 0.06) {
    const S = [...U, ...[...D].reverse()], hgt = f.mo * 0.95 * W; p.poly(S, "#5a1e28", 0);
    p.clip(S, () => { if (f.mt < 1.4) { p.ell(mx + 1 * u, my + f.mc * 0.25 * W + hgt * 0.86, W * 0.62 * k, hgt * 0.42, "#e8697a", 0); } if (f.mt > 0.05) { const th = f.mt >= 1.4 ? hgt * 2 : hgt * 0.34 * f.mt; p.poly([...U.map(([x, y]) => [x, y - 4 * u] as P2), ...[...U].reverse().map(([x, y]) => [x, y + th] as P2)], "#fffdf6", 0);
      if (f.mt >= 1.4) { const nT = Math.max(5, Math.round(W / (3.4 * u))); for (let i = 1; i < nT; i++) { const q = -1 + (2 * i) / nT; p.stroke([[mx + q * W * k, my + mid(q) - hgt], [mx + q * W * k, my + mid(q) + hgt * 1.1]], 1.5 * u); } p.stroke(qs.map((q) => [mx + q * W * k, my + mid(q) + hgt * (0.47 - 0.45 * f.mr) * dr(q)] as P2), 1.5 * u); } } });
    p.poly(S, null, 3.2 * u);
  } else p.stroke(U, 4 * u);
  if (w.tache && m.k > 0.1) for (const s of [-1, 1]) taper(p, [mx + s * 1.5 * u, my - 7.5 * u], [mx + s * 17 * u * k, my - 9.5 * u - f.mc * 3 * u], 5 * u, 1.6 * u, w.tache);
  if (w.glasses) for (const s of [-1, 1]) { const e = on(s * 17.5, 3); if (e.k > 0.2) { p.ell(e.p[0], e.p[1], w.glasses * u * (0.35 + 0.65 * e.k), w.glasses * u, null, (w.glassCol ? 5.6 : 3.6) * u); if (w.glassCol) { p.g.strokeStyle = w.glassCol; p.g.lineWidth = 3 * u; p.g.stroke(); } } }
  if (f.sweat > 0.05) { const d = ((o.t ?? 0) * 0.025) % 1, q = on(fy > 0 ? -38 : 38, 30 - 26 * d); p.g.globalAlpha = cl(f.sweat * 2 * (1 - d)); p.poly([...curve([q.p[0], q.p[1] - 9 * u], [q.p[0] + 6 * u, q.p[1] + 1 * u], [q.p[0], q.p[1] + 5 * u]), ...curve([q.p[0], q.p[1] + 5 * u], [q.p[0] - 6 * u, q.p[1] + 1 * u], [q.p[0], q.p[1] - 9 * u])], "#9fd8ff", 2.2 * u); p.g.globalAlpha = 1; }
  void A;
};
