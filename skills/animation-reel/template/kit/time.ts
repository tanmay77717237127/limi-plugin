// Timing helpers and the camera. Everything is keyed to spoken words (words.json) or plain frames.
export type V3 = [number, number, number];
export const FPS = 30;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const back = (u: number, k = 1.7) => { const x = clamp01(u) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2; };
/** seeded random 0..1 */
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** damped wobble after frame t */
export const ring = (f: number, t: number, a: number, k = 7, w = 0.8) => (f < t ? 0 : a * Math.exp(-(f - t) / k) * Math.cos((f - t) * w));
export type Words = { frames: number; words: { w: string; s: number; e: number; g: string }[] };
/** frame a word starts on, inside one script line: at("bill", "came") */
export const wordsOf = (W: Words) => (line: string, word?: string, end = false) => { const l = W.words.filter((x) => x.g === line), k = word ? l.find((x) => x.w.toLowerCase().replace(/[^a-z0-9']/g, "") === word) : end ? l[l.length - 1] : l[0]; if (!k) throw new Error(`no word ${line}/${word}`); return Math.round((end ? k.e : k.s) * FPS); };
// ---- captions: one to three words, broken at punctuation ----
export type Cap = { t: string; a: number; b: number };
export const captions = (W: Words): Cap[] => {
  const o: Words["words"][] = []; let c: Words["words"] = []; const len = (l: Words["words"]) => l.map((x) => x.w).join(" ").length;
  for (const x of W.words) { if (c.length && (c.length >= 3 || len([...c, x]) > 15 || /[.,?]$/.test(c[c.length - 1].w) || c[0].g !== x.g)) { o.push(c); c = []; } c.push(x); } o.push(c);
  return o.map((ws, i) => { const a = Math.round(ws[0].s * FPS), e = Math.round(ws[ws.length - 1].e * FPS) + 5, n = o[i + 1] ? Math.round(o[i + 1][0].s * FPS) : W.frames; return { t: ws.map((x) => x.w).join(" ").replace(/,/g, ""), a, b: n - e < 8 ? n : e }; });
};
// ---- camera ----
export type Cam = { pos: V3; look: V3; fov: number; /** radians */ roll: number; /** lens blur, 0 = all sharp, 8 = medium, 14 = close-up */ c: number; focus?: V3 };
export type Fr = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { /** frame this key takes over */ f: number; /** glide length; none = cut */ dur?: number; s: (f: number) => Fr };
/** slow creep: no hold is ever still. rate per frame, e.g. 0.002 */
export const push = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
/** camera at pos looking at look, pulled in by k (use push) */
export const D = (pos: V3, look: V3, k: number, r: Partial<Cam> = {}): Fr => ({ pos: pos.map((v, i) => look[i] + (v - look[i]) * k) as V3, look, ...r });
const full = (c: Fr): Cam => ({ fov: 40, roll: 0, c: 0, ...c }), l3 = (a: V3, b: V3, k: number) => a.map((v, i) => v + (b[i] - v) * k) as V3;
const mixc = (a: Cam, b: Cam, k: number): Cam => ({ pos: l3(a.pos, b.pos, k), look: l3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), c: lerp(a.c, b.c, k), focus: l3(a.focus ?? a.look, b.focus ?? b.look, k) });
/** camera for a shot; kicks = [[frame, strength 1..3], ...] shake on impacts */
export const camera = (K: Key[], f: number, kicks: [number, number][] = []): Cam => {
  let c = full(K[0].s(f)); for (const k of K.slice(1)) { if (f < k.f) break; c = k.dur ? mixc(c, full(k.s(f)), glide((f - k.f) / k.dur)) : full(k.s(f)); }
  let a = 0; for (const [t, g] of kicks) { const n = f - t; if (n >= 0 && n < 8) a += g * (n % 2 ? -1 : 1) * (1 - n / 8) ** 1.5; }
  if (a) { const d = c.look.map((v, i) => v - c.pos[i]), L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a; c = { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 }; }
  return c;
};
