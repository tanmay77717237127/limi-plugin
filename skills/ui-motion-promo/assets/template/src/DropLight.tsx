import { AbsoluteFill, Img, interpolate, spring } from "remotion";
import { ImageUp } from "lucide-react";
import { TASTE } from "./shots";
import { L, fontFamily, clamp, easeOut, easeInOut, dragEase, Cursor, MotionBlur, useFrame, BASE_FPS } from "./light";
import { SFX, type Cue } from "./sound";

export const DROP_LEN = 156;

// Built at full size so type stays crisp; the camera only nudges.
const CARD = { x: 410, y: 150, w: 1100, pad: 32 };
const AREA = { x: CARD.x + CARD.pad, y: CARD.y + 172, w: CARD.w - CARD.pad * 2, h: 560 };
const COLS = 5, GAP = 12, GPAD = 0;
const CELL = (AREA.w - GPAD * 2 - GAP * (COLS - 1)) / COLS;
const GRID_H = CELL * 2 + GAP;
const GRID_Y = 0;
const cellPos = (i: number) => ({ x: GPAD + (i % COLS) * (CELL + GAP), y: GRID_Y + Math.floor(i / COLS) * (CELL + GAP) });

// Astra rhythm: fast arrival, a lifted hover beat, then the drop.
const GRAB = 8, FLY_FROM = 12, ARRIVE = 34, LAND = 46, TO_GRID = 76, REST_FROM = 82;
const BIG = { w: 300, h: 400 };

// One continuous move from off-screen to the landing spot, no separate hover stop.
const flightAt = (f: number) => {
  const t = interpolate(f, [FLY_FROM, LAND], [0, 1], { ...clamp, easing: dragEase });
  return {
    x: interpolate(t, [0, 1], [-AREA.x - BIG.w - 80, AREA.w / 2 - BIG.w / 2]),
    y: interpolate(t, [0, 1], [AREA.h * 0.75, AREA.h / 2 - BIG.h / 2]) - Math.sin(t * Math.PI) * 90,
  };
};

const T = { title: 26, body: 19, small: 18, tag: 15 };

// Everything about the dragged photo at frame f, so the cursor can ride on it exactly.
const photoAt = (f: number, fps: number) => {
  const pos = flightAt(f);
  const vx = pos.x - flightAt(f - 1).x;
  const settle = spring({ frame: f - LAND, fps, config: { damping: 11, stiffness: 160 } });
  const lifted = f < LAND ? 1 : 1 - settle;
  const morph = interpolate(f, [TO_GRID - 12, TO_GRID + 6], [0, 1], { ...clamp, easing: easeInOut });
  const c0 = cellPos(0);
  const ph = {
    x: interpolate(morph, [0, 1], [pos.x, c0.x]),
    y: interpolate(morph, [0, 1], [pos.y, c0.y]),
    w: interpolate(morph, [0, 1], [BIG.w, CELL]),
    h: interpolate(morph, [0, 1], [BIG.h, CELL]),
  };
  // A few degrees of lean that grows with speed (Astra leans about 3-8 degrees).
  const tilt = -(3 + Math.min(5, Math.abs(vx) * 0.04)) * lifted * (1 - morph);
  const scale = 1 + 0.05 * lifted * (1 - morph);
  return { ph, tilt, scale, morph, lifted };
};

// The point the cursor holds (upper right of the photo), after the photo's own rotate and scale.
const gripAt = ({ ph, tilt, scale }: ReturnType<typeof photoAt>) => {
  const dx = ph.w / 2 - 70, dy = -ph.h / 2 + 70;
  const r = (tilt * Math.PI) / 180;
  return {
    x: AREA.x + ph.x + ph.w / 2 + scale * (dx * Math.cos(r) - dy * Math.sin(r)),
    y: AREA.y + ph.y + ph.h / 2 + scale * (dx * Math.sin(r) + dy * Math.cos(r)),
  };
};

const RELEASE = LAND + 4;
// Sounds only for what is on screen: a whoosh at the carry's fastest point, the landing.
export const DROP_CUES: Cue[] = [{ at: Math.round((FLY_FROM + LAND) / 2), sfx: SFX.whoosh }, { at: LAND, sfx: SFX.drop }];
const cameraAt = (f: number) => ({
  // One fixed zoom: zooming in reads as generated; the camera pans instead.
  zoom: 1.12,
  fx: interpolate(f, [0, DROP_LEN], [952, 972]),
  fy: interpolate(f, [0, FLY_FROM, LAND + 8, TO_GRID, TO_GRID + 20, DROP_LEN], [540, 540, 600, 600, 470, 466], { ...clamp, easing: easeInOut }),
});

// Cursor rides the photo's grip point, then glides off in a straight eased line (Astra).
const cursorAt = (f: number, fps: number) => {
  const { zoom, fx, fy } = cameraAt(f);
  const grip = gripAt(photoAt(Math.min(f, RELEASE), fps));
  const away = interpolate(f, [RELEASE, RELEASE + 28], [0, 1], { ...clamp, easing: easeInOut });
  return { x: 960 + (grip.x + away * 260 - fx) * zoom, y: 540 + (grip.y + away * 190 - fy) * zoom };
};

