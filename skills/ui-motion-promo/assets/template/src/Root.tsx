import { Composition } from "remotion";
import { Promo, PROMO_LEN } from "./Promo";
import { DropLight, DROP_LEN } from "./DropLight";
import { AskLight, ASK_LIGHT_LEN } from "./AskLight";
import { TIME_SCALE } from "./light";

// 60 fps renders: durations are written in 30 fps frames and doubled here.
const comp = { fps: 30 * TIME_SCALE, width: 1920, height: 1080 };
export const Root = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={PROMO_LEN * TIME_SCALE} {...comp} />
    <Composition id="DropLight" component={DropLight} durationInFrames={DROP_LEN * TIME_SCALE} {...comp} />
    <Composition id="AskLight" component={AskLight} durationInFrames={ASK_LIGHT_LEN * TIME_SCALE} {...comp} />
  </>
);
