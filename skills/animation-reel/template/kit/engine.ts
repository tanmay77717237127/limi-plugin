// One three.js world for a film: sky, key light, lamps, the film's sets (only the current one is shown) and the cards.
import * as THREE from "three";
import { Pen } from "./toon";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, LAMP, NL, untone } from "./shade";
import { NOINK } from "./ink";
import { cardShade, blobMaterial } from "./cardshade";
import { Stage, Place } from "./stage";
import { Cam, V3, FPS } from "./time";

export type Lamp = { p: V3; /** reach in metres */ r: number; /** linear colour x strength */ c: V3 };
export type Shot = { id: string; a: number; set: string; light: string; /** key light direction; default comes from the preset, turned with the camera */ sun?: V3; lamps?: Lamp[] | ((f: number) => Lamp[]); /** warm edge on people */ rim?: string; /** crossfade frames into this shot; none = hard cut */ xf?: number; shadowR?: number };
export type Film = { id: string; total: number; shots: Shot[]; cam: (id: string, f: number) => Cam; /** builds each set once; return movable parts by name */ sets: Record<string, (g: THREE.Group) => Record<string, THREE.Object3D> | void>; /** moves those parts */ move?: (id: string, f: number, o: Record<string, THREE.Object3D>, cam: THREE.PerspectiveCamera) => void;
  cast: (s: Stage, id: string, f: number, a: number) => void; caps: { t: string; a: number; b: number }[]; /** y of the caption, 260..1240 */ capY?: (f: number) => number; /** big on-screen hook */ title?: { lines: string[]; a: number; b: number; y: number; size?: number }; flash?: number[] };
export const shotAt = (F: Film, id: string) => { const i = F.shots.findIndex((s) => s.id === id); return { ...F.shots[i], b: F.shots[i + 1]?.a ?? F.total }; };
export const layersAt = (F: Film, f: number): { id: string; alpha: number }[] => {
  for (let i = 1; i < F.shots.length; i++) { const s = F.shots[i], x = s.xf; if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: F.shots[i - 1].id, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }]; }
  let k = F.shots[0]; for (const s of F.shots) if (f >= s.a) k = s; return [{ id: k.id, alpha: 1 }];
};

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
class Pool { private live = new Map<string, Entry>(); private free: Entry[] = []; private seen = new Set<string>();
  get(pl: Place) { const w = Math.round(pl.cw * pl.k), h = Math.round(pl.ch * pl.k), key = `${w}x${h}|${pl.key}`; this.seen.add(key); let e = this.live.get(key);
    if (!e) { const i = this.free.findIndex((x) => x.w === w && x.h === h); if (i >= 0) e = this.free.splice(i, 1)[0]; else { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; e = { cv, tex, w, h }; }
      const g = e.cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h); g.setTransform(pl.k, 0, 0, pl.k, 0, 0); pl.draw(new Pen(g)); e.tex.needsUpdate = true; this.live.set(key, e); }
    return e.tex; }
  sweep() { for (const [k, e] of this.live) if (!this.seen.has(k)) { this.live.delete(k); if (this.free.length < 24) this.free.push(e); else e.tex.dispose(); } this.seen.clear(); } }
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })(), UNIT = new THREE.PlaneGeometry(1, 1);
class Card { mesh: THREE.Mesh; lit: THREE.MeshLambertMaterial; dm: THREE.MeshDepthMaterial; hard: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial;
  constructor(p: THREE.Object3D) { const d = { side: THREE.DoubleSide, fog: false, map: blank } as const; this.lit = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide })); this.dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.hard = new THREE.MeshBasicMaterial({ ...d, alphaTest: 0.5, color: new THREE.Color(0.94, 0.94, 0.94) }); this.soft = new THREE.MeshBasicMaterial({ ...d, transparent: true, depthWrite: false }); this.add = new THREE.MeshBasicMaterial({ ...d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(UNIT, this.lit); this.mesh.customDepthMaterial = this.dm; this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.matrixAutoUpdate = false; p.add(this.mesh); } }

