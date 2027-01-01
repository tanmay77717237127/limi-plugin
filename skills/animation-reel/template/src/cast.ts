// The people in this film. Change them here once and they stay the same in every shot.
import { Who } from "../kit/rig";
import { HAIR, allBody, bowtie, buttons } from "../kit/people";

/** our lead: a tired scientist who only wants a coffee */
export const LEAD: Who = {
  n: "lead", seed: 4, skin: "#f0c39c", A: 118, hh: 0.96, torso: 1.02, tw: 0.66,
  top: "#f4efe4", pants: "#3d5a80", shoes: "#2a2230", cuff: "#d9d2c4", glasses: 17, browW: 7,
  hair: HAIR.puff("#c8572f", "#ef8a55"), onBody: allBody(buttons("#3d5a80")),
};

/** runs the auction */
export const SELLER: Who = {
  n: "seller", seed: 9, skin: "#8f5b3a", A: 116, hh: 1, torso: 1.08, tw: 0.76,
  top: "#7a2f4b", pants: "#2c2436", shoes: "#1f1a22", tache: "#2b2026",
  hair: HAIR.slick("#2b2026", "#5a4a66"), onBody: bowtie("#f2b632"),
};
