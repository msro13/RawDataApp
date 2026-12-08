// Home's approach card draws the next approach from the side, as an
// approach chart's profile view does: the level flight at the game's
// 3,000 ft, the glideslope down to the runway on the right, the aircraft
// where the setup starts it, the cloud's base, and dashed lines every
// 1,000 ft (16 Nov 2026, the user's sketch on a screenshot). Here, where
// everything goes in a box of the given size (pure: no React).
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { M_TO_FT, NM_TO_M } from "@/sim/units";
import { GAME_ILS } from "@/sim/world/runways";
import type { WindSetting } from "@/sim/world/wind";

export type Pt = { x: number; y: number };

export type ProfileView = {
  path: Pt[]; // from the aircraft to the threshold
  aircraft: Pt;
  groundY: number;
  thresholdX: number;
  ticks: { x: number; nm: number }[];
  cloudY: number | null; // the cloud's base; null: none in the picture
  levels: { ft: number; y: number }[]; // the dashed altitude lines
};

// The picture's width: 8 NM, the threshold to 4 NM taking its right half
// (8 Dec 2026, the user: most fly a 2 NM final, a short line on 16 NM).
// Setup goes to 15 NM: an approach starting further out starts at the edge.
export const RANGE_NM = 8;
export const TOP_FT = 3500; // and its height, above the runway
export const TICKS_NM = [2, 4, 6, 8];
// Altitudes, as the charts and the FCU give them (above the sea, the
// runway 5 ft up at Malé): the 3,000 ft line runs under the level flight.
export const LEVELS_FT = [1000, 2000, 3000];

// What the box keeps clear: the header's line at the top, the distances
// under the ground, the runway beyond the threshold.
export const PAD = { left: 16, right: 44, top: 38, bottom: 26 };

const RUNWAY_FT = GAME_ILS.thresholdElevation_m * M_TO_FT;
const LEVEL_FT = A320CEO_CFM56.initAltFt - RUNWAY_FT;
const SLOPE = Math.tan((GAME_ILS.glidePathDeg * Math.PI) / 180);

// The glideslope's height above the runway, in feet, at a distance.
export const glideslopeFt = (nm: number) => (nm * NM_TO_M * SLOPE + GAME_ILS.tch_m) * M_TO_FT;

// Where the glideslope meets the level flight, NM from the threshold.
export const INTERCEPT_NM = (LEVEL_FT / M_TO_FT - GAME_ILS.tch_m) / SLOPE / NM_TO_M;

// The height the approach is flown at, at a distance: level, then down the
// glideslope.
export const profileFt = (nm: number) => Math.min(LEVEL_FT, glideslopeFt(nm));

// Joining at an angle the aircraft starts level under the glideslope and
// meets it about 10 s after it joins the localizer, closer in (the game's
// start, gameStartPlan): the line is level from the start to the
// glideslope, then down it.
export function profileView(
  c: { dist: number; angle?: number; side?: GameStart["side"]; wind?: WindSetting; ceilingFt: number | null },
  width: number,
  height: number
): ProfileView {
  const w = Math.max(1, width - PAD.left - PAD.right);
  const h = Math.max(1, height - PAD.top - PAD.bottom);
  const x = (nm: number) => PAD.left + w * (1 - nm / RANGE_NM);
  const y = (ft: number) => PAD.top + h * (1 - ft / TOP_FT);
  const start = Math.max(0, c.dist);
  const angle = c.angle ?? 0;
  // Where the level part meets the glideslope (from where the approach
  // really starts, which may be beyond the picture).
  const capture =
    angle > 0 && start > 0
      ? gameStartPlan({ distNm: start, angleDeg: angle, side: c.side ?? "R", wind: c.wind }).captureNm
      : Math.min(start, INTERCEPT_NM);
  const levelFt = profileFt(capture);
  const dist = Math.min(RANGE_NM, start); // where the line starts in the picture
  const path = [{ x: x(dist), y: y(Math.min(levelFt, profileFt(dist))) }];
  if (dist > capture) path.push({ x: x(capture), y: y(levelFt) });
  path.push({ x: x(0), y: y(profileFt(0)) });
  return {
    path,
    aircraft: path[0],
    groundY: y(0),
    thresholdX: x(0),
    ticks: TICKS_NM.map((nm) => ({ x: x(nm), nm })),
    cloudY: c.ceilingFt !== null && c.ceilingFt < TOP_FT ? y(c.ceilingFt) : null,
    levels: LEVELS_FT.map((ft) => ({ ft, y: y(ft - RUNWAY_FT) })),
  };
}