export class World {
  root = new THREE.Group(); private sets: Record<string, THREE.Group> = {}; private parts: Record<string, Record<string, THREE.Object3D>> = {}; private pool = new Pool(); private cards: Card[] = []; private sun = new THREE.DirectionalLight("#fff", 2.6); private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420); private dirs = new Map<string, THREE.Vector3>();
  constructor(private F: Film) {
    const R = this.root; for (const k of Object.keys(F.sets)) { this.sets[k] = new THREE.Group(); R.add(this.sets[k]); }
    const col = () => ({ value: new THREE.Color() }); this.skyM = new THREE.ShaderMaterial({ uniforms: { c0: col(), c1: col(), c2: col(), c3: col(), c4: col(), e: { value: new THREE.Vector4() } }, vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform vec3 c0,c1,c2,c3,c4; uniform vec4 e; varying vec3 vP; void main(){ float el = asin(clamp(normalize(vP).y,-1.,1.)); vec3 c = mix(c0,c1,smoothstep(0.,e.x,el)); c = mix(c,c2,smoothstep(e.x,e.y,el)); c = mix(c,c3,smoothstep(e.y,e.z,el)); c = mix(c,c4,smoothstep(e.z,e.w,el)); gl_FragColor = vec4(c,1.); }", side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyM); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); R.add(new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.5), this.sun, this.sun.target);
  }
  update(id: string, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const F = this.F, s = shotAt(F, id), c = F.cam(id, f), L = LIGHTS[s.light], K = LOOK[s.light];
    if (!this.parts[s.set]) this.parts[s.set] = F.sets[s.set](this.sets[s.set]) ?? {}; // built on first use, so stills of one shot stay quick
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.06; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === s.set; F.move?.(id, f, this.parts[s.set], cam);
    let dir = this.dirs.get(id); if (!dir) { if (s.sun) dir = new THREE.Vector3(...s.sun).normalize(); else { const c0 = F.cam(id, s.a + 4), x = c0.look[0] - c0.pos[0], z = c0.look[2] - c0.pos[2], n = Math.hypot(x, z) || 1, az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el), a = x / n, b = z / n; dir = new THREE.Vector3((a * Math.cos(az) - b * Math.sin(az)) * Math.cos(el), Math.sin(el), (b * Math.cos(az) + a * Math.sin(az)) * Math.cos(el)).normalize(); } this.dirs.set(id, dir); }
    const look = new THREE.Vector3(...c.look), Rr = s.shadowR ?? THREE.MathUtils.clamp(cam.position.distanceTo(look) * 1.3 + 4, 6, 60), sc = this.sun.shadow.camera; this.sun.position.copy(look).addScaledVector(dir, 120); this.sun.target.position.copy(look); sc.left = sc.bottom = -Rr; sc.right = sc.top = Rr; sc.near = 20; sc.far = 300; sc.updateProjectionMatrix(); this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat; CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    const lamps = (typeof s.lamps === "function" ? s.lamps(f) : s.lamps) ?? [], v = new THREE.Vector3(); for (let i = 0; i < NL; i++) { const l = lamps[i], P = LAMP.uLampP.value[i]; if (!l) { P.set(0, 0, 0, 0); continue; } v.set(...l.p).applyMatrix4(cam.matrixWorldInverse); P.set(v.x, v.y, v.z, l.r); LAMP.uLampC.value[i].set(...l.c); }
    const su = this.skyM.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value)); const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]); this.sky.position.copy(cam.position); untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), st = new Stage({ pos: cam.position, right, sun: dir, id, f }, s.rim); F.cast(st, id, f, s.a);
    const pos = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), scl = new THREE.Vector3(), off = new THREE.Matrix4(), m = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), YY = new THREE.Vector3(0, 1, 0);
    st.out.forEach((pl, i) => { const k = (this.cards[i] ??= new Card(this.root)), tex = this.pool.get(pl), me = k.mesh; me.visible = true; const mat = pl.add ? k.add : pl.blob ? k.blob : pl.soft ? k.soft : pl.lit ? k.lit : k.hard; (mat as THREE.MeshBasicMaterial).map = tex; if (pl.add || pl.soft) mat.opacity = pl.opacity ?? 1; k.dm.map = tex; me.material = mat; me.castShadow = !!pl.lit && L.actorShadow; me.receiveShadow = !!pl.lit; me.renderOrder = pl.order ?? (pl.blob ? 0.5 : pl.add ? 4 : pl.soft ? 3 : pl.lit ? 1 : 2);
      if (pl.blob && tex.generateMipmaps) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; }
      if (pl.flat) q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, pl.roll ?? 0)); else if (pl.bill) q.copy(cam.quaternion).multiply(q2.setFromAxisAngle(Z, pl.roll ?? 0)); else q.setFromAxisAngle(YY, pl.yaw ?? Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z)).multiply(q2.setFromAxisAngle(Z, pl.roll ?? 0));
      off.makeTranslation(0.5 - pl.ax, pl.ay - 0.5, 0); scl.set(pl.w, pl.h, 1); m.compose(pos.set(pl.x, pl.y, pl.z), q, scl).multiply(off); me.matrix.copy(m); me.matrixWorldNeedsUpdate = true; });
    for (let i = st.out.length; i < this.cards.length; i++) this.cards[i].mesh.visible = false; this.pool.sweep(); void FPS; return c;
  }
}
