// Draws one finished frame: world, ink, lens blur, glow, colour, crossfades, flash, title, captions.
// film.mjs opens this in a browser and asks for frames one at a time, so a slow computer never drops one.
import * as THREE from "three";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, Film, layersAt, shotAt } from "./engine";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import interBold from "@fontsource/inter/files/inter-latin-800-normal.woff2";
import interBoldExt from "@fontsource/inter/files/inter-latin-ext-800-normal.woff2";

const W = 1080, H = 1920, EDGE = "#1b1220", FLASH = [0.5, 1, 1, 0.75, 0.45, 0.2];

/** glow sized from the picture height, so a small draft glows like the full film */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const m = (b as unknown as { mipmapBlurPass: { setSize: (w: number, h: number) => void } }).mipmapBlurPass, set = m.setSize.bind(m);
  m.setSize = (w, h) => set(Math.round((H * w) / Math.max(h, 1)), H);
  return b;
};

export function openFilm(F: Film) {
  let scale = 0, page: HTMLCanvasElement, g: CanvasRenderingContext2D, composer: EffectComposer, renderer: THREE.WebGLRenderer;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 1500), world = new World(F);
  const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 }), grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
  const fwd = new THREE.Vector3(), focus = new THREE.Vector3();
  scene.add(world.root);

  const setup = (s: number) => {
    if (s === scale) return;
    if (scale) throw new Error("One size per page.");
    scale = s;
    page = document.createElement("canvas"); page.width = 2 * Math.round((W * s) / 2); page.height = 2 * Math.round((H * s) / 2); // video needs even sides
    g = page.getContext("2d")!;
    renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(1); renderer.setSize(page.width, page.height, false);
    renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NoToneMapping;
    composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new InkPass(scene, camera));
    composer.addPass(new EffectPass(camera, lens.pre));
    composer.addPass(new EffectPass(camera, lens.main));
    composer.addPass(new EffectPass(camera, makeBloom(), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
  };

  const text = (t: string, x: number, y: number, size: number, edge: number, spacing: number, line: number, weight = 800) => {
    g.font = `${weight} ${size}px FilmInter, sans-serif`; g.letterSpacing = `${spacing}px`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    t.split("\n").forEach((l, i) => { const at = y + size * 0.96 + i * size * line; g.lineWidth = edge; g.strokeStyle = EDGE; g.strokeText(l, x, at); g.fillStyle = "#fff"; g.fillText(l, x, at); });
  };

  const draw = (f: number, s: number, clean = false) => {
    setup(s);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = EDGE; g.fillRect(0, 0, page.width, page.height);
    for (const l of layersAt(F, f)) {
      const c = world.update(l.id, f, camera, scene); noInkFallback(world.root);
      camera.getWorldDirection(fwd); lens.focus = Math.max(0.2, focus.set(...(c.focus ?? c.look)).sub(camera.position).dot(fwd)); lens.cInf = c.c;
      gradeFor(grade, shotAt(F, l.id).light);
      composer.render(1 / 30);
      g.globalAlpha = l.alpha; g.drawImage(renderer.domElement, 0, 0);
    }
    const flash = (F.flash ?? []).reduce((m, t) => FLASH[f - t] ?? m, 0);
    if (flash) { g.globalAlpha = flash; g.fillStyle = "#fff"; g.fillRect(0, 0, page.width, page.height); }
    g.globalAlpha = 1; g.setTransform(page.width / W, 0, 0, page.height / H, 0, 0);
    if (clean) return page;
    const cap = F.caps.find((x) => f >= x.a - 1 && f < x.b - 1), T = F.title;
    if (cap) text(cap.t, W / 2 - 40, F.capY?.(f) ?? 1206, 56, 13, -1, 1.1);
    if (T && f >= T.a && f < T.b) text(T.lines.join("\n"), W / 2, T.y, T.size ?? 92, 20, -3, 1.04);
    return page;
  };

  const shots = F.shots.map((s, i) => ({ id: s.id, a: s.a, b: F.shots[i + 1]?.a ?? F.total }));
  const planned = [...F.shots.flatMap((s) => (s.xf ? [[s.a - s.xf / 2, s.a + s.xf / 2]] : [])), ...(F.flash ?? []).map((t) => [t, t + FLASH.length])];
  Object.assign(window, {
    film: {
      ready: Promise.all([interBold, interBoldExt].map((u) => new FontFace("FilmInter", `url(${u})`, { weight: "800" }).load().then((x) => document.fonts.add(x)))).then(() => ({ total: F.total, shots, planned })),
      /** one frame as base64 JPEG */
      frame: (f: number, s: number, clean: boolean, quality: number) => draw(f, s, clean).toDataURL("image/jpeg", quality).split(",")[1],
      gpu: () => { const gl = renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "unknown"; },
    },
  });
}
