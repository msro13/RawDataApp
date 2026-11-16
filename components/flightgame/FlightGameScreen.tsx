import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight, useSharedValue } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { CAPTION_H } from "@/components/flightgame/controls/Caption";
import FlapsLever from "@/components/flightgame/controls/FlapsLever";
import BarCapsule from "@/components/flightgame/BarCapsule";
import GameButtons from "@/components/flightgame/GameButtons";
import PageDots, { type DisplayPage } from "@/components/flightgame/PageDots";
import GearLever, {
  GearLights,
  gearLightsHeight,
  gearPlacardHeight,
} from "@/components/flightgame/controls/GearLever";
import { POSTER_PLATE } from "@/components/flightgame/controls/PosterPart";
import { parseSensitivity, TRAVEL_SCALE } from "@/components/flightgame/controls/sensitivity";
import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever, { speedbrakeLeverHeight } from "@/components/flightgame/controls/SpeedbrakeLever";
import { lockLandscape } from "@/components/flightgame/controls/orientationLock";
import TiltPanel from "@/components/flightgame/controls/TiltPanel";
import { useTilt } from "@/components/flightgame/controls/useTilt";
import ThrustLever, { thrustLeverHeight } from "@/components/flightgame/controls/ThrustLever";
import { EcamStrip, panelData, type PanelData } from "@/components/flightgame/Ecam";
import EfisPanel from "@/components/flightgame/nd/EfisPanel";
import GameNavDisplay, {
  ND_DEFAULT_RANGE,
  ND_MODES,
  ND_RANGES,
  type NdData,
  type NdMode,
} from "@/components/flightgame/nd/GameNavDisplay";
import { ndRoute, toWaypoint, type NdRoute } from "@/components/flightgame/nd/route";
import OutsideView from "@/components/flightgame/outside/OutsideView";
import { sillDepth, sillFall, type Sill } from "@/components/flightgame/outside/sill";
import SwipeHint, { Notice } from "@/components/flightgame/SwipeHint";
import { noteSwipeHintShown, noteSwiped, swipeHintDue } from "@/components/flightgame/hints";
import { ceilingWeather, parseCeiling, parseVisibility, visibilityPreset } from "@/components/flightgame/setup/weather";
import { lerpLive, unwrapDeg, type PfdLive } from "@/components/flightgame/pfd/live";
import PFD, { PFD_SILL, pfdFrame, type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { detent, gearFeel } from "@/components/flightgame/haptics";
import { landingBestStore, noteLandingScore } from "@/components/flightgame/landing/best";
import { Countdown, ReportCard } from "@/components/flightgame/landing/LandingOverlay";
import LowVisDebrief from "@/components/flightgame/lowvis/LowVisDebrief";
import { noteLowVisResult } from "@/components/flightgame/lowvis/resultsStore";
import { DEFAULT_SETTINGS } from "@/components/settings/settings";
import { useSettings } from "@/components/settings/store";
import {
  LANDING_GAME,
  RECORD_INIT,
  landingGameAutoflight,
  landingGameStart,
  landingReport,
  recordStep,
  reportDue,
  type LandingRecord,
  type LandingReport,
} from "@/sim/game/landing";
import { ASSIST_INIT, assistStep, type AssistOrder, type AssistState, type Difficulty } from "@/sim/game/assist";
import {
  LOWVIS_DH_FT,
  LOWVIS_RECORD_INIT,
  LOWVIS_START,
  lowVisAutoflight,
  lowVisDue,
  lowVisReport,
  lowVisScenario,
  lowVisStart,
  lowVisStep,
  lowVisWeather,
  type LowVisRecord,
  type LowVisReport,
} from "@/sim/game/lowvis";
import { autoflightData, dhFlag, pfdData, pfdLive, type FmaMemory } from "@/components/flightgame/pfd/pfdData";
import { useGameSound } from "@/components/flightgame/sound/useGameSound";
import { COLORS, PFD_FONT, UI } from "@/components/flightgame/theme";
import { step } from "@/sim/aircraft/integrator";
import { groundSpeed } from "@/sim/aircraft/kinematics";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { overspeedWarning, type OverspeedLimit } from "@/sim/aircraft/warnings";
import { applyCommand, autoflightStep, type AutoflightContext, type AutoflightOutput } from "@/sim/autoflight/autoflight";
import type { Command } from "@/sim/content/schema";
import { flightGameStart, gameAutoflight, gameFdCommands, gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
import { MS_TO_KT, R2D } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";
import { CALM, parseWindText, windAt, windFrom, windInit, windText, type Turbulence, type WindState } from "@/sim/world/wind";

// The free-flight game flies the A320 of the training session: slats and
// flaps, gear, speedbrakes, reversers and autobrake.
const AIRCRAFT = A320CEO_CFM56;

// ~10 Hz redraw of the displays on a 60 Hz physics loop; the PFD's moving
// parts move every frame (pfd/live.ts).
const HUD_EVERY_N_FRAMES = 6;
const SOUND_EVERY_N_FRAMES = 3; // 20 Hz sound updates
// The speed trend arrow shows the airspeed's rate smoothed over about this
// long, so it does not flick with every gust (estimate).
const TREND_TAU_S = 1.5;
// The runway, as on the setup screen.
const RUNWAY_ID = String(Math.round((defaultILS.runwayCourseRad * R2D) / 10)).padStart(2, "0");
// The ND's wind, smoothed as the ADIRS's over about this long (estimate),
// so the gusts and turbulence do not flick its figures.
const ND_WIND_TAU_S = 3;
const ND_MODE_NAME: Record<NdMode, string> = { LS: "LS", NAV: "NAV", ARC: "ARC" };

type Hud = { pfd: PFDData; panel: PanelData; nd: NdData; fdOn: boolean };
// What the displays show at time t (s), with the heading unwrapped (see
// pfd/live.ts); returns the FMA's memory of its modes too (a new one is
// boxed for 10 s).
function hudOf(
  s: AircraftState,
  headingDeg: number,
  accelMs2: number,
  wind: { n: number; e: number },
  route: NdRoute,
  af: AutoflightOutput,
  ctx: AutoflightContext,
  overspeed: OverspeedLimit | null,
  memory: FmaMemory | null,
  t: number
): { hud: Hud; memory: FmaMemory } {
  const a = autoflightData(af, s, ctx.perf, memory, t);
  const pfd: PFDData = { ...pfdData(AIRCRAFT, s, undefined, accelMs2), ...a.data, headingDeg };
  const w = windFrom(wind.n, wind.e);
  return {
    hud: {
      pfd,
      fdOn: af.af.fd1 || af.af.fd2,
      panel: panelData(AIRCRAFT, s, overspeed),
      nd: {
        gsKt: groundSpeed(s) * MS_TO_KT,
        tasKt: s.vTAS * MS_TO_KT,
        windFromDeg: w.fromDeg,
        windKt: w.speedKt,
        to: toWaypoint(route, s),
        locNorm: pfd.locNorm ?? 0,
        gsNorm: pfd.gsNorm ?? 0,
        locValid: pfd.locValid ?? false,
        gsValid: pfd.gsValid ?? false,
        dmeNm: pfd.ilsDmeNm ?? 0,
        selTrackDeg: pfd.selTrackDeg,
      },
    },
    memory: a.memory,
  };
}

// Portrait: the PFD's share of the screen height.
const PFD_SHARE = 0.59;
// Phone portrait (the Figma redesign): the PFD gives the ECAM strip the
// bottom of its share, so the pedestal below it is all controls: the
// thrust quadrant full height on the left; on the right a wide sidestick
// panel over the speedbrake, flaps and gear levers in a row (decided 16 Nov
// 2026, the user, from a sketch on a screenshot: the stick up by the
// displays, the levers under it at the foot of the screen).
const PHONE_PFD_SHARE = 0.515;
const PHONE_THRUST_W = 0.31; // of the width
const PHONE_THRUST_H = 0.92; // of the pedestal height, stretched to it
const PHONE_LEVERS_H = 0.45; // the lever row, of the pedestal height
const STICK_MARGIN = 12;
// Phone landscape (decided 16 Nov 2026, the user: the wide windshield):
// the windshield across the whole top, the game's bar over its sky as in
// portrait, this share of the height of it in view under the bar; the PFD
// centred under it with the ECAM strip below, the glareshield's edge over
// them falling to the controls either side: the thrust quadrant on the
// left (the tilt control's buttons beside it), the speedbrake, flaps and
// gear levers on the right. Tilt flies it; with the on-screen stick
// instead, the stick's panel lies over the windshield's right side.
const LAND_VIEW_SHARE = 0.2;
const LAND_PFD_CAP = 0.44; // of the safe width at most
const LAND_TILT_W = 76; // the tilt control's column
const LAND_GAP = 8;
// iPad: the PFD's share of the height in portrait (at most a square) and
// of the width in landscape, from the smaller window side upwards.
const TABLET_MIN = 600;
const TABLET_PFD_SHARE = 0.52;
const TABLET_PFD_SHARE_W = 0.48;
const PAD = 4;
const LIGHTS_GAP = 3; // between the L/G placard and the LDG GEAR lights
const BEZEL = 5; // margin round the ECAM strip
// Portrait: a slim bar over the PFD holds the runway, the wind and the game
// buttons (sound, reset, close), so the instruments show only the
// aircraft; it lies over the windshield's sky, so each sits on a dark
// capsule (BarCapsule). In landscape, where height is short, the buttons
// stay in the FMA's blank approach capability column.
const BAR_H = 40;
const BAR_H_TABLET = 48;
const BAR_BUTTON = 30;
const BAR_BUTTON_TABLET = 36;
const BAR_NARROW = 390; // a window narrower than most iPhones (the SE and the mini are 375 pt)
// The ND (with its EFIS knobs under it) takes the PFD's place, and back, at
// a swipe across the display (decided 7 Nov 2026, the user: a swipe either
// way, no button), sliding in from the side the finger left; page dots
// show which is up. In a landscape window wide enough for both at this size
// or more beside the controls, the two show side by side.
const SWIPE_PX = 50; // a swipe this far, or
const SWIPE_SPEED = 500; // this fast (px/s), turns the page
const SLIDE_MS = 220;
const SIDE_BY_SIDE_MIN = 360;
// The windshield's outside view (decided 7 Nov 2026, the user: always on,
// over the PFD, which gives it a fifth of its height): in landscape it
// takes this share of the centre's height; side by side, the room above
// the two displays, at most a third of their width.
//
// Portrait (decided 11 Nov 2026, from the user's sketch on a screenshot:
// the black round the top of the PFD and the black bars at the top and the
// bottom of the screen should be outside view): the view runs from the top
// edge of the screen, under the status bar's place and the game's bar, down
// to the glareshield's edge over the displays (PFD_SILL): level above the
// compact FMA and falling away at an angle to both sides, round the tops of
// the scales. It is one canvas lying over the top of the displays' box,
// clear below that edge, so the PFD and the ND both slide under it. The
// instruments and the controls sit lower by the home indicator's inset,
// less HOME_RESERVE.
const WINDSHIELD_SHARE = 0.2;
const WINDSHIELD_LANDSCAPE = 0.24;
// The strip the home indicator lies in stays pedestal plate, clear of the
// controls: a thumb landing there would start the system's swipe home.
const HOME_RESERVE = 14;
// The ND's first line of text starts this far (its design units) inside
// its left and right edges: kept below the glareshield's fall.
const ND_TEXT_INSET = 28;
// The first time (hints.ts): how to reach the ND, then the way back. Under
// the bar, over the windshield (in landscape, at its top), clear of the
// instruments.
const HINT_AFTER_MS = 1500;
const HINT_FOR_MS = 5000;
const HINT_BACK_FOR_MS = 5000;
const NOTICE_GAP = 6; // under the bar
// Reset and close end the approach. In flight each asks for a second tap
// within this time (decided 14 Nov 2026, from the design critique: the two
// sit side by side and a slip of the thumb ended the approach); on the
// ground and after a crash they act at once.
const CONFIRM_MS = 3500;
const ASKING = { reset: "Tap again to restart the approach", close: "Tap again to leave the approach" } as const;
// What this flight is, said under the bar as it starts (decided 16 Nov
// 2026, with the difficulty and the low visibility training): the easy
// difficulty's help, so the aircraft moving by itself is no surprise; the
// low visibility approach's decision.
const START_NOTE_MS = 6000;
const EASY_NOTE = "Easy: let go and it eases back to the ILS";
const LOWVIS_NOTE = `Low visibility: at ${LOWVIS_DH_FT} ft, land or go around`;
// Under the bar's text and buttons, over the windshield's sky.
const BAR_SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.15) 70%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;
const SIDE_GROUPS_MIN = 0.34; // of the width, for the two groups of controls
// The web page under the cockpit: no browser gestures (scroll, pinch zoom)
// or text selection while the thumbs are on the controls.
const NO_BROWSER_GESTURES = (Platform.OS === "web" ? { touchAction: "none", userSelect: "none" } : {}) as ViewStyle;

// The pedestal's top edge, in the shadow of the instrument panel.
const SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.32) 0%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type StartParams = {
  dist?: string;
  angle?: string;
  side?: string;
  wind?: string;
  turb?: string;
  vis?: string; // an old visibility preset (CLEAR, HAZE, MINIMA, FOG)
  ceil?: string; // the ceiling in feet, or "none"; the visibility follows it
  sens?: string; // an older link's sensitivity; the Settings tab's otherwise
  inset?: string; // the web preview of a phone's layout, see previewInsets
  // "landing": the landing game (sim/game/landing.ts); "lowvis": the low
  // visibility training (sim/game/lowvis.ts), its scenario in `lv`
  mode?: string;
  lv?: string;
  difficulty?: string; // "easy" or "realistic" in place of the Settings tab's (the web preview)
};
const TURBULENCE: Turbulence[] = ["NONE", "LIGHT", "MODERATE"];

