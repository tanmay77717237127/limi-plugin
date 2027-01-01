// Light presets. az is measured from the camera (0 = behind the scene, 90 = screen right, 180 = behind the camera).
// Add your own: LIGHTS.night = { ...LIGHTS.evening, ... }; LOOK.night = { ...LOOK.evening, ... }.
export type LightName = string;
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  blob: C3; actorShadow: boolean;
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },

  dawn: {
    az: 62, el: 24,
    lit: [1.56, 1.3, 1.04], shade: [0.36, 0.31, 0.44], lift: [0.06, 0.05, 0.12], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.92, 0.85], charShade: 0.88, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.86, 0.96],
    blob: [0.62, 0.55, 0.62], actorShadow: true,
    top: "#4f86d6", hor: "#ffd2a6", skyCurve: [0, 0.5, 0.6], fog: "#ffd3b0", fogNear: 35, fogFar: 330, sunDisc: "#000000",
    sunCol: "#ffe0b8", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.0004, normalBias: 0.02,
  },

  hall: {
    az: 0, el: 0,
    lit: [1.62, 1.42, 1.08], shade: [0.55, 0.5, 0.62], lift: [0.03, 0.03, 0.07], lambert: 0.2, sideK: 0.84, term: 0.15,
    charTint: [1.0, 0.95, 0.9], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.9, 0.86, 0.96],
    blob: [0.6, 0.55, 0.6], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0, 0.5, 0.6], fog: "#c8b8d8", fogNear: 200, fogFar: 900, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.0004, normalBias: 0.02,
  },
};

LIGHTS.evening = { ...LIGHTS.hall, az: 142, el: 46, lit: [1.06, 0.88, 0.7], shade: [0.34, 0.27, 0.4], lift: [0.03, 0.02, 0.06], sideK: 0.8, term: 0.22, charTint: [1.0, 0.9, 0.84], charShade: 0.84, fog: "#3a2440", fogNear: 14, fogFar: 60 };

LIGHTS.morning = { ...LIGHTS.hall, az: 140, el: 50, lit: [1.38, 1.3, 1.16], shade: [0.55, 0.56, 0.72], lift: [0.03, 0.04, 0.07], term: 0.2, charTint: [1.0, 0.98, 0.95], charShade: 0.9 };

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {

    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {

    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  dawn: {
    sky: { c: ["#ffd2a6", "#ffc0a0", "#f3b0bd", "#9db4e4", "#5b8fdd"], e: [0, 4, 11, 24, 46] },
    water: { near: "#3fc4c0", mid: "#2f97c2", far: "#8fb2cf", crest: "#e6fff6", trough: "#1f78a4", glint: "#fff0cf", shade: [0.6, 0.6, 0.78] },
    cloud: { lit: "#fff0e2", mid: "#ffd0c0", shade: "#d3aecb" },
    bounce: [0.03, 0.02, 0.01], sat: 1.1,
  },
  hall: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0], sat: 1.12,
  },
};
LOOK.evening = { ...LOOK.hall, sat: 1.0, sky: { c: ["#e88a6a", "#b0608a", "#6a4a98", "#43398a", "#2a2868"], e: [0, 4, 12, 24, 50] } };
LOOK.morning = { ...LOOK.hall, sat: 1.02 };
