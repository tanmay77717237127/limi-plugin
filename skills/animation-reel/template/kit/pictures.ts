// Pictures from a file (a character cut out on a clear background, a poster for a wall), loaded before the first frame.
// In index.ts:  import fox from "../pictures/fox.png"; await loadPictures({ fox }); openFilm(FILM);
// In a shot:    s.card("fox", 600, 800, showPicture("fox", 600, 800), x, y, z, 1.1, { lit: true, ay: 1 })   // ay: 1 = standing on y
import type { Pen } from "./toon";

const loaded: Record<string, HTMLImageElement> = {};

export const loadPictures = (files: Record<string, string>) =>
  Promise.all(Object.entries(files).map(async ([name, url]) => { const i = new Image(); i.src = url; await i.decode(); loaded[name] = i; }));

/** draws the picture to fill a card of this size */
export const showPicture = (name: string, w: number, h: number) => (p: Pen) => {
  if (!loaded[name]) throw new Error(`No picture called "${name}". Load it in index.ts first.`);
  p.g.drawImage(loaded[name], 0, 0, w, h);
};