// The start from the route's parameters (dist, angle, side, and the tower's
// wind as "130/15G25" with the turbulence), if any.
function parseStart(p: StartParams): GameStart | undefined {
  if (p.dist === undefined) return undefined;
  const num = (v: string | undefined, lo: number, hi: number, fallback: number) => {
    const x = Number(v);
    return Number.isFinite(x) ? clamp(x, lo, hi) : fallback;
  };
  const turbulence = TURBULENCE.find((t) => t === p.turb) ?? "NONE";
  return {
    distNm: num(p.dist, 2, 20, 10),
    angleDeg: num(p.angle, 0, 90, 0),
    side: p.side === "L" ? "L" : "R",
    wind: parseWindText(p.wind, turbulence) ?? { ...CALM, turbulence },
  };
}

// On the web the safe area's insets are always zero (Expo Router's), so a
// phone's layout, with the windshield under its status bar and the pedestal
// down to its home indicator, cannot be seen in a browser: `inset=59,34`
// (top,bottom, in points) on the game's address lays it out for them, to
// check it and to take its picture; `inset=0,21,59,59` (top,bottom,left,
// right) a phone in landscape. The web only.
function previewInsets(inset: string | undefined): { top: number; bottom: number; left?: number; right?: number } | null {
  if (Platform.OS !== "web" || !inset) return null;
  const [t, b, l, r] = inset.split(",").map(Number);
  if (!Number.isFinite(t) || !Number.isFinite(b)) return null;
  const sides = Number.isFinite(l) && Number.isFinite(r) ? { left: clamp(l, 0, 80), right: clamp(r, 0, 80) } : {};
  return { top: clamp(t, 0, 80), bottom: clamp(b, 0, 60), ...sides };
}

