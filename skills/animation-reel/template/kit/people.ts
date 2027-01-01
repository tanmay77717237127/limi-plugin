// A wardrobe of hair and bodies, and a different stranger for every number. Your own lead goes in src/cast.ts.
import { Pen, INK, P2, mul, curve, ellPts } from "./toon";
import { Hair, Who, HeadGeo, Geo, P3 } from "./rig";

// ---------------- hair styles (balls in head half-widths: x, y, z, r) ----------------
type Ball = [number, number, number, number];
const ring = (y: number, r: number, R: number, a0: number, a1: number, n: number): Ball[] => Array.from({ length: n }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180; return [Math.sin(a) * R, y, Math.cos(a) * R, r]; });
export const HAIR = {
  short: (col: string, shine?: string): Hair => ({ col, shine, mass: [[[0, 0.5, -0.25, 0.7], [0, 0.1, -0.5, 0.58]], [[-0.25, 1.0, 0.1, 0.2], [0.2, 1.05, 0.2, 0.24], [0.45, 0.92, 0.1, 0.16]]], line: (l) => 0.5 + 0.07 * Math.sin(l * 0.11) - 0.5 * (Math.abs(l) / 88) ** 3 }),
  slick: (col: string, shine?: string): Hair => ({ col, shine, mass: [[[0, 0.45, -0.3, 0.72], [0, 0, -0.5, 0.55]]], line: (l) => 0.72 - 0.34 * Math.exp(-((l / 9) ** 2)) * 0 - 0.75 * (Math.abs(l) / 88) ** 2.4 + 0.1 * Math.cos(l * 0.07) }),
  bun: (col: string, shine?: string): Hair => ({ col, shine, mass: [[[0, 0.4, -0.3, 0.74], [0, 0, -0.4, 0.66]], [[0, 1.16, -0.2, 0.36]]], line: (l) => 0.46 + 0.16 * Math.cos(l * 0.035) - 0.75 * (Math.abs(l) / 88) ** 3 }),
  long: (col: string, shine?: string): Hair => ({ col, shine, mass: [[[0, 0.3, -0.3, 0.82], ...ring(-1.1, 0.34, 0.66, 100, 260, 5)], ...[-1, 1].map((s) => [[s * 0.9, 0.2, 0.1, 0.2], [s * 1.0, -0.9, 0.1, 0.2]] as Ball[])], line: (l) => 0.44 + 0.1 * Math.sin(l * 0.05) - 0.5 * (Math.abs(l) / 88) ** 4 }),
  puff: (col: string, shine?: string): Hair => ({ col, shine, mass: [ring(0.3, 0.52, 0.78, 75, 285, 8).concat([[0, 0.95, -0.15, 0.66], [-0.55, 0.8, -0.1, 0.55], [0.55, 0.8, -0.1, 0.55]])], line: (l) => 0.4 + 0.05 * Math.sin(l * 0.2) - 0.6 * (Math.abs(l) / 88) ** 4 }),
  fringeless: (col: string): Hair => ({ col, mass: [[[-0.95, 0.1, -0.2, 0.26], [-0.9, -0.15, -0.2, 0.22]], [[0.95, 0.1, -0.2, 0.26], [0.9, -0.15, -0.2, 0.22]], [[0, 0, -0.75, 0.42]]], line: () => 2 }), // bald on top, tufts at the sides
};

// ---------------- everyone else ----------------
export const bowtie = (col: string) => (p: Pen, g: Geo) => { const c = g.at([0, 176, 74]); if (c.d < 0) return; const [x, y] = c.p; for (const s of [-1, 1]) p.poly([[x, y], [x + s * 30, y - 18], [x + s * 30, y + 18]], col, 6); p.dot(x, y, 9, col); };
export const buttons = (col: string) => (p: Pen, g: Geo) => { for (const y of [150, 110, 70]) { const c = g.at([0, y, 74]); if (c.d > 0) { p.dot(c.p[0], c.p[1], 8); p.dot(c.p[0], c.p[1], 5, col); } } };
export const allBody = (...l: NonNullable<Who["onBody"]>[]) => (p: Pen, g: Geo) => l.forEach((d) => d(p, g));
const SK = ["#ffdcbc", "#c98f63", "#f0c39c", "#8f5b3a", "#ffe2c8", "#b97a50"], TOPS = ["#5d7fc4", "#8c4a7c", "#3f8a6b", "#c98a3a", "#6a5ab0", "#3d93a8", "#a8524a"], HC = ["#2b2026", "#8a4b2a", "#c9c3cf", "#d08a3a", "#1f1a22", "#6a3a2a"];
/** a different stranger for every number */
export const stranger = (i: number, o: Partial<Who> = {}): Who => { const st = ["short", "bun", "puff", "long", "fringeless"] as const, c = HC[(i * 5 + 1) % 6]; return { n: "s" + i, seed: i + 20, skin: SK[(i * 7) % 6], top: TOPS[(i * 3) % 7], pants: "#3a3b52", shoes: "#2a2230", A: 108 + ((i * 13) % 5) * 5, hh: 0.9 + ((i * 7) % 4) * 0.05, tw: 0.66 + ((i * 11) % 4) * 0.07, torso: 0.95 + (i % 3) * 0.08, hair: HAIR[st[i % 5]](c), tache: i % 5 === 4 ? "#6a5a5a" : undefined, glasses: i % 4 === 2 ? 15 : undefined, onBody: i % 2 ? buttons("#fff1dc") : undefined, ...o }; };
