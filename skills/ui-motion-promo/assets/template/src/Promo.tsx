import { AbsoluteFill, Audio, Sequence, interpolate } from "remotion";
import { DropLight, DROP_LEN, DROP_CUES } from "./DropLight";
import { AskLight, ASK_LIGHT_LEN, ASK_CUES } from "./AskLight";
import { SFX, type Cue } from "./sound";
import { L, clamp, easeExpo, useFrame, TIME_SCALE } from "./light";

// One continuous shot: the screens sit side by side on one wide page and one camera pans across it, so the next
// screen swipes in from the right. No zoom, no fade: a one-take move reads as one product, not clips stitched together.
const W = 1920;
// Each move takes Astra's measured 0.7s.
const MOVE = 21;
// UI scenes are built large and shown at 90%, so the UI fills the frame's height like Astra's card.
const UI_SCALE = 0.9;
const SCENES = [
  { C: DropLight, len: DROP_LEN, cues: DROP_CUES, bg: L.page },
  { C: AskLight, len: ASK_LIGHT_LEN, cues: ASK_CUES, bg: "#F8F8F6" },
];
const STARTS = SCENES.reduce<number[]>((acc, s, i) => [...acc, i ? acc[i - 1] + SCENES[i - 1].len - MOVE : 0], []);
export const PROMO_LEN = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].len;

// Rendered audio lands about a frame late (encoder delay), so every sound starts one frame early.
const AUDIO_LEAD = 1;
const CUES: Cue[] = [
  ...SCENES.flatMap(({ cues }, i) => cues.map((c) => ({ ...c, at: STARTS[i] + c.at }))),
  ...STARTS.slice(1).map((s) => ({ at: s + Math.round(MOVE / 2), sfx: SFX.move })),
];

// Like Astra (still 74% of its UI shot), the camera only moves between screens and is still in between.
const cameraX = (g: number) => STARTS.slice(1).reduce((x, s) => x + W * interpolate(g, [s, s + MOVE], [0, 1], { ...clamp, easing: easeExpo }), 0);
const slotX = (i: number) => i * W;

// Screen i at its place on the page, seen through the camera; blurred sideways only while the camera moves fast.
const Slot = ({ i, children }: { i: number; children: React.ReactNode }) => {
  const g = useFrame() + STARTS[i];
  const c = cameraX(g);
  const blur = Math.min(60, Math.abs(c - cameraX(g - 1)) * 0.2);
  const id = `cam-${i}`;
  return (
    <AbsoluteFill style={{ background: SCENES[i].bg, transform: `translateX(${slotX(i) - c}px)`, filter: blur > 1 ? `url(#${id})` : undefined }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-30%" y="0" width="160%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter>
      </svg>
      <AbsoluteFill style={{ transform: `scale(${UI_SCALE})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Promo = () => (
  <AbsoluteFill style={{ background: L.page }}>
    {SCENES.map(({ C, len }, i) => (
      <Sequence key={i} from={STARTS[i] * TIME_SCALE} durationInFrames={len * TIME_SCALE}>
        <Slot i={i}><C /></Slot>
      </Sequence>
    ))}
    {CUES.map(({ at, sfx }, i) => (
      <Sequence key={`sfx-${i}`} from={Math.max(0, at - sfx.lead - AUDIO_LEAD) * TIME_SCALE}>
        <Audio src={sfx.src} volume={sfx.volume} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