export const DropLight = () => {
  const f = useFrame();
  const fps = BASE_FPS;

  const { zoom, fx, fy } = cameraAt(f);
  const toScreen = (x: number, y: number) => ({ x: 960 + (x - fx) * zoom, y: 540 + (y - fy) * zoom });

  const P = photoAt(f, fps);
  const { ph, tilt, scale, morph, lifted } = P;
  // Once photos land, the drop area shrinks to the grid and its grey fades, so the grid sits flush in the card.
  const fit = interpolate(f, [TO_GRID - 12, TO_GRID + 16], [0, 1], { ...clamp, easing: easeInOut });
  const areaH = interpolate(fit, [0, 1], [AREA.h, GRID_H]);
  const count = f < LAND ? 0 : f < REST_FROM ? 1 : Math.min(TASTE.length, 2 + Math.floor((f - REST_FROM) / 2));
  const lane = interpolate(f, [REST_FROM + 26, REST_FROM + 40], [0, 1], { ...clamp, easing: easeOut });

  const cur = cursorAt(f, fps);
  const prev = cursorAt(f - 1, fps);
  const pa = photoAt(f, fps).ph, pb = photoAt(f - 1, fps).ph;
  const photoSpeed = Math.hypot(pa.x - pb.x, pa.y - pb.y);
  const curOpacity = interpolate(f, [RELEASE + 18, RELEASE + 28], [1, 0], clamp);
  const pressed = interpolate(f, [GRAB, FLY_FROM, RELEASE - 2, RELEASE + 4], [0, 1, 1, 0], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill style={{ fontFamily, WebkitFontSmoothing: "antialiased" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${960 - fx * zoom}px, ${540 - fy * zoom}px) scale(${zoom})` }}>
        <div style={{ position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, background: L.card, border: `1px solid ${L.border}`, borderRadius: 20, padding: CARD.pad }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ color: "#2F3337", fontSize: T.title, fontWeight: 600, letterSpacing: "-0.015em", lineHeight: 1.15 }}>Your taste</div>
              <div style={{ color: "#8B9096", fontSize: T.body, marginTop: 12, letterSpacing: "-0.005em" }}>Add photos you love. Every shoot follows them.</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", height: 40, padding: "0 16px", background: L.muted, borderRadius: 10, fontSize: T.small, fontWeight: 500, color: L.fg, opacity: lane, transform: `translateY(${(1 - lane) * 6}px)` }}>
              hotel fall
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 24, marginTop: 32, fontSize: T.small, color: L.mutedFg }}>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{count} {count === 1 ? "look" : "looks"}</span>
            <span>All shoot types</span>
          </div>
          <div style={{ position: "relative", marginTop: 20, height: areaH, borderRadius: 16, background: `rgba(245,245,245,${1 - fit})` }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 10, opacity: interpolate(f, [LAND - 14, LAND - 4], [1, 0], clamp) }}>
              <ImageUp size={32} strokeWidth={1.5} color={L.mutedFg} />
              <div style={{ fontSize: T.body, color: L.fg, fontWeight: 500, marginTop: 4 }}>Drop photos here</div>
              <div style={{ fontSize: T.small, color: L.mutedFg }}>Or click to pick them</div>
            </div>

            {TASTE.slice(1, count).map((src, k) => {
              const p = cellPos(k + 1);
              const s = interpolate(f, [REST_FROM + k * 2, REST_FROM + k * 2 + 12], [0, 1], { ...clamp, easing: easeOut });
              return (
                <div key={src} style={{ position: "absolute", left: p.x, top: p.y, width: CELL, height: CELL, borderRadius: 12, overflow: "hidden", opacity: s, transform: `translateY(${(1 - s) * 16}px) scale(${0.96 + s * 0.04})` }}>
                  <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.04)" }} />
                  <Tag show={interpolate(f, [REST_FROM + k * 2 + 8, REST_FROM + k * 2 + 18], [0, 1], { ...clamp, easing: easeOut })} />
                </div>
              );
            })}

            {f >= FLY_FROM - 2 && (
              <MotionBlur frame={f} speed={photoSpeed} render={(t) => <DraggedPhoto frame={t} />} />
            )}
          </div>
        </div>
      </div>
      <div style={{ opacity: curOpacity }}>
        <MotionBlur frame={f} speed={Math.hypot(cur.x - prev.x, cur.y - prev.y)} render={(t) => {
          const c = cursorAt(t, fps);
          return <Cursor x={c.x} y={c.y} pressed={pressed} />;
        }} />
      </div>
    </AbsoluteFill>
  );
};

const Tag = ({ show }: { show: number }) => (
  <div style={{ position: "absolute", left: 10, bottom: 10, fontSize: T.tag, fontWeight: 500, color: L.fg, background: "rgba(255,255,255,.95)", borderRadius: 8, padding: "4px 10px", opacity: show, transform: `translateY(${(1 - show) * 4}px)` }}>
    hotel fall
  </div>
);

// The dragged photo. Blur comes from MotionBlur around it, centred, only while it moves fast.
const DraggedPhoto = ({ frame: f }: { frame: number }) => {
  const fps = BASE_FPS;
  const { ph, tilt, scale, morph } = photoAt(f, fps);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: ph.x, top: ph.y, width: ph.w, height: ph.h, borderRadius: interpolate(morph, [0, 1], [18, 12]), overflow: "hidden", transform: `rotate(${tilt}deg) scale(${scale})` }}>
        <Img src={TASTE[0]} style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.04)" }} />
        <Tag show={interpolate(f, [TO_GRID + 2, TO_GRID + 12], [0, 1], { ...clamp, easing: easeOut })} />
      </div>
    </AbsoluteFill>
  );
};
