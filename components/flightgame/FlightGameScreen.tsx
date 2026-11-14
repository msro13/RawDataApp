import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  LayoutChangeEvent,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight, useSharedValue } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { CAPTION_H } from "@/components/flightgame/controls/Caption";
import FlapsLever from "@/components/flightgame/controls/FlapsLever";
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
import { parseVisibility, visibilityPreset } from "@/components/flightgame/setup/weather";
import { lerpLive, unwrapDeg, type PfdLive } from "@/components/flightgame/pfd/live";
import PFD, { type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { gearFeel } from "@/components/flightgame/haptics";
import { autoflightData, dhFlag, pfdData, pfdLive, type FmaMemory } from "@/components/flightgame/pfd/pfdData";
import { useGameSound } from "@/components/flightgame/sound/useGameSound";
import { COLORS, PFD_FONT, UI } from "@/components/flightgame/theme";
import { step } from "@/sim/aircraft/integrator";
import { groundSpeed } from "@/sim/aircraft/kinematics";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { overspeedWarning, type OverspeedLimit } from "@/sim/aircraft/warnings";
import { autoflightStep, type AutoflightContext, type AutoflightOutput } from "@/sim/autoflight/autoflight";
import { flightGameStart, gameAutoflight, gameStartPlan, type GameStart } from "@/sim/headless/scenarios";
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

type Hud = { pfd: PFDData; panel: PanelData; nd: NdData };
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
// thrust quadrant full height on the left; on the right the speedbrake,
// flaps and gear levers in a row over a wide sidestick panel.
const PHONE_PFD_SHARE = 0.515;
const PHONE_THRUST_W = 0.31; // of the width
const PHONE_THRUST_H = 0.92; // of the pedestal height, stretched to it
const PHONE_LEVERS_H = 0.45; // the lever row, of the pedestal height
const STICK_MARGIN = 12;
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
// aircraft. In landscape, where height is short, the buttons stay in the
// FMA's blank approach capability column.
const BAR_H = 40;
const BAR_H_TABLET = 48;
const BAR_BUTTON = 30;
const BAR_BUTTON_TABLET = 36;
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
// over the PFD, which gives it a fifth of its height): in portrait the top
// bar is drawn over its sky; in landscape it takes this share of the
// centre's height; side by side, the room above the two displays, at most
// a third of their width.
const WINDSHIELD_SHARE = 0.2;
const WINDSHIELD_LANDSCAPE = 0.24;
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

type StartParams = { dist?: string; angle?: string; side?: string; wind?: string; turb?: string; vis?: string; sens?: string };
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

// Each approach its own gusts and turbulence.
const newWeather = (): WindState => windInit(Math.floor(Math.random() * 2 ** 32));

export default function FlightGameScreen() {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 });

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  // The start chosen on the setup screen; without one, level at 3,000 ft on
  // the localizer, clean (headless twin: a320-game-approach). Ground
  // spoilers armed and autobrake LO either way.
  const { dist, angle, side, wind, turb, vis, sens } = useLocalSearchParams<StartParams>();
  // The cloud base and the visibility the windshield shows.
  const outsideWeather = useMemo(() => {
    const p = visibilityPreset(parseVisibility(vis));
    return { cloudBaseFt: p.cloudBaseFt, visibilityM: p.visibilityM };
  }, [vis]);
  const start = useMemo(() => parseStart({ dist, angle, side, wind, turb }), [dist, angle, side, wind, turb]);
  const travelScale = TRAVEL_SCALE[parseSensitivity(sens)];
  const [first] = useState(() => flightGameStart(start));
  // The state the levers were set up for, at the start and on reset.
  const [lastStart, setLastStart] = useState(first);
  const stateRef = useRef<AircraftState>(first);
  const headingRef = useRef(first.psi * R2D); // unwrapped
  // The autoflight: a raw-data approach until TOGA starts a go-around.
  const autoflight = useMemo(() => gameAutoflight(start), [start]);
  const afRef = useRef<AutoflightOutput>({ af: autoflight.af });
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
  const { update: updateSound, reset: resetSound } = useGameSound(AIRCRAFT, muted);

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

  useGameLoop(
    useCallback((dt: number) => {
      const air = windAt(start?.wind ?? CALM, weatherRef.current, stateRef.current, dt);
      weatherRef.current = air.state;
      const stick = stickRef.current;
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
        },
        dt,
        { groundElevM: 0, wind: air.air }
      );
      timeRef.current += dt;
      // The wheels meeting the runway, felt: harder landings, stronger.
      gearFeel(before, stateRef.current, dt);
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
    }, [start, autoflight, route, updateSound]),
    useCallback(
      (alpha: number) => {
        const l = liveRef.current;
        live.set(lerpLive(l.prev, l.cur, alpha));
      },
      [live]
    )
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const onReset = useCallback(() => {
    const s = flightGameStart(start);
    stateRef.current = s;
    headingRef.current = s.psi * R2D;
    const l = pfdLive(s, headingRef.current, { af: autoflight.af }, AIRCRAFT);
    liveRef.current = { prev: l, cur: l };
    setLastStart(s);
    afRef.current = { af: autoflight.af };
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
  }, [start, autoflight, route, resetSound]);

  const onClose = useCallback(() => router.back(), [router]);
  const onToggleSound = useCallback(() => setMuted((m) => !m), []);
  // The way the pages slide is set a frame before the page turns, so the
  // page leaving has it too.
  const turnPage = useCallback((to: DisplayPage, dir: "left" | "right") => {
    setSlide(dir);
    requestAnimationFrame(() => setDisplay(to));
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
  const W = layout.w;
  const isLandscape = W > layout.h;
  // iPad (an iOS window at least 600 pt both ways): the same arrangement
  // with a smaller share for the PFD, a taller ECAM strip with its memos
  // and a larger sidestick. Narrow windows (Split View) and other
  // platforms keep the phone layout.
  const tablet = Platform.OS === "ios" && Math.min(W, layout.h) >= TABLET_MIN;
  const barH = isLandscape ? 0 : tablet ? BAR_H_TABLET : BAR_H;
  const H = layout.h - barH;
  // Landscape and wide enough: the PFD and the ND side by side, each a
  // square of `sideD` between the two groups of controls.
  const sideD = Math.floor(Math.min(H, (W * (1 - SIDE_GROUPS_MIN)) / 2));
  const sideBySide = isLandscape && sideD >= SIDE_BY_SIDE_MIN;
  const pfdW = isLandscape ? (sideBySide ? sideD : Math.min(H, W * (tablet ? TABLET_PFD_SHARE_W : 0.6))) : W;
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
  const pfdH = isLandscape && sideBySide ? sideD : baseH - winH;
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
    () => <GameButtons size={btn} muted={muted} onReset={onReset} onClose={onClose} onToggleSound={onToggleSound} />,
    [btn, muted, onReset, onClose, onToggleSound]
  );
  const dots = sideBySide ? null : <PageDots page={display} onPick={onPickPage} />;
  // Landscape: the buttons and the dots in the PFD's corner, or under the ND.
  const corner = (
    <View style={styles.corner}>
      {buttons}
      {dots}
    </View>
  );
  const bar = (
    <View style={[styles.bar, BAR_SHADE, { height: barH }]}>
      <Text style={styles.barTitle} numberOfLines={1}>
        <Text style={styles.barRunway}>ILS {RUNWAY_ID}</Text>
        {"   "}
        {windText(start?.wind ?? CALM)}
      </Text>
      <View pointerEvents="box-none" style={styles.barDots}>
        {dots}
      </View>
      {buttons}
    </View>
  );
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
          <View style={[styles.row, { height: leversH, paddingTop: PAD }]}>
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
      live={live}
      leverMct={AIRCRAFT.leverMct}
      corner={barH > 0 ? undefined : sideBySide ? buttons : corner}
    />
  );
  // The ND in the PFD's box, its EFIS knobs under it; in landscape with no
  // room for both, the buttons between the knobs.
  const efisH = Math.round(clamp(pfdH * 0.17, 60, 80));
  const ndView = (
    <View style={{ width: pfdW, height: pfdH }}>
      <GameNavDisplay
        width={pfdW}
        height={pfdH - efisH}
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

  // Portrait: the windshield, the bar over its sky.
  const topOfScreen = (
    <View style={{ width: W, height: barH + winH }}>
      {windshield(W, barH + winH, barH)}
      <View style={styles.barOver}>{bar}</View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={[styles.root, NO_BROWSER_GESTURES]} onLayout={onRootLayout}>
        {W > 0 &&
          (isLandscape ? (
            <View style={[styles.row, styles.pedestal]}>
              {left}
              {sideBySide ? (
                pfd
              ) : (
                <View style={{ width: centreW, height: H, backgroundColor: COLORS.black }}>
                  {windshield(centreW, winH)}
                  {pfd}
                </View>
              )}
              {right}
            </View>
          ) : phone ? (
            <View style={styles.column}>
              {topOfScreen}
              {pfd}
              {phonePedestal}
            </View>
          ) : (
            <View style={styles.column}>
              {topOfScreen}
              {pfd}
              <View style={[styles.row, styles.pedestal, styles.divider]}>
                {left}
                {right}
                <View pointerEvents="none" style={[styles.shade, SHADE]} />
              </View>
            </View>
          ))}
      </View>
    </SafeAreaView>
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
  sideBySide: {
    justifyContent: "center",
    backgroundColor: COLORS.black,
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
  barDots: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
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
    justifyContent: "space-between",
    paddingLeft: 12,
    paddingRight: 4,
  },
  barTitle: {
    flexShrink: 1,
    color: UI.barText,
    fontFamily: PFD_FONT,
    fontSize: 13,
  },
  barRunway: {
    color: COLORS.cyan,
  },
});
