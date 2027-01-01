// The places and props. Each set is built once; each shot says which one it is in.
import * as THREE from "three";
import { Batch, V, boxGeo } from "../kit/build";
import { at, archWindow, both, checker, curtain, flat, floor, frame, glowMat, picture, plant, plaster, pendant, roundTable, stripes, tex, tiles, velvet, wainscot, wall, wood } from "../kit/setkit";

const box = (b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 0, true), m, at(x, y, z));
const tube = (r0: number, r1: number, h: number) => new THREE.CylinderGeometry(r0, r1, h, 32);

/** the coffee pot itself: about 0.5 m tall, its foot at y */
export const pot = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const side = new THREE.SplineCurve([[0.15, 0], [0.225, 0.05], [0.25, 0.14], [0.225, 0.23], [0.155, 0.33], [0.16, 0.4]].map(([r, h]) => new THREE.Vector2(r, h)));
  const shape = [new THREE.Vector2(0, 0), ...side.getPoints(28), new THREE.Vector2(0, 0.4)];
  b.add(new THREE.LatheGeometry(shape, 48), both("#a9cfe0"), at(x, y, z, 0, s));
  b.add(tube(0.17, 0.17, 0.07), flat("#2f2a38"), at(x, y + 0.43 * s, z, 0, s));
  b.add(new THREE.SphereGeometry(0.045, 20, 14), flat("#e2533d"), at(x, y + 0.5 * s, z, 0, s));
  b.add(new THREE.TorusGeometry(0.13, 0.032, 12, 32, Math.PI), flat("#2f2a38"), at(x + 0.2 * s, y + 0.22 * s, z, 0, s, 0, -Math.PI / 2));
};

/** an old video camera on a stand, its lens towards +x */
const camera = (b: Batch, x: number, z: number, h: number) => {
  b.add(tube(0.025, 0.025, h), flat("#6b7486"), at(x, h / 2, z));
  b.add(tube(0.2, 0.24, 0.06), flat("#3a4152"), at(x, 0.03, z));
  box(b, x, h, z, 0.42, 0.24, 0.22, flat("#d8cdb8"));
  b.add(tube(0.09, 0.075, 0.18), flat("#2f2a38"), at(x + 0.29, h + 0.12, z, 0, 1, 0, Math.PI / 2));
  b.add(new THREE.SphereGeometry(0.022, 12, 8), glowMat("#ff3b2f", 3), at(x + 0.14, h + 0.2, z + 0.12));
};

const lab = (g: THREE.Group) => {
  const b = new Batch(), W = tex("wd#9a6238", () => wood("#9a6238"));
  floor(b, 7, (x, y) => tex("labfloor", () => checker("#c9a27a", "#efe0c4"), x, y), 3);
  wall(b, 0, -2, 14, 5, 0, (x, y) => tex("labwall", () => plaster("#58a39a"), x, y), 3);
  wainscot(b, 0, -1.98, 14, 0.9, 0, "#3f7f7a", "#2f6562");
  box(b, 0.75, 0, -1.3, 2.1, 0.76, 0.8, W); box(b, 0.75, 0.76, -1.3, 2.25, 0.07, 0.95, flat("#f2e7d2"));
  pot(b, 0.75, 0.83, -1.2, 1.15);
  camera(b, -0.75, -1.15, 1.02);
  frame(b, -1.75, 2.15, -1.95, 0.8, 1, 0, picture("graph", "#fbf3df", (c) => { c.strokeStyle = "#e2533d"; c.lineWidth = 26; c.beginPath(); c.moveTo(70, 150); c.lineTo(200, 260); c.lineTo(310, 240); c.lineTo(450, 540); c.stroke(); }), "graph", "#8a5232");
  archWindow(b, 2.35, 1.15, -1.96, 1.1, 1.9, 0, 2, "#8a5232", true);
  plant(b, -2.1, -1.3, 1.3);
  b.build(g);
};

const office = (g: THREE.Group) => {
  const b = new Batch();
  floor(b, 7, (x, y) => tex("offloor", () => tiles(["#b9683f", "#c97a4c", "#a95c3a"]), x, y), 3);
  wall(b, 0, -2.2, 14, 5, 0, (x, y) => tex("offwall", () => stripes("#e9b65a", "#f0c572"), x, y), 2.4);
  box(b, 0, 0, 0.55, 2, 0.6, 0.75, tex("wd#7a4630", () => wood("#7a4630")));
  // the screen faces us, with the pot on it
  box(b, 0, 0.6, 0.55, 0.95, 0.78, 0.55, flat("#ddd2bd")); box(b, 0, 0.7, 0.83, 0.78, 0.58, 0.02, flat("#2a3140"));
  box(b, 0, 0.73, 0.845, 0.7, 0.52, 0.01, glowMat("#9fb7ac", 0.9)); pot(b, 0, 0.77, 0.87, 0.9);
  pendant(b, -1.15, 2.5, -0.9, 1.1, "#3f7f7a"); pendant(b, 1.15, 2.5, -0.9, 1.1, "#3f7f7a");
  b.build(g);
};

const sale = (g: THREE.Group) => {
  const b = new Batch();
  floor(b, 7, (x, y) => tex("salefloor", () => wood("#8a4f34"), x, y), 2.5);
  wall(b, 0, -2.4, 14, 6, 0, (x, y) => tex("salewall", () => velvet("#7c2440"), x, y), 3);
  curtain(b, -2.1, 0, -1.9, 1.7, 4.6, 0, "#a83250"); curtain(b, 2.1, 0, -1.9, 1.7, 4.6, 0, "#a83250");
  roundTable(b, 0.3, -0.7, 0.5, 0.8, "#fff4e0", 0.5, "#e2a93b");
  b.add(tube(0.3, 0.32, 0.1), flat("#e2a93b"), at(0.3, 0.85, -0.7)); pot(b, 0.3, 0.9, -0.7, 1.15);
  b.build(g);
};

export const SETS = { lab, office, sale };
