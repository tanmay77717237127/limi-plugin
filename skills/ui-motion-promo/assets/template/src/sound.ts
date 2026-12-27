// Starter effects, normalised and hosted on the Limi CDN (see references/sfx.md for the whole library).
// `lead` is frames (at 30 fps) from the file's start to its peak, so the peak lands on the event's frame.
export type Sfx = { src: string; lead: number; volume: number };
export type Cue = { at: number; sfx: Sfx };
const READY = "https://onai.b-cdn.net/sfx/vector/ready";
const fx = (name: string, lead: number, volume: number): Sfx => ({ src: `${READY}/${name}.wav`, lead, volume });

export const SFX = {
  keys: [1, 2, 3, 4, 5, 6].map((i) => fx(`key${i}`, 0, 0.7)),
  whoosh: fx("whoosh", 6, 0.45),
  drop: fx("drop", 3, 0.8),
  move: fx("move", 4, 0.5),
  reveal: fx("reveal", 1, 0.6),
  click: fx("click", 1, 0.6),
};