// Each approach its own gusts and turbulence.
const newWeather = (): WindState => windInit(Math.floor(Math.random() * 2 ** 32));

export default function FlightGameScreen() {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 }); // the whole window

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  // The start chosen on the setup screen; without one, level at 3,000 ft on
  // the localizer, clean (headless twin: a320-game-approach). Ground
  // spoilers armed and autobrake LO either way.
  const { dist, angle, side, wind, turb, vis, ceil, sens, inset, mode, lv, difficulty } = useLocalSearchParams<StartParams>();
  // The landing game: 2 NM, calm and clear, the A/THR on VAPP, a countdown
  // to start and a report after the touchdown.
  const landing = mode === "landing";
  // The low visibility training: fog round the minimum, the FDs and the
  // A/THR on, and a debrief of the call made at the minimum.
  const lowvis = mode === "lowvis";
  const lvScenario = useMemo(() => lowVisScenario(lv), [lv]);
  const [lvWeather, setLvWeather] = useState(() => lowVisWeather(lvScenario));
  // The Settings tab's difficulty and sidestick sensitivity. The loop reads
  // the difficulty as it is, so a setting read a moment after the screen
  // (the web) still counts.
  const settings = useSettings() ?? DEFAULT_SETTINGS;
  const level: Difficulty = difficulty === "easy" || difficulty === "realistic" ? difficulty : settings.difficulty;
  const easy = level === "easy";
  const easyRef = useRef(easy);
  useEffect(() => {
    easyRef.current = easy;
  }, [easy]);
  const assistRef = useRef<AssistState>(ASSIST_INIT);
  const safeArea = useSafeAreaInsets();
  const insets = useMemo(() => ({ ...safeArea, ...previewInsets(inset) }), [safeArea, inset]);
  // The cloud base and the visibility the windshield shows.
  const outsideWeather = useMemo(() => {
    if (landing) return ceilingWeather(null);
    if (lowvis) return lvWeather;
    const ceiling = parseCeiling(ceil);
    if (ceiling !== undefined) return ceilingWeather(ceiling);
    const p = visibilityPreset(parseVisibility(vis));
    return { cloudBaseFt: p.cloudBaseFt, visibilityM: p.visibilityM };
  }, [ceil, vis, landing, lowvis, lvWeather]);
  const start = useMemo(
    () => (landing ? LANDING_GAME : lowvis ? LOWVIS_START : parseStart({ dist, angle, side, wind, turb })),
    [landing, lowvis, dist, angle, side, wind, turb]
  );
  const startState = useCallback(
    () => (landing ? landingGameStart(AIRCRAFT) : lowvis ? lowVisStart(AIRCRAFT) : flightGameStart(start)),
    [landing, lowvis, start]
  );
  const travelScale = TRAVEL_SCALE[sens === undefined ? settings.sens : parseSensitivity(sens)];
  const [first] = useState(startState);
  // The state the levers were set up for, at the start and on reset.
  const [lastStart, setLastStart] = useState(first);
  const stateRef = useRef<AircraftState>(first);
  const headingRef = useRef(first.psi * R2D); // unwrapped
  // The autoflight: a raw-data approach until TOGA starts a go-around.
  const autoflight = useMemo(
    () => (landing ? landingGameAutoflight() : lowvis ? lowVisAutoflight() : gameAutoflight(start)),
    [landing, lowvis, start]
  );
  // The landing game: the countdown (3, 2, 1, then 0 for GO; null when
  // done), the touchdown's record, the report and the best before it.
  const [count, setCount] = useState<number | null>(landing ? 3 : null);
  const recordRef = useRef<LandingRecord>(RECORD_INIT);
  const reportedRef = useRef(false); // steps can run on until the screen stops them
  const [report, setReport] = useState<{ report: LandingReport; best: number | null; newBest: boolean } | null>(null);
  // The low visibility training: what happened round the minimum, and its
  // debrief.
  const lvRecordRef = useRef<LowVisRecord>(LOWVIS_RECORD_INIT);
  const [lvReport, setLvReport] = useState<LowVisReport | null>(null);
  const flying = landing ? (count === null || count === 0) && report === null : lvReport === null;
  const afRef = useRef<AutoflightOutput>({ af: autoflight.af });
  // The EFIS panel's FD pushbutton's presses, for the next step; its LS
  // pushbutton (the PFD's LS scales, on at the start, raw data).
  const commandsRef = useRef<Command[]>([]);
  const [lsOn, setLsOn] = useState(true);
  const onFd = useCallback(() => {
    commandsRef.current.push(...gameFdCommands(afRef.current.af));
  }, []);
  const onLs = useCallback(() => setLsOn((v) => !v), []);
  const fmaRef = useRef<FmaMemory | null>(null);
  const dhSinceRef = useRef<number | null>(null);
  const overspeedRef = useRef<OverspeedLimit | null>(null);
  const timeRef = useRef(0);
  const [firstWeather] = useState(newWeather);
  const weatherRef = useRef<WindState>(firstWeather);
  const trendRef = useRef(0); // the speed trend's smoothed rate, m/s²
  const windRef = useRef({ n: first.windN, e: first.windE }); // the ND's, smoothed
  // The ND's map: the route from the start, the ground speed of its turn.
  const route = useMemo(
    () => ndRoute(first, start?.distNm, start ? gameStartPlan(start).groundSpeedKt : groundSpeed(first) * MS_TO_KT, RUNWAY_ID),
    [first, start]
  );
  const [display, setDisplay] = useState<DisplayPage>("PFD");
  // Where the next page comes from: "left" a swipe to the left (it comes in
  // from the right).
  const [slide, setSlide] = useState<"left" | "right">("left");
  const [ndMode, setNdMode] = useState<NdMode>("ARC");
  const [ndRange, setNdRange] = useState(ND_DEFAULT_RANGE);
  const thrustRef = useRef<number>(first.thrustCmd);
  const flapsRef = useRef(first.flapsLever);
  const speedbrakeRef = useRef(0);
  const armedRef = useRef(first.spoilersArmed);
  const gearRef = useRef(first.gearDown);
  const [gearDown, setGearDown] = useState(first.gearDown);
  // Remounts the levers on reset so their graphics match the new state.
  const [controlsKey, setControlsKey] = useState(0);
  const frameCountRef = useRef(0);
  const soundCountRef = useRef(0);
  const [muted, setMuted] = useState(false);
  const { update: updateSound, reset: resetSound, beep } = useGameSound(AIRCRAFT, muted);
  useEffect(() => {
    if (count === null) return;
    beep(count === 0);
    detent(count === 0);
    const t = setTimeout(() => setCount(count === 0 ? null : count - 1), count === 0 ? 800 : 1000);
    return () => clearTimeout(t);
  }, [count, beep]);

  const [hud, setHud] = useState<Hud>(
    () => hudOf(first, first.psi * R2D, 0, { n: first.windN, e: first.windE }, route, { af: autoflight.af }, autoflight.ctx, null, null, 0).hud
  );
  // The PFD's moving parts: the last two steps' values, and what the
  // display shows between them (see useGameLoop).
  const [firstLive] = useState(() => pfdLive(first, first.psi * R2D, { af: autoflight.af }, AIRCRAFT));
  const liveRef = useRef({ prev: firstLive, cur: firstLive });
  const live = useSharedValue<PfdLive>(firstLive);

  const onStickChange = useCallback((v: SidestickValue) => {
    stickRef.current = v;
  }, []);
  const onThrustChange = useCallback((t: number) => {
    thrustRef.current = t;
  }, []);
  const onFlapsChange = useCallback((n: number) => {
    flapsRef.current = n;
  }, []);
  const onSpeedbrakeChange = useCallback((v: number) => {
    speedbrakeRef.current = v;
  }, []);
  const onSpoilersArm = useCallback((armed: boolean) => {
    armedRef.current = armed;
  }, []);
  const onGearChange = useCallback((down: boolean) => {
    gearRef.current = down;
    setGearDown(down);
  }, []);

  // The window's shape (the layout below works from these too).
  const isLandscape = layout.w > layout.h;
  const W = Math.max(0, layout.w - insets.left - insets.right);
  const safeH = Math.max(0, layout.h - insets.top - insets.bottom);
  // iPad (an iOS window at least 600 pt both ways): the same arrangement
  // with a smaller share for the PFD, a taller ECAM strip with its memos
  // and a larger sidestick. Narrow windows (Split View) and other
  // platforms keep the phone layout.
  const tablet = Platform.OS === "ios" && Math.min(W, safeH) >= TABLET_MIN;
  const wideL = isLandscape && !tablet; // phone landscape: LAND_VIEW_SHARE
  // Tilt in phone landscape, unless the stick was chosen; until readings
  // come (a computer's browser has none), the stick.
  const [stickChosen, setStickChosen] = useState(false);
  const tilt = useTilt({ active: wideL && !stickChosen, landscape: true, scale: travelScale, onStick: onStickChange });
  const tiltOn = wideL && !stickChosen && tilt.ready;
  const centreTilt = tilt.centre;
  const onTiltMode = useCallback(() => {
    if (!tilt.ready) tilt.request();
    setStickChosen((v) => !v);
    detent(true);
  }, [tilt]);
  // Landscape kept while tilt flies; free again with the stick or on leaving.
  useEffect(() => {
    lockLandscape(tiltOn);
  }, [tiltOn]);
  useEffect(() => () => lockLandscape(false), []);
  // Neutral at GO.
  useEffect(() => {
    if (count === 0) centreTilt();
  }, [count, centreTilt]);

  useGameLoop(
    useCallback((dt: number) => {
      const air = windAt(start?.wind ?? CALM, weatherRef.current, stateRef.current, dt);
      weatherRef.current = air.state;
      const stick = stickRef.current;
      if (commandsRef.current.length > 0) {
        const pressed = commandsRef.current;
        commandsRef.current = [];
        let next = afRef.current.af;
        for (const c of pressed) next = applyCommand(AIRCRAFT, next, stateRef.current, c, autoflight.ctx);
        afRef.current = { ...afRef.current, af: next };
      }
      const af = autoflightStep(
        AIRCRAFT,
        afRef.current.af,
        stateRef.current,
        { lever: thrustRef.current, stickX: stick.x, stickY: stick.y },
        autoflight.ctx,
        dt
      );
      afRef.current = af;
      const before = stateRef.current;
      const goAround = af.af.phase === "GO AROUND";
      // The easy difficulty: the help's orders for this step.
      let assist: AssistOrder | undefined;
      if (easyRef.current) {
        const help = assistStep(AIRCRAFT, assistRef.current, before, { stickX: stick.x, stickY: stick.y }, { ils: defaultILS, groundElevM: 0, goAround });
        assistRef.current = help.state;
        assist = help.order;
      }
      stateRef.current = step(
        AIRCRAFT,
        stateRef.current,
        {
          stickX: stick.x,
          stickY: stick.y,
          thrust: thrustRef.current,
          flapsLever: flapsRef.current,
          gearDown: gearRef.current,
          speedbrakeLever: speedbrakeRef.current,
          spoilersArmed: armedRef.current,
          ap: af.ap,
          athr: af.athr,
          assist,
        },
        dt,
        { groundElevM: 0, wind: air.air }
      );
      timeRef.current += dt;
      // The wheels meeting the runway, felt: harder landings, stronger.
      gearFeel(before, stateRef.current, dt);
      if (landing) {
        const r = recordStep(recordRef.current, before, stateRef.current, dt, {
          p: AIRCRAFT,
          vappKt: autoflight.ctx.perf.vappKt,
        });
        recordRef.current = r;
        if (reportDue(r) && !reportedRef.current) {
          reportedRef.current = true;
          const rep = landingReport(r);
          if (rep) {
            const best = landingBestStore.get()?.score ?? null;
            const newBest = noteLandingScore(rep.score, rep.grade);
            setReport({ report: rep, best, newBest });
            resetSound(); // the simulation stops: so do its sounds
          }
        }
      }
      if (lowvis) {
        const r = lowVisStep(lvRecordRef.current, before, stateRef.current, dt, {
          p: AIRCRAFT,
          vappKt: autoflight.ctx.perf.vappKt,
          goAround,
        });
        lvRecordRef.current = r;
        if (lowVisDue(r) && !reportedRef.current) {
          reportedRef.current = true;
          const rep = lowVisReport(r, lvWeather);
          noteLowVisResult(lvScenario.id, rep.verdict);
          setLvReport(rep);
          resetSound(); // the simulation stops: so do its sounds
        }
      }
      headingRef.current = unwrapDeg(stateRef.current.psi * R2D, headingRef.current);
      const l = liveRef.current;
      l.prev = l.cur;
      l.cur = pfdLive(stateRef.current, headingRef.current, af, AIRCRAFT);
      overspeedRef.current = overspeedWarning(AIRCRAFT, stateRef.current, overspeedRef.current !== null);
      trendRef.current += (stateRef.current.vDot - trendRef.current) * (1 - Math.exp(-dt / TREND_TAU_S));
      const wk = 1 - Math.exp(-dt / ND_WIND_TAU_S);
      windRef.current = {
        n: windRef.current.n + (stateRef.current.windN - windRef.current.n) * wk,
        e: windRef.current.e + (stateRef.current.windE - windRef.current.e) * wk,
      };
      frameCountRef.current = (frameCountRef.current + 1) % HUD_EVERY_N_FRAMES;
      if (frameCountRef.current === 0) {
        const h = hudOf(
          stateRef.current,
          headingRef.current,
          trendRef.current,
          windRef.current,
          route,
          afRef.current,
          autoflight.ctx,
          overspeedRef.current,
          fmaRef.current,
          timeRef.current
        );
        fmaRef.current = h.memory;
        // The DH flag flashes for its first 9 s (not on the runway).
        const dh = dhFlag(
          stateRef.current.onGround ? undefined : h.hud.pfd.raFt,
          h.hud.pfd.dhFt,
          dhSinceRef.current,
          timeRef.current
        );
        dhSinceRef.current = dh.since;
        h.hud.pfd.dhShow = dh.show;
        setHud(h.hud);
      }
      soundCountRef.current = (soundCountRef.current + 1) % SOUND_EVERY_N_FRAMES;
      if (soundCountRef.current === 0) {
        updateSound(stateRef.current, SOUND_EVERY_N_FRAMES * dt);
      }
    }, [start, autoflight, route, updateSound, landing, lowvis, lvScenario, lvWeather, resetSound]),
    useCallback(
      (alpha: number) => {
        const l = liveRef.current;
        live.set(lerpLive(l.prev, l.cur, alpha));
      },
      [live]
    ),
    flying
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const [startNote, setStartNote] = useState(1); // counts the starts, for the note under the bar
  const onReset = useCallback(() => {
    const s = startState();
    if (landing) {
      recordRef.current = RECORD_INIT;
      reportedRef.current = false;
      setReport(null);
      setCount(3);
    }
    if (lowvis) {
      lvRecordRef.current = LOWVIS_RECORD_INIT;
      reportedRef.current = false;
      setLvReport(null);
      setLvWeather(lowVisWeather(lvScenario)); // the unknown one is drawn again
    }
    assistRef.current = ASSIST_INIT;
    setStartNote((n) => n + 1);
    stateRef.current = s;
    headingRef.current = s.psi * R2D;
    const l = pfdLive(s, headingRef.current, { af: autoflight.af }, AIRCRAFT);
    liveRef.current = { prev: l, cur: l };
    live.set(l); // the loop may be stopped (the landing game's countdown)
    setLastStart(s);
    afRef.current = { af: autoflight.af };
    commandsRef.current = [];
    fmaRef.current = null;
    dhSinceRef.current = null;
    overspeedRef.current = null;
    timeRef.current = 0;
    weatherRef.current = newWeather();
    trendRef.current = 0;
    windRef.current = { n: s.windN, e: s.windE };
    thrustRef.current = s.thrustCmd;
    flapsRef.current = s.flapsLever;
    speedbrakeRef.current = 0;
    armedRef.current = s.spoilersArmed;
    gearRef.current = s.gearDown;
    setGearDown(s.gearDown);
    setControlsKey((k) => k + 1);
    setHud(hudOf(s, headingRef.current, 0, windRef.current, route, afRef.current, autoflight.ctx, null, null, 0).hud);
    resetSound();
    centreTilt();
  }, [startState, landing, lowvis, lvScenario, autoflight, route, resetSound, live, centreTilt]);

  // Back to where the game was opened from; opened by its address (the
  // web), to the Approach tab.
  const onClose = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace(landing || lowvis ? "/home" : "/approach")),
    [router, landing, lowvis]
  );
  const onToggleSound = useCallback(() => setMuted((m) => !m), []);
  // The button waiting for its second tap (CONFIRM_MS).
  const [asking, setAsking] = useState<keyof typeof ASKING | null>(null);
  useEffect(() => {
    if (!asking) return;
    AccessibilityInfo.announceForAccessibility(ASKING[asking]);
    const t = setTimeout(() => setAsking(null), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [asking]);
  const onResetPress = useCallback(() => {
    const s = stateRef.current;
    if (s.onGround || s.crashed || asking === "reset") {
      setAsking(null);
      onReset();
    } else setAsking("reset");
  }, [asking, onReset]);
  const onClosePress = useCallback(() => {
    const s = stateRef.current;
    if (s.onGround || s.crashed || asking === "close") {
      setAsking(null);
      onClose();
    } else setAsking("close");
  }, [asking, onClose]);
  // What this flight is (START_NOTE_MS), at its start and after a reset:
  // shown until the start it was for has had its time.
  const [noteOver, setNoteOver] = useState(0);
  const noteShown = noteOver !== startNote;
  const startText = lowvis ? LOWVIS_NOTE : easy ? EASY_NOTE : null;
  useEffect(() => {
    const t = setTimeout(() => setNoteOver(startNote), START_NOTE_MS);
    return () => clearTimeout(t);
  }, [startNote]);
  // The first-time hints (hints.ts): a moment into the first approaches,
  // how to reach the ND; on the ND the first time, the way back. Each goes
  // after its time.
  const [hint, setHint] = useState<{ to: DisplayPage; forMs: number } | null>(null); // the page it points to
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), hint.forMs);
    return () => clearTimeout(t);
  }, [hint]);
  useEffect(() => {
    if (!swipeHintDue()) return;
    const t = setTimeout(() => {
      if (!swipeHintDue()) return; // the page was turned meanwhile
      noteSwipeHintShown();
      setHint({ to: "ND", forMs: HINT_FOR_MS });
    }, HINT_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  // The way the pages slide is set a frame before the page turns, so the
  // page leaving has it too.
  const turnPage = useCallback((to: DisplayPage, dir: "left" | "right") => {
    setSlide(dir);
    requestAnimationFrame(() => setDisplay(to));
    const first = noteSwiped(); // the first page turn ever
    setHint(to === "ND" && first ? { to: "PFD", forMs: HINT_BACK_FOR_MS } : null);
  }, []);
  const onPickPage = useCallback(
    (p: DisplayPage) => {
      if (p !== display) turnPage(p, p === "ND" ? "left" : "right");
    },
    [display, turnPage]
  );
  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-20, 20])
        .failOffsetY([-25, 25])
        .onEnd((e) => {
          if (Math.abs(e.translationX) < SWIPE_PX && Math.abs(e.velocityX) < SWIPE_SPEED) return;
          turnPage(display === "PFD" ? "ND" : "PFD", e.translationX < 0 ? "left" : "right");
        }),
    [display, turnPage]
  );

  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setLayout({ w: width, h: height });
  };

  // Phone portrait: see PHONE_PFD_SHARE. iPad portrait: the PFD on the top
  // of the screen; below it, on the left, the ECAM strip over the speedbrake
  // and the thrust quadrant; on the right, the flaps and gear levers over
  // the sidestick. Landscape: a square PFD in the middle, the same two
  // groups either side.
  // Landscape keeps clear of the safe area all round. Portrait keeps clear
  // of its sides only and runs to the top and bottom edges of the screen
  // (see WINDSHIELD_SHARE): `top` and `bottom` are the insets it runs into.
  const top = isLandscape ? 0 : insets.top;
  const bottom = isLandscape ? 0 : insets.bottom;
  const barH = isLandscape && tablet ? 0 : tablet ? BAR_H_TABLET : BAR_H;
  // The height the instruments and the controls are sized for: the safe
  // area's, less the bar.
  const H = safeH - barH;
  // Phone landscape (LAND_VIEW_SHARE): the PFD a square of lS laid out,
  // the part of it above the ECAM strip shown, the two standing on the
  // bottom of the safe area; the windshield down to the glareshield's
  // edge, PFD_SILL over the PFD. The controls start at the foot of the
  // edge's fall.
  const lBottom = layout.h - insets.bottom;
  const lStripH = Math.round(clamp(layout.h * 0.12, 44, 56));
  const lShown = PHONE_PFD_SHARE / PFD_SHARE;
  const lViewTop = insets.top + BAR_H + Math.round(layout.h * LAND_VIEW_SHARE);
  const lS = Math.max(
    0,
    Math.floor(Math.min((lBottom - lStripH - lViewTop) / (lShown - PFD_SILL.y / 1000), W * LAND_PFD_CAP))
  );
  const lPfdH = Math.round(lS * lShown);
  const lY0 = lBottom - lStripH - lPfdH; // the PFD's top
  const lX0 = Math.round(insets.left + (W - lS) / 2);
  const lCtop = Math.round(lY0 + (PFD_SILL.bottom * lS) / 1000);
  const lCH = lBottom - lCtop;
  const lSideW = Math.floor((W - lS) / 2);
  const lColW = Math.floor((lSideW - PAD) / 3);
  const lThrW = lSideW - LAND_TILT_W - 2 * PAD;
  // Landscape and wide enough: the PFD and the ND side by side, each a
  // square of `sideD` between the two groups of controls.
  const sideD = Math.floor(Math.min(H, (W * (1 - SIDE_GROUPS_MIN)) / 2));
  const sideBySide = isLandscape && tablet && sideD >= SIDE_BY_SIDE_MIN;
  const pfdW = wideL ? lS : isLandscape ? (sideBySide ? sideD : Math.min(H, W * (tablet ? TABLET_PFD_SHARE_W : 0.6))) : W;
  const centreW = sideBySide ? 2 * sideD : pfdW;
  const phone = !isLandscape && !tablet;
  // The PFD's share before the windshield takes its part of it.
  const baseH = isLandscape
    ? sideBySide
      ? sideD
      : H
    : Math.round(tablet ? Math.min(W, H * TABLET_PFD_SHARE) : H * (phone ? PHONE_PFD_SHARE : PFD_SHARE));
  const winH = isLandscape
    ? Math.round(sideBySide ? Math.min(H - sideD, centreW / 3) : H * WINDSHIELD_LANDSCAPE)
    : Math.round(baseH * WINDSHIELD_SHARE);
  const pfdH = wideL ? lPfdH : isLandscape && sideBySide ? sideD : baseH - winH;
  const ctrlH = isLandscape ? H : H - baseH;
  const leftW = Math.round(isLandscape ? (W - centreW) * 0.6 : W * 0.53);
  const rightW = (isLandscape ? W - centreW : W) - leftW;
  const stripH = Math.round(clamp(ctrlH * (isLandscape ? 0.24 : 0.2), 56, tablet ? 150 : 88));
  const sbW = Math.round(leftW * 0.37);
  const thrW = leftW - sbW;
  // iPad landscape: the levers as tall as their width allows, the column
  // centred in the height.
  const pedH =
    tablet && isLandscape
      ? Math.min(ctrlH - stripH, Math.round(Math.max(thrustLeverHeight(thrW), speedbrakeLeverHeight(sbW))))
      : ctrlH - stripH;
  // The top row is as tall as the gear column (the L/G placard with the
  // LDG GEAR lights tucked under it); the rest is the sidestick's.
  const flapsW = Math.round(rightW * 0.57);
  const gearW = rightW - flapsW;
  const placardH = gearPlacardHeight(gearW) + CAPTION_H;
  const lightsH = gearLightsHeight(gearW - 2 * PAD);
  const topH = Math.round(placardH + LIGHTS_GAP + lightsH);
  const stickZoneH = ctrlH - topH;
  const stickSize = Math.max(80, Math.min(rightW - 2 * PAD, stickZoneH - 2 * PAD));

  const bandH = Math.round(H * PFD_SHARE) - baseH;
  const phoneCtrlH = H - baseH - bandH;
  const phoneThrW = Math.round(W * PHONE_THRUST_W);
  const phoneRightW = W - phoneThrW;
  const colW = Math.floor(phoneRightW / 3);
  const leversH = Math.round(phoneCtrlH * PHONE_LEVERS_H);
  const panelW = phoneRightW - 2 * STICK_MARGIN;
  const panelH = phoneCtrlH - leversH - 2 * STICK_MARGIN;


  // Portrait: the view above the displays' box, which sits lower by the
  // home indicator's inset less its reserve; and the glareshield's edge
  // across the top of the box (PFD_SILL), in the screen's points from its
  // top left. The canvas reaches down to the edge's deepest point.
  const reserve = Math.min(bottom, HOME_RESERVE);
  const viewH = top + barH + winH + bottom - reserve;
  const frame = pfdFrame(pfdW, pfdH, phone ? pfdH + bandH : wideL ? lS : undefined);
  // The displays' box: its top and left on the screen.
  const boxTop = wideL ? lY0 : viewH;
  const boxLeft = wideL ? lX0 : 0;
  const viewW = wideL ? layout.w : W; // the windshield's canvas
  const sillY = boxTop + PFD_SILL.y * frame.k;
  const sillX0 = boxLeft + frame.left + PFD_SILL.x0 * frame.k;
  const sillX1 = boxLeft + frame.left + PFD_SILL.x1 * frame.k;
  const sillDrop = (PFD_SILL.bottom - PFD_SILL.y) * frame.k;
  const sill = useMemo<Sill>(
    () => ({ y: sillY, x0: sillX0, x1: sillX1, slope: PFD_SILL.slope, drop: sillDrop }),
    [sillY, sillX0, sillX1, sillDrop]
  );
  const viewCanvasH = Math.ceil(sillY + sillDepth(viewW, sill));

  const left = (
    <View style={{ width: leftW, height: ctrlH, justifyContent: tablet ? "center" : "flex-start" }}>
      <View style={styles.bezel}>
        <EcamStrip width={leftW - 2 * BEZEL} height={stripH - 2 * BEZEL} data={hud.panel} memos={isLandscape || tablet} />
      </View>
      <View style={styles.row}>
        <SpeedbrakeLever
          key={`sb${controlsKey}`}
          width={sbW}
          height={pedH}
          onChange={onSpeedbrakeChange}
          onArm={onSpoilersArm}
          armed={lastStart.spoilersArmed}
          caption
        />
        <ThrustLever
          key={`thr${controlsKey}`}
          width={thrW}
          height={pedH}
          leverCl={AIRCRAFT.leverCl}
          leverMct={AIRCRAFT.leverMct}
          onChange={onThrustChange}
          initial={lastStart.thrustCmd}
        />
      </View>
    </View>
  );
  const right = (
    <View style={{ width: rightW, height: ctrlH }}>
      <View style={styles.row}>
        <FlapsLever
          key={`fl${controlsKey}`}
          width={flapsW}
          height={topH}
          onChange={onFlapsChange}
          initial={lastStart.flapsLever}
          caption
        />
        <View style={{ width: gearW, height: topH }}>
          <GearLever
            width={gearW}
            height={placardH}
            down={gearDown}
            warning={hud.panel.gearNotDown}
            onChange={onGearChange}
            caption
          />
          <View style={styles.lights}>
            <GearLights width={gearW - 2 * PAD} gearPos={hud.panel.gearPos} />
          </View>
        </View>
      </View>
      <Sidestick
        size={stickSize}
        travelScale={travelScale}
        zoneWidth={rightW}
        zoneHeight={stickZoneH}
        onChange={onStickChange}
        knobMax={tablet ? 140 : undefined}
      />
    </View>
  );
  // Portrait: the buttons in the top bar. Landscape: in the FMA's approach
  // capability column (blank in the game; the last one shows the FDs and
  // the A/THR), sized as for the narrower last column, 16.3% of the PFD's
  // design width.
  const btn = barH > 0 ? (tablet ? BAR_BUTTON_TABLET : BAR_BUTTON) : clamp((0.163 * Math.min(pfdW, pfdH) - 15) / 2, 20, 28);
  const buttons = useMemo(
    () => (
      <GameButtons
        size={btn}
        muted={muted}
        onReset={onResetPress}
        onClose={onClosePress}
        onToggleSound={onToggleSound}
        asking={asking}
        onSky={barH > 0}
      />
    ),
    [btn, muted, onResetPress, onClosePress, onToggleSound, asking, barH]
  );
  const dots = sideBySide ? null : <PageDots page={display} onPick={onPickPage} hit={barH > 0 ? btn : undefined} />;
  // Landscape: the buttons and the dots in the PFD's corner, or under the ND.
  const corner = (
    <View style={styles.corner}>
      {buttons}
      {dots}
    </View>
  );
  // In the low visibility training the RVR takes the wind's place (calm),
  // unless the weather is the one not told.
  const barWind = lowvis ? (lvScenario.weather ? `RVR ${lvWeather.visibilityM}` : "RVR ---") : windText(start?.wind ?? CALM);
  const barWindLabel = lowvis ? (lvScenario.weather ? `RVR ${lvWeather.visibilityM} metres` : "RVR not known") : `wind ${barWind}`;
  // The dots at the screen's centre, between two sides of equal width; on a
  // narrow phone the text is a point smaller, so the longest wind
  // ("360/25G40") fits its side with room to spare.
  const barFont = W < BAR_NARROW ? 12 : 13;
  const bar = (
    <View style={[styles.bar, { height: barH }]}>
      <View style={styles.barSide}>
        <BarCapsule height={btn} style={styles.barTitle}>
          <View accessible accessibilityRole="text" accessibilityLabel={`ILS runway ${RUNWAY_ID}, ${barWindLabel}`} style={styles.barTitleRow}>
            <Text style={[styles.barText, styles.barRunway, { fontSize: barFont }]} numberOfLines={1}>
              ILS {RUNWAY_ID}
            </Text>
            <Text style={[styles.barText, { fontSize: barFont }]} numberOfLines={1}>
              {barWind}
            </Text>
          </View>
        </BarCapsule>
      </View>
      {dots && <BarCapsule height={btn}>{dots}</BarCapsule>}
      <View style={[styles.barSide, styles.barEnd]}>{buttons}</View>
    </View>
  );
  // What shows under the bar: the button asking for its second tap, or
  // the first-time hint.
  const notice = asking ? (
    <Notice key={asking} text={ASKING[asking]} />
  ) : startText && noteShown && !lvReport && !report ? (
    <Notice key={`start${startNote}`} text={startText} />
  ) : hint !== null && hint.to !== display && !sideBySide ? (
    <SwipeHint key={hint.to} to={hint.to} />
  ) : null;
  const phonePedestal = (
    <>
      <View style={[styles.band, { height: bandH }]}>
        <EcamStrip width={W - 2 * BEZEL} height={bandH - 2 * BEZEL} data={hud.panel} gearLights />
      </View>
      <View style={[styles.row, styles.pedestal, styles.divider]}>
        <View style={{ width: phoneThrW, padding: PAD }}>
          <ThrustLever
            key={`thr${controlsKey}`}
            width={phoneThrW - 2 * PAD}
            height={Math.round(phoneCtrlH * PHONE_THRUST_H)}
            leverCl={AIRCRAFT.leverCl}
            leverMct={AIRCRAFT.leverMct}
            onChange={onThrustChange}
            initial={lastStart.thrustCmd}
            stretch
          />
        </View>
        <View style={{ width: phoneRightW }}>
          <View style={{ margin: STICK_MARGIN }}>
            <Sidestick
              size={Math.max(80, Math.min(panelW, panelH))}
              travelScale={travelScale}
              zoneWidth={panelW}
              zoneHeight={panelH}
              onChange={onStickChange}
              panel
            />
          </View>
          <View style={[styles.row, { height: leversH, paddingBottom: PAD }]}>
            <SpeedbrakeLever
              key={`sb${controlsKey}`}
              width={colW}
              height={leversH - PAD}
              onChange={onSpeedbrakeChange}
              onArm={onSpoilersArm}
              armed={lastStart.spoilersArmed}
              caption
            />
            <FlapsLever
              key={`fl${controlsKey}`}
              width={colW}
              height={leversH - PAD}
              onChange={onFlapsChange}
              initial={lastStart.flapsLever}
              caption
            />
            <GearLever
              width={colW}
              height={Math.min(leversH - PAD, gearPlacardHeight(colW) + CAPTION_H)}
              down={gearDown}
              warning={hud.panel.gearNotDown}
              onChange={onGearChange}
              caption
            />
          </View>
        </View>
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
    </>
  );
  const pfdView = (
    <PFD
      width={pfdW}
      height={pfdH}
      layoutHeight={phone ? pfdH + bandH : undefined}
      data={hud.pfd}
      ls={lsOn}
      live={live}
      leverMct={AIRCRAFT.leverMct}
      corner={barH > 0 ? undefined : sideBySide ? buttons : corner}
      compactFma={!isLandscape || wideL}
    />
  );
  // The ND in the PFD's box, its EFIS knobs under it; in landscape with no
  // room for both, the buttons between the knobs.
  // The EFIS panel: room for its knobs at a size to turn (decided 15 Nov
  // 2026, with the aircraft's knobs and the FD and LS pushbuttons).
  const efisH = Math.round(clamp(pfdH * 0.2, 70, 92));
  // Portrait: the ND starts below the level part of the glareshield's edge,
  // and lower still where its top lines of text would be under the edge's
  // fall either side (an iPad, where the ND is wider than that level part).
  let ndTop = 0;
  if (!isLandscape || wideL) {
    ndTop = Math.ceil(sillY - boxTop) + 3;
    const kNd = Math.min(pfdW / 1000, (pfdH - efisH - ndTop) / 820);
    const text = (pfdW - 1000 * kNd) / 2 + ND_TEXT_INSET * kNd;
    ndTop += Math.ceil(Math.max(sillFall(boxLeft + text, sill), sillFall(boxLeft + pfdW - text, sill)));
  }
  const ndView = (
    <View style={{ width: pfdW, height: pfdH, paddingTop: ndTop }}>
      <GameNavDisplay
        width={pfdW}
        height={pfdH - efisH - ndTop}
        mode={ndMode}
        rangeNm={ndRange}
        live={live}
        data={hud.nd}
        route={route}
      />
      <EfisPanel
        height={efisH}
        modes={ND_MODES}
        mode={ndMode}
        modeLabel={(m) => ND_MODE_NAME[m]}
        onMode={setNdMode}
        ranges={ND_RANGES}
        rangeNm={ndRange}
        onRange={setNdRange}
        fdOn={hud.fdOn}
        onFd={onFd}
        lsOn={lsOn}
        onLs={onLs}
      >
        {barH === 0 && !sideBySide ? corner : null}
      </EfisPanel>
    </View>
  );
  const windshield = (width: number, height: number, inset = 0) => (
    <View style={{ width, height, overflow: "hidden", backgroundColor: COLORS.black }}>
      <OutsideView width={width} height={height} live={live} weather={outsideWeather} topInset={inset} />
    </View>
  );
  // Side by side: the windshield over two squares, in the middle of the
  // height.
  const pfd = sideBySide ? (
    <View style={[styles.sideBySide, { width: centreW, height: H }]}>
      {windshield(centreW, winH)}
      <View style={styles.row}>
        {pfdView}
        {ndView}
      </View>
      <View pointerEvents="none" style={[styles.notice, { top: (H - winH - sideD) / 2 + NOTICE_GAP }]}>
        {notice}
      </View>
    </View>
  ) : (
    <GestureDetector gesture={swipe}>
      <View style={{ width: pfdW, height: pfdH, overflow: "hidden", backgroundColor: COLORS.black }}>
        <Animated.View
          key={display}
          entering={(slide === "left" ? SlideInRight : SlideInLeft).duration(SLIDE_MS)}
          exiting={(slide === "left" ? SlideOutLeft : SlideOutRight).duration(SLIDE_MS)}
          style={styles.page}
        >
          {display === "ND" ? ndView : pfdView}
        </Animated.View>
      </View>
    </GestureDetector>
  );

  // Portrait: the windshield from the top of the screen, lying over the top
  // of the displays' box down to the glareshield's edge (it takes no
  // touches: the swipe is the display's); the bar over its sky, under the
  // status bar's place.
  const view = (
    <View pointerEvents="none" style={[styles.view, { height: viewCanvasH }]}>
      <OutsideView width={viewW} height={viewCanvasH} live={live} weather={outsideWeather} topInset={insets.top + barH} sill={sill} />
    </View>
  );
  const barOver = (
    <View
      pointerEvents="box-none"
      style={[styles.barOver, BAR_SHADE, { paddingTop: insets.top, paddingLeft: wideL ? insets.left : 0, paddingRight: wideL ? insets.right : 0 }]}
    >
      {bar}
    </View>
  );

  // Phone landscape: the PFD and the ECAM strip in the middle, the controls
  // either side under the windshield, the windshield and its bar over all.
  const landscape = (
    <View style={styles.fill}>
      <View style={[styles.plate, styles.divider, { top: lCtop }]}>
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
      <View style={[styles.at, { left: lX0, top: lY0 }]}>
        {pfd}
        <View style={[styles.band, { height: lStripH }]}>
          <EcamStrip width={lS - 2 * BEZEL} height={lStripH - 2 * BEZEL} data={hud.panel} gearLights memos={false} />
        </View>
      </View>
      <View style={[styles.at, styles.row, { left: insets.left, top: lCtop, width: lSideW, height: lCH }]}>
        <View style={{ width: lThrW + 2 * PAD, padding: PAD }}>
          <ThrustLever
            key={`thr${controlsKey}`}
            width={lThrW}
            height={lCH - 2 * PAD}
            leverCl={AIRCRAFT.leverCl}
            leverMct={AIRCRAFT.leverMct}
            onChange={onThrustChange}
            initial={lastStart.thrustCmd}
            stretch
          />
        </View>
        <TiltPanel width={LAND_TILT_W} tilt={tiltOn} stick={tilt.stick} onMode={onTiltMode} onCentre={centreTilt} />
      </View>
      <View style={[styles.at, styles.row, { left: lX0 + lS + PAD, top: lCtop + PAD, width: lSideW - PAD, height: lCH - PAD }]}>
        <SpeedbrakeLever
          key={`sb${controlsKey}`}
          width={lColW}
          height={lCH - PAD}
          onChange={onSpeedbrakeChange}
          onArm={onSpoilersArm}
          armed={lastStart.spoilersArmed}
          caption
        />
        <FlapsLever
          key={`fl${controlsKey}`}
          width={lColW}
          height={lCH - PAD}
          onChange={onFlapsChange}
          initial={lastStart.flapsLever}
          caption
        />
        <GearLever
          width={lColW}
          height={Math.min(lCH - PAD, gearPlacardHeight(lColW) + CAPTION_H)}
          down={gearDown}
          warning={hud.panel.gearNotDown}
          onChange={onGearChange}
          caption
        />
      </View>
      {view}
      {barOver}
      {/* With the stick instead of tilt: its panel over the windshield's
          right side, above the levers. */}
      {!tiltOn && (
        <View
          style={[
            styles.at,
            {
              left: lX0 + lS + LAND_GAP,
              top: insets.top + BAR_H + LAND_GAP,
              width: layout.w - insets.right - LAND_GAP - (lX0 + lS + LAND_GAP),
              height: lCtop - LAND_GAP - (insets.top + BAR_H + LAND_GAP),
            },
          ]}
        >
          <Sidestick
            size={Math.max(80, Math.min(lSideW, lCtop - insets.top - BAR_H) - 2 * LAND_GAP)}
            travelScale={travelScale}
            zoneWidth={layout.w - insets.right - 2 * LAND_GAP - (lX0 + lS)}
            zoneHeight={lCtop - 2 * LAND_GAP - (insets.top + BAR_H)}
            onChange={onStickChange}
            panel
          />
        </View>
      )}
      <View pointerEvents="none" style={[styles.notice, { top: insets.top + BAR_H + NOTICE_GAP }]}>
        {notice}
      </View>
    </View>
  );

  // The status bar is hidden by the route (app/flightgame/_layout.tsx).
  return (
    <View style={styles.safe} onLayout={onRootLayout}>
      <View
        style={[
          styles.root,
          NO_BROWSER_GESTURES,
          {
            paddingLeft: wideL ? 0 : insets.left,
            paddingRight: wideL ? 0 : insets.right,
            paddingTop: isLandscape && !wideL ? insets.top : 0,
            paddingBottom: isLandscape && !wideL ? insets.bottom : 0,
          },
        ]}
      >
        {W > 0 &&
          (wideL ? (
            landscape
          ) : isLandscape ? (
            <View style={[styles.row, styles.pedestal]}>
              {left}
              {sideBySide ? (
                pfd
              ) : (
                <View style={{ width: centreW, height: H, backgroundColor: COLORS.black }}>
                  {windshield(centreW, winH)}
                  {pfd}
                  <View pointerEvents="none" style={[styles.notice, { top: NOTICE_GAP }]}>
                    {notice}
                  </View>
                </View>
              )}
              {right}
            </View>
          ) : (
            // The pedestal takes the rest of the height: the home
            // indicator's reserve is plate.
            <View style={styles.column}>
              <View style={{ height: viewH }} />
              {pfd}
              {phone ? (
                phonePedestal
              ) : (
                <View style={[styles.row, styles.pedestal, styles.divider]}>
                  {left}
                  {right}
                  <View pointerEvents="none" style={[styles.shade, SHADE]} />
                </View>
              )}
              {view}
              {barOver}
              <View pointerEvents="none" style={[styles.notice, { top: top + barH + NOTICE_GAP }]}>
                {notice}
              </View>
            </View>
          ))}
        {/* In portrait over the windshield, between the bar and the
            glareshield, so the instruments stay in view. */}
        {landing && count !== null && (
          <Countdown count={count} centreY={isLandscape && !wideL ? undefined : (insets.top + barH + sillY) / 2} />
        )}
        {landing && report && (
          <ReportCard report={report.report} best={report.best} newBest={report.newBest} onAgain={onReset} onExit={onClose} />
        )}
        {lowvis && lvReport && <LowVisDebrief report={lvReport} onAgain={onReset} onExit={onClose} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  root: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  row: {
    flexDirection: "row",
  },
  column: {
    flex: 1,
    flexDirection: "column",
  },
  fill: {
    flex: 1,
  },
  at: {
    position: "absolute",
  },
  plate: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: POSTER_PLATE,
  },
  sideBySide: {
    justifyContent: "center",
    backgroundColor: COLORS.black,
  },
  view: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  barOver: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  page: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  corner: {
    alignItems: "center",
    gap: 2,
  },
  pedestal: {
    flex: 1,
    backgroundColor: POSTER_PLATE,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#2a3138",
  },
  bezel: {
    padding: BEZEL,
  },
  band: {
    padding: BEZEL,
    backgroundColor: COLORS.black,
  },
  shade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 10,
  },
  lights: {
    marginTop: LIGHTS_GAP,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  barSide: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  barEnd: {
    justifyContent: "flex-end",
  },
  barTitle: {
    flexShrink: 1,
    marginLeft: 5, // as the buttons' edge is from the right
    paddingHorizontal: 9,
  },
  barTitleRow: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  barText: {
    flexShrink: 1,
    color: UI.text,
    fontFamily: PFD_FONT,
  },
  barRunway: {
    flexShrink: 0, // the wind gives way first
    color: COLORS.cyan,
  },
  notice: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
});
