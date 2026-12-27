import { useId } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

export const { fontFamily } = loadFont("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });

// Limi light theme (web/src/app/globals.css :root).
export const L = { page: "#FCFCFC", card: "#FFFFFF", muted: "#F5F5F5", mutedFg: "#616161", border: "#E8E8E8", fg: "#0A0A0A", blue: "#4169E1" };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// Strong custom curves (Emil Kowalski, animations.dev): ease-out by default, punchier than the CSS built-ins.
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const easeInOut = Easing.bezier(0.77, 0, 0.175, 1);
// A hand-carried drag: builds up, peaks mid-way, glides down into the drop. Ease-out curves launch
// instantly then stall for most of the move, which reads as the drag getting stuck.
export const dragEase = Easing.bezier(0.4, 0, 0.2, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);
// Camera move between screens, measured from Astra: slow start, one very fast frame, then a long soft settle.
export const easeExpo = Easing.bezier(0.87, 0, 0.13, 1);

// Renders at 60 fps while every timing stays written in 30 fps frames: components read the frame at half speed.
export const TIME_SCALE = 2;
export const BASE_FPS = 30;
export const useFrame = () => useCurrentFrame() / TIME_SCALE;

// Screen-space macOS pointer (no shadow; shadows read as generated): same size at any zoom, springs on click, smears along its path when fast (vx, vy in px/frame).
export const Cursor = ({ x, y, pressed = 0, tilt = 0, vx = 0, vy = 0 }: { x: number; y: number; pressed?: number; tilt?: number; vx?: number; vy?: number }) => {
  const id = useId().replace(/:/g, "");
  const bx = Math.min(10, Math.abs(vx) * 0.18), by = Math.min(10, Math.abs(vy) * 0.18);
  return (
    <svg width="38" height="52" viewBox="-8 -8 38 46" style={{ position: "absolute", left: x - 4 - 14, top: y - 4 - 14, overflow: "visible", transform: `rotate(${tilt}deg) scale(${1 - pressed * 0.18})`, transformOrigin: "18px 18px" }}>
      <defs>
        <filter id={id} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation={`${bx} ${by}`} />
        </filter>
      </defs>
      <path d="M2.5 2.2v22.3l5.6-5.4 3.6 8.3 3.6-1.6-3.6-8.1h7.9z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" filter={`url(#${id})`} />
    </svg>
  );
};

// Click spring: quick press down, softer release.
export const clickSpring = (f: number, at: number) =>
  interpolate(f, [at - 4, at, at + 10], [0, 1, 0], { ...clamp, easing: Easing.bezier(0.33, 1, 0.68, 1) });

// Motion blur centred on the true position: the moving thing is drawn at `samples` moments spread evenly
// around the current frame (half before, half after) and averaged. Sampling only past moments makes the
// blur trail behind the object, which reads as lag. Below `threshold` px per frame it draws once, sharp.
// Layer k at opacity 1/(k+1) over the ones beneath gives every sample an equal share.
export const MotionBlur = ({ frame, speed, render, samples = 16, shutter = 0.5, threshold = 6 }: {
  frame: number; speed: number; render: (t: number) => React.ReactNode; samples?: number; shutter?: number; threshold?: number;
}) => {
  if (speed < threshold) return <>{render(frame)}</>;
  return (
    <>
      {Array.from({ length: samples }, (_, k) => (
        <div key={k} style={{ position: "absolute", inset: 0, opacity: 1 / (k + 1) }}>
          {render(frame + shutter * (k / (samples - 1) - 0.5))}
        </div>
      ))}
    </>
  );
};
