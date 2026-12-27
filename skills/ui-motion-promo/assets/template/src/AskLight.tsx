import { AbsoluteFill, Img, interpolate, interpolateColors } from "remotion";
import { SFX, type Cue } from "./sound";
import { loadFont as loadSerif } from "@remotion/google-fonts/SourceSerif4";
import { ArrowUp, ChevronDown, ChevronRight, CodeXml, Copy, Mic, Plus, RotateCcw, ThumbsDown, ThumbsUp, Volume2 } from "lucide-react";
import { fontFamily, clamp, easeOut, easeInOut, dragEase, Cursor, clickSpring, MotionBlur, useFrame } from "./light";
import { SHOTS, SHOT_POS, PRODUCT, LOGO, APP, RESULT_TOOL, RESULT_TITLE, PROMPT, STEP_LABELS, REPLY } from "./shots";

const { fontFamily: serif } = loadSerif("normal", { weights: ["400"], subsets: ["latin"] });



// Claude chat, light. Sizes measured from Claude's own tool-use screenshots.
const C = { page: "#F8F8F6", box: "#FFFFFF", line: "#E8E7E2", border: "#DEDDD7", fg: "#121212", dim: "#7C7B75", bubble: "#EEEDE8", panel: "#F1F0EB", send: "#CD6F47" };
// Measured from Claude's own light reply view.
const S = { ui: 27, serif: 30, line: 44, para: 22, row: 66, radius: 22 };
const COL = { x: 330, w: 1260 };

// Drop the product photo in, type, send; everything after is timed from the send.
const DRAG_FROM = 6, DROP = 34, TYPE_FROM = 46, TYPE_TO = 112, SEND_AT = 124;
const TOOLS_AT = SEND_AT + 22, PANEL_AT = SEND_AT + 144, REPLY_AT = SEND_AT + 174, ACTIONS_AT = SEND_AT + 222;
export const ASK_LIGHT_LEN = SEND_AT + 256;
// Step timing: the first two land close together, the slower tool calls get more time.
const STEP_AT = [0, 12, 30, 52, 86];
const STEPS = STEP_LABELS.map((s, i) => ({ ...s, at: TOOLS_AT + STEP_AT[i] }));
const TOOLS_DONE = TOOLS_AT + 116;

// Thread layout (content space; the camera scrolls it).
const IMG = 300;
const Y = { image: 110, bubble: 110 + IMG + 14, used: 110 + IMG + 14 + 116, box: 110 + IMG + 14 + 170 };
const WIDGET = Y.box + S.row * STEPS.length + 64;
const PANEL = WIDGET + 116;
const TILE = 296;
// Panel (tile + 2x20 padding), 40 to the reply, 36 under its last line to the actions.
const REPLY_Y = PANEL + TILE + 40 + 40;
const REPLY_H = 3 * S.line + S.para;
const ACTIONS_Y = REPLY_Y + REPLY_H + 36;

const at = (f: number, a: number, d = 14) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: easeOut });

