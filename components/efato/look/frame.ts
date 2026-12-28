// Where the look at a control goes on the engine failure practice's screen,
// over its layout (../layout.ts). Flown by the autopilot (`wide`) the deck
// takes the place of the windshield and the displays, the PFD and the E/WD
// small at its foot. Flown by hand the PFD stays as it is: the look keeps to
// the windshield, or in landscape, where the displays leave little of it,
// to the E/WD's place. Pure, tested in components/__tests__/efatoLook.test.ts.
import { GAP, type EfatoLayout, type Rect } from "../layout";

export type LookLayout = {
  area: Rect; // the deck's view, behind the displays
  clip: Rect; // what of it is seen
  clear: Rect; // and is clear of everything: where the control goes
  pfd: Rect;
  ewd: Rect | null; // null: away meanwhile
  strip: Rect;
  speed: Rect;
};

const SMALL = { portrait: 0.6, landscape: 0.5 };

export function lookLayout(l: EfatoLayout, wide: boolean): LookLayout {
  const top = l.bar.y + l.bar.h;
  const foot = l.pfd.y + l.pfd.h;
  const area = { x: 0, y: 0, w: l.view.w, h: l.landscape ? l.view.h : l.strip.y - GAP };
  if (!wide) {
    if (l.landscape) return { area, clip: l.ewd, clear: l.ewd, pfd: l.pfd, ewd: null, strip: l.strip, speed: l.speed };
    const clip = { ...l.view, h: l.viewFoot };
    return { area, clip, clear: { x: l.pfd.x, y: top, w: l.view.w - 2 * l.pfd.x, h: clip.h - top }, pfd: l.pfd, ewd: l.ewd, strip: l.strip, speed: l.speed };
  }
  const k = l.landscape ? SMALL.landscape : SMALL.portrait;
  // In landscape the crew's strip and the speed knob go under it, to the
  // displays' foot.
  const strip = l.landscape ? { ...l.strip, y: foot - l.strip.h } : l.strip;
  const speed = l.landscape ? { ...l.speed, y: strip.y } : l.speed;
  const under = l.landscape ? strip.y - GAP : foot;
  const small = (r: Rect, right: boolean): Rect => {
    const w = r.w * k, h = r.h * k;
    return { x: right ? r.x + r.w - w : r.x, y: under - h, w, h };
  };
  const pfd = small(l.pfd, false);
  const x = l.landscape ? l.pfd.x : GAP;
  const w = l.landscape ? l.ewd.x + l.ewd.w - x : l.view.w - 2 * GAP;
  return { area, clip: area, clear: { x, y: top, w, h: pfd.y - GAP - top }, pfd, ewd: small(l.ewd, true), strip, speed };
}
