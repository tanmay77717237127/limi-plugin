// The stage: put people, effects and shadows into the 3D world for one frame. Everything here is a card drawn with the Pen.
import * as THREE from "three";
import { Pen, fxBurst, fxPuff, fxContact } from "./toon";
import { person, Who, Face, Pose, FACES, POSES, FaceName, PoseName, HandShape, Draw, CW, CH, CY, CU, P3 } from "./rig";
import { hh, V3 } from "./time";

export type Place = { key: string; draw: (p: Pen) => void; cw: number; ch: number; k: number; x: number; y: number; z: number; w: number; h: number; ax: number; ay: number;
  roll?: number; yaw?: number; flat?: boolean; blob?: boolean; soft?: boolean; lit?: boolean; bill?: boolean; add?: boolean; order?: number; opacity?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; id: string; f: number };
const LID = [0.5, 1, 1, 0.5];
const blink = (f: number, i: number) => { let s = Math.round(-60 * hh(i, 9)); for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(26 + 60 * hh(i * 31 + n, 13)); } return 0; };
export type PersonOpts = { /** way they face in the world, degrees: 0 = toward +z, 90 = toward +x */ dir?: number; face?: Face | FaceName; pose?: Pose | PoseName; scale?: number; hands?: [HandShape, HandShape]; /** eyes -1..1 right/up */ look?: [number, number]; /** world point to watch: turns eyes and head */ watch?: V3;
  rim?: string; shadow?: boolean; roll?: number; hold?: Draw["hold"]; heads?: Draw["heads"]; only?: "head"; lid?: number; order?: number; still?: boolean; /** 0..1: sinks into the room shade, for people far from the light */ dim?: number; dimCol?: string };

export class Stage {
  out: Place[] = [];
  constructor(public c: CamInfo, public rim?: string) {}
  /** world position of a shoulder-relative hand etc. is not needed often; use `hold` to draw a held thing */
  person(who: Who, x: number, y: number, z: number, o: PersonOpts = {}) {
    const f = this.c.f, sc = o.scale ?? 1, cp = this.c.pos, ca = (Math.atan2(cp.x - x, cp.z - z) * 180) / Math.PI, dir = o.dir ?? ca, norm = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180, yaw = norm(dir - ca);
    const face = typeof o.face === "string" ? FACES[o.face] : o.face ?? FACES.neutral; let pose = typeof o.pose === "string" ? POSES[o.pose] : o.pose ?? POSES.stand, look = o.look;
    if (o.watch) { const a = norm((Math.atan2(o.watch[0] - x, o.watch[2] - z) * 180) / Math.PI - dir), hy = Math.max(-75, Math.min(75, a)) * 0.75; pose = { ...pose, headYaw: pose.headYaw + hy }; look ??= [Math.max(-1, Math.min(1, (norm(a + yaw) - (yaw + hy)) / 30)), Math.max(-1, Math.min(1, (o.watch[1] - y - 1.3 * sc) / 1.2))]; }
    if (!o.still) { const b = Math.sin(f * 0.13 + who.seed * 1.7); pose = { ...pose, sq: pose.sq * (1 + 0.008 * b), headTilt: pose.headTilt + 0.9 * Math.sin(f * 0.07 + who.seed) }; }
    const light = Math.atan2(-this.c.sun.y, this.c.sun.dot(this.c.right)), d = cp.distanceTo(new THREE.Vector3(x, y + 1, z)) / sc, k = d < 2.2 ? 2.2 : d < 4 ? 1.6 : d < 7 ? 1.1 : d < 12 ? 0.7 : 0.45;
    const dr: Draw = { yaw, face, pose, look, lid: o.lid ?? blink(f, who.seed * 7), light, rim: o.rim ?? this.rim, hands: o.hands, hold: o.hold, heads: o.heads, only: o.only ?? null, t: f };
    this.out.push({ key: `${who.n}|${f}|${this.out.length}`, cw: CW, ch: CH, k, draw: (p) => { person(p, who, dr); if (o.dim) { const g = p.g; g.save(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = o.dim; g.fillStyle = o.dimCol ?? "#3a1f45"; g.fillRect(0, 0, CW, CH); g.restore(); } }, x, y, z, w: CW * CU * sc, h: CH * CU * sc, ax: 0.5, ay: CY / CH, roll: o.roll, lit: true, order: o.order });
    if (o.shadow !== false) this.shadow(x, y, z, sc);
  }
  /** soft dark pool where something touches the floor */
  shadow(x: number, y: number, z: number, s = 1, k = 1) { const c = "#" + [0.5, 0.42, 0.58].map((v) => Math.round(255 * (1 - (1 - v) * k)).toString(16).padStart(2, "0")).join(""); this.out.push({ key: "ct" + c, cw: 128, ch: 128, k: 1, draw: (p) => fxContact(p, c), x, y: y + 0.02, z, w: 0.95 * s, h: 0.6 * s, ax: 0.5, ay: 0.5, flat: true, blob: true }); }
  /** any drawing as a card. Give lit: true for solid things, bill: true to face the lens fully. cw/ch = drawing size, ww = width in metres */
  card(key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, ww: number, o: Partial<Place> = {}) { this.out.push({ key, cw, ch, k: 1, draw, x, y, z, w: ww, h: (ww * ch) / cw, ax: 0.5, ay: 0.5, bill: !o.lit, ...o }); }
  burst(f0: number, x: number, y: number, z: number, s: number, n = 9) { const u = (this.c.f - f0) / n; if (u >= 0 && u < 1) this.card("burst" + Math.round(u * 20), 500, 500, (p) => fxBurst(p, u), x, y, z, s); }
  puff(f0: number, x: number, y: number, z: number, s: number, n = 14) { const u = (this.c.f - f0) / n; if (u >= 0 && u < 1) this.card("puff" + Math.round(u * 20), 300, 300, (p) => fxPuff(p, u), x, y, z, s, { soft: true }); }
  /** glow round a lamp, or a light pool on the floor (flat) */
  glow(x: number, y: number, z: number, s: number, col = "#ffc27a", a = 0.5, o: Partial<Place> = {}) { this.card("glow" + col, 256, 256, (p) => { const g = p.g, r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, col); r.addColorStop(0.25, col + "88"); r.addColorStop(1, col + "00"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }, x, y, z, s, { add: true, opacity: a, ...o }); }
}
void ({} as P3);