const Shimmer = ({ f, children }: { f: number; children: React.ReactNode }) => {
  const x = ((f * 3) % 200) - 50;
  return (
    <span style={{ backgroundImage: `linear-gradient(90deg, ${C.dim} ${x - 20}%, #CFCEC7 ${x}%, ${C.dim} ${x + 20}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
      {children}
    </span>
  );
};

const Chevron = ({ down = false }: { down?: boolean }) => {
  const Icon = down ? ChevronDown : ChevronRight;
  return <Icon size={20} strokeWidth={1.75} color={C.dim} style={{ flexShrink: 0 }} />;
};

// Human typing rhythm: uneven per-key timing, short pauses after spaces, longer after punctuation, fitted to the typing window.
const KEY_TIMES = (() => {
  const w = [...PROMPT].map((ch, i) => 1 + 0.45 * Math.sin(i * 12.9898) * Math.sin(i * 4.1414) + (ch === " " ? 0.9 : 0) + (/[.,]/.test(ch) ? 2.5 : 0));
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  return w.map((x) => (acc += x) / total);
})();
// Sounds only for what is on screen: a key per two letters typed, the click on send, the photos arriving.
export const ASK_CUES: Cue[] = [
  ...KEY_TIMES.filter((_, i) => i % 2 === 0).map((k, n) => ({ at: Math.round(TYPE_FROM + k * (TYPE_TO - TYPE_FROM)), sfx: SFX.keys[n % SFX.keys.length] })),
  { at: SEND_AT - 2, sfx: SFX.click },
  { at: PANEL_AT, sfx: SFX.reveal },
];
const typedAt = (f: number) => {
  const t = (f - TYPE_FROM) / (TYPE_TO - TYPE_FROM);
  if (t <= 0) return 0;
  return KEY_TIMES.filter((k) => k <= t).length;
};

const THUMB = 120;
const BASE_H = 190;
// Composer box: opens an attachment row just before the photo lands (a drop target making room), docks empty after send.
const composerAt = (f: number) => {
  const open = interpolate(f, [DROP - 14, DROP - 2], [0, 1], { ...clamp, easing: easeInOut });
  const collapse = interpolate(f, [SEND_AT, SEND_AT + 14], [0, 1], { ...clamp, easing: easeInOut });
  const attachH = (THUMB + 20) * open * (1 - collapse);
  const h = BASE_H + attachH;
  const dock = interpolate(f, [SEND_AT, SEND_AT + 22], [0, 1], { ...clamp, easing: easeInOut });
  return { top: interpolate(dock, [0, 1], [440 - attachH / 2, 836]), h, attachH };
};

// The product photo flies in from the lower right and shrinks into the composer's attachment slot.
const productAt = (f: number) => {
  const t = interpolate(f, [DRAG_FROM, DROP], [0, 1], { ...clamp, easing: dragEase });
  const size = interpolate(f, [DROP - 10, DROP], [260, THUMB], { ...clamp, easing: easeInOut });
  const slot = { x: COL.x + 30, y: 440 - (THUMB + 20) / 2 + 28 };
  return {
    x: interpolate(t, [0, 1], [1700, slot.x]),
    y: interpolate(t, [0, 1], [900, slot.y]) - Math.sin(t * Math.PI) * 70,
    size,
    tilt: 6 * (1 - t),
  };
};

// Cursor: grips the photo, rests where it let go, then glides to the send button.
const cursorAt = (f: number) => {
  const grip = (fr: number) => {
    const p = productAt(fr);
    return { x: p.x + p.size - 46, y: p.y + 44 };
  };
  const rest = grip(DROP);
  const { top, h } = composerAt(SEND_AT - 1);
  const send = { x: COL.x + COL.w - 46, y: top + h - 46 };
  const t = interpolate(f, [TYPE_TO - 16, SEND_AT - 3], [0, 1], { ...clamp, easing: easeInOut });
  if (f <= DROP) return grip(f);
  return { x: interpolate(t, [0, 1], [rest.x, send.x]), y: interpolate(t, [0, 1], [rest.y, send.y]) - Math.sin(t * Math.PI) * 40 };
};

const FlyingProduct = ({ f }: { f: number }) => {
  const p = productAt(f);
  return (
    <>
      <div style={{ position: "absolute", left: p.x, top: p.y, width: p.size, height: p.size, borderRadius: 18, overflow: "hidden", background: "#fff", transform: `rotate(${p.tilt}deg)` }}>
        <Img src={PRODUCT} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    </>
  );
};

const stroke = (c: string, w = 1.7) => ({ fill: "none", stroke: c, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

export const AskLight = () => {
  const f = useFrame();
  const chars = typedAt(f);
  const sent = f >= SEND_AT;
  const typed = f < SEND_AT + 6 ? PROMPT.slice(0, chars) : "";
  const textOut = 1 - interpolate(f, [SEND_AT, SEND_AT + 6], [0, 1], clamp);
  const placeholderIn = sent ? interpolate(f, [SEND_AT + 8, SEND_AT + 18], [0, 1], clamp) : 1;
  const press = clickSpring(f, SEND_AT - 2);

  // Scroll: the thread moves up as it grows, like a real chat.
  const scroll = interpolate(f, [SEND_AT, TOOLS_DONE, PANEL_AT + 30, REPLY_AT + 40, ASK_LIGHT_LEN], [0, 300, PANEL - 300, REPLY_Y - 440, REPLY_Y - 434], { ...clamp, easing: easeInOut });
  // One fixed zoom: zooming in reads as generated; the camera follows the typing and drifts sideways instead.
  const zoom = 1.12;
  const follow = interpolate(f, [0, DROP, TYPE_FROM, TYPE_TO, SEND_AT + 24], [0, 60, 230, -130, 0], { ...clamp, easing: easeInOut });

  // Composer: centred while typing, then pinned to the bottom of the window.
  const dock = interpolate(f, [SEND_AT, SEND_AT + 22], [0, 1], { ...clamp, easing: easeInOut });
  const { top: composerY, h: composerH, attachH } = composerAt(f);
  const attach = at(f, DROP, 10);

  // Constant slow sideways drift, like Astra's camera across the table.
  const pan = interpolate(f, [0, ASK_LIGHT_LEN], [18, -18]) + follow;
  const lines = REPLY.map((p) => p.split(" "));
  const shown = Math.floor(interpolate(f, [REPLY_AT, REPLY_AT + 44], [0, lines.flat().length], clamp));
  let seen = 0;
  const toolsRunning = f < TOOLS_DONE;

  const screen = (x: number, y: number) => ({ x: 960 + (x - 960) * zoom, y: 540 + (y - 540) * zoom });
  const cur = screen(cursorAt(f).x, cursorAt(f).y);
  const prev = screen(cursorAt(f - 1).x, cursorAt(f - 1).y);
  const cursorOpacity = interpolate(f, [DRAG_FROM - 4, DRAG_FROM, DROP + 16, DROP + 26, TYPE_TO - 18, TYPE_TO - 12, SEND_AT + 14, SEND_AT + 24], [0, 1, 1, 0, 0, 1, 1, 0], clamp);
  const pressed = Math.max(interpolate(f, [DRAG_FROM, DRAG_FROM + 3, DROP, DROP + 5], [0, 1, 1, 0], clamp), press);

  return (
    <AbsoluteFill style={{ fontFamily, WebkitFontSmoothing: "antialiased" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "960px 540px", transform: `translateX(${pan}px) scale(${zoom})` }}>
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${-scroll}px)` }}>
          {sent && (
            <>
              <div style={{ position: "absolute", right: 1920 - COL.x - COL.w, top: Y.image, width: IMG, height: IMG, borderRadius: 20, overflow: "hidden", background: "#fff", opacity: at(f, SEND_AT + 12), transform: `translateY(${(1 - at(f, SEND_AT + 12)) * 40}px)` }}>
                <Img src={PRODUCT} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ position: "absolute", right: 1920 - COL.x - COL.w, top: Y.bubble, background: C.bubble, color: C.fg, fontSize: S.ui + 1, letterSpacing: "-0.01em", borderRadius: S.radius, padding: "20px 28px", opacity: at(f, SEND_AT + 14), transform: `translateY(${(1 - at(f, SEND_AT + 14)) * 40}px)` }}>
                {PROMPT}
              </div>

              <div style={{ position: "absolute", left: COL.x + 6, top: Y.used, fontSize: S.ui, color: C.dim, display: "flex", alignItems: "center", gap: 8, opacity: at(f, SEND_AT + 22, 10) }}>
                {toolsRunning ? <Shimmer f={f}>Using {APP}</Shimmer> : `Used ${APP}`} <Chevron down />
              </div>

              <div style={{ position: "absolute", left: COL.x, top: Y.box, width: COL.w, height: STEPS.reduce((h, s) => h + S.row * at(f, s.at, 10), 0) + 3, border: `1.5px solid ${C.border}`, borderRadius: S.radius, background: C.box, overflow: "hidden", opacity: at(f, TOOLS_AT - 4) }}>
                {STEPS.map((s, i) => {
                  if (f < s.at) return null;
                  const row = at(f, s.at, 12);
                  const running = i > 0 && (STEPS[i + 1] ? f < STEPS[i + 1].at : toolsRunning);
                  return (
                    <div key={s.verb} style={{ display: "flex", alignItems: "center", gap: 14, height: S.row, padding: "0 24px", fontSize: S.ui, borderTop: i ? `1.5px solid ${C.line}` : undefined, opacity: row, filter: `blur(${(1 - row) * 6}px)`, transform: `translateY(${(1 - row) * 10}px)`, whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
                      <span style={{ color: C.dim }}>{running ? <Shimmer f={f}>{s.verb}</Shimmer> : s.verb}</span>
                      {s.name && <span style={{ color: C.fg }}>{s.name}</span>}
                      {s.arrow && <Chevron />}
                    </div>
                  );
                })}
              </div>

              {f >= PANEL_AT && (
                <div style={{ position: "absolute", left: COL.x + 6, top: WIDGET, width: COL.w - 6, opacity: at(f, PANEL_AT, 12) }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, height: 40, fontSize: S.ui, color: C.dim }}>
                    <Img src={LOGO} style={{ width: 28, height: 28, objectFit: "contain" }} />
                    <span>{APP}</span><span>{RESULT_TOOL}</span>
                    <CodeXml size={24} strokeWidth={1.75} color={C.fg} style={{ marginLeft: "auto" }} />
                  </div>
                  <div style={{ fontSize: S.ui, fontWeight: 500, color: C.fg, marginTop: 40, letterSpacing: "-0.01em" }}>{RESULT_TITLE}</div>
                  <div style={{ position: "absolute", top: PANEL - WIDGET, left: 0, width: COL.w - 6, background: C.panel, borderRadius: 24, padding: 20, display: "flex", gap: 18 }}>
                    {SHOTS.map((src, i) => {
                      const s = at(f, PANEL_AT + 4 + i * 3, 12);
                      const load = at(f, PANEL_AT + 22 + i * 6, 16);
                      const sheen = ((f * 4 + i * 40) % 260) - 80;
                      return (
                        <div key={src} style={{ position: "relative", width: TILE, height: TILE, borderRadius: 14, overflow: "hidden", opacity: s, transform: `translateY(${(1 - s) * 14}px)`,
                          background: `linear-gradient(160deg, #C9D6FB ${sheen - 60}%, #6E8EF0 ${sheen}%, #C9D6FB ${sheen + 60}%)` }}>
                          <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: SHOT_POS[i], opacity: load, filter: `blur(${(1 - load) * 10}px)`, transform: `scale(${1.1 - load * 0.06})` }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ position: "absolute", left: COL.x + 6, top: REPLY_Y, width: COL.w - 6, fontFamily: serif, fontSize: S.serif, lineHeight: `${S.line}px`, letterSpacing: "-0.005em", fontVariationSettings: "'opsz' 16", color: C.fg }}>
                {lines.map((words, p) => (
                  <p key={p} style={{ margin: p ? `${S.para}px 0 0` : 0 }}>
                    {words.map((w, i) => {
                      seen += 1;
                      return <span key={i} style={{ opacity: seen <= shown ? 1 : 0 }}>{w} </span>;
                    })}
                  </p>
                ))}
              </div>

              <div style={{ position: "absolute", left: COL.x + 6, top: ACTIONS_Y, height: 32, display: "flex", alignItems: "center", gap: 24, fontSize: 22, color: C.dim, opacity: at(f, ACTIONS_AT, 12) }}>
                {[Copy, Volume2, ThumbsUp, ThumbsDown, RotateCcw].map((Icon, i) => (
                  <Icon key={i} size={24} strokeWidth={1.6} color={C.dim} />
                ))}
                <span>Just now</span>
              </div>
            </>
          )}
        </div>

        {/* Fade the thread under the pinned composer, like Claude. */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 700, height: 380, background: `linear-gradient(to bottom, rgba(248,248,246,0), ${C.page} 40%)`, opacity: dock }} />

        <div style={{ position: "absolute", left: COL.x, top: composerY, width: COL.w, height: composerH, background: C.box, border: `1.5px solid ${C.border}`, borderRadius: 30, padding: "28px 26px 22px 30px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          {attachH > 0 && (
            <div style={{ height: attachH, overflow: "hidden", flexShrink: 0 }}>
              <div style={{ width: THUMB, height: THUMB, borderRadius: 14, overflow: "hidden", border: `1.5px solid ${C.border}`, background: "#fff", opacity: attach * (1 - interpolate(f, [SEND_AT, SEND_AT + 8], [0, 1], clamp)), transform: `scale(${0.9 + 0.1 * attach})`, transformOrigin: "0 0" }}>
                <Img src={PRODUCT} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            </div>
          )}
          <div style={{ fontSize: S.ui + 2, color: typed ? C.fg : C.dim, letterSpacing: "-0.01em", opacity: typed ? textOut : placeholderIn }}>
            {typed || (sent ? "Reply…" : "Type / for skills")}
            {typed && !sent && f % 16 < 9 && <span style={{ display: "inline-block", width: 2, height: 32, background: C.fg, marginLeft: 2, verticalAlign: "-6px" }} />}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Plus size={28} strokeWidth={1.75} color={C.fg} />
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <Mic size={26} strokeWidth={1.75} color={C.fg} />
              {/* One 52px slot for the whole video so nothing shifts: send (faded when empty), stop while working. */}
              {sent && f < ACTIONS_AT ? (
                <div style={{ width: 52, height: 52, borderRadius: 14, background: interpolateColors(f, [SEND_AT, SEND_AT + 8], [C.send, C.fg]), display: "flex", justifyContent: "center", alignItems: "center" }}>
                  <div style={{ width: 16, height: 16, borderRadius: 3, background: "#fff" }} />
                </div>
              ) : (
                <div style={{ width: 52, height: 52, borderRadius: 14, background: C.send, opacity: typed ? 1 : 0.45, display: "flex", justifyContent: "center", alignItems: "center", transform: `scale(${1 - press * 0.12})` }}>
                  <ArrowUp size={26} strokeWidth={2.25} color="#fff" />
                </div>
              )}
            </div>
          </div>
        </div>
        {f >= DRAG_FROM && f < DROP + 2 && (
          <MotionBlur frame={f} speed={Math.hypot(productAt(f).x - productAt(f - 1).x, productAt(f).y - productAt(f - 1).y)} render={(t) => <FlyingProduct f={t} />} />
        )}
      </div>

      <div style={{ opacity: cursorOpacity }}>
        <MotionBlur frame={f} speed={Math.hypot(cur.x - prev.x, cur.y - prev.y)} render={(t) => {
          const c = screen(cursorAt(t).x, cursorAt(t).y);
          return <Cursor x={c.x + pan} y={c.y} pressed={pressed} />;
        }} />
      </div>
    </AbsoluteFill>
  );
};
