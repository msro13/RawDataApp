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
import Constants from "expo-constants";
import { useLocalSearchParams, useRouter } from "expo-router";

import FlapsLever from "@/components/flightgame/controls/FlapsLever";
import type { LeverHandle } from "@/components/flightgame/controls/LeverHandle";
import GameButtons from "@/components/flightgame/GameButtons";
import GearLever, {
  GearLights,
  gearLightsHeight,
  gearPlacardHeight,
} from "@/components/flightgame/controls/GearLever";
import { POSTER_PLATE } from "@/components/flightgame/controls/PosterPart";
import Sidestick, {
  type SidestickHandle,
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever, { speedbrakeLeverHeight } from "@/components/flightgame/controls/SpeedbrakeLever";
import ThrustLever, { thrustLeverHeight } from "@/components/flightgame/controls/ThrustLever";
import { fromModel, toModel } from "@/components/flightgame/controls/thrustScale";
import { EcamStrip, panelData, type PanelData } from "@/components/flightgame/Ecam";
import {
  PAD_MEMORY,
  padStep,
  SPEEDBRAKE_ARM,
  type PadControls,
  type PadMemory,
} from "@/components/flightgame/gamepad/padControls";
import PFD, { type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { autoflightData, pfdData, type FmaMemory } from "@/components/flightgame/pfd/pfdData";
import { useGameSound } from "@/components/flightgame/sound/useGameSound";
import { gamepadName, readGamepad, setGamepadActive } from "@/modules/gamepad";
import { step } from "@/sim/aircraft/integrator";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { overspeedWarning, type OverspeedLimit } from "@/sim/aircraft/warnings";
import { autoflightStep, type AutoflightContext, type AutoflightOutput } from "@/sim/autoflight/autoflight";
import { flightGameStart, gameAutoflight, type GameStart } from "@/sim/headless/scenarios";
import { CALM, parseWindText, windAt, windInit, type Turbulence, type WindState } from "@/sim/world/wind";

// The free-flight game flies the A320 of the training session: slats and
// flaps, gear, speedbrakes, reversers and autobrake.
const AIRCRAFT = A320CEO_CFM56;

const HUD_EVERY_N_FRAMES = 6; // ~10 Hz UI refresh on a 60 Hz physics loop
const SOUND_EVERY_N_FRAMES = 3; // 20 Hz sound updates
// The speed trend arrow shows the airspeed's rate smoothed over about this
// long, so it does not flick with every gust (estimate).
const TREND_TAU_S = 1.5;
const CODE_VERSION =
  (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";

type Hud = { pfd: PFDData; panel: PanelData };
// What the displays show at time t (s); returns the FMA's memory of its
// modes too (a new one is boxed for 10 s).
function hudOf(
  s: AircraftState,
  accelMs2: number,
  af: AutoflightOutput,
  ctx: AutoflightContext,
  overspeed: OverspeedLimit | null,
  memory: FmaMemory | null,
  t: number
): { hud: Hud; memory: FmaMemory } {
  const a = autoflightData(af, s, ctx.perf, memory, t);
  return {
    hud: { pfd: { ...pfdData(AIRCRAFT, s, undefined, accelMs2), ...a.data }, panel: panelData(AIRCRAFT, s, overspeed) },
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

// The pedestal's top edge, in the shadow of the instrument panel.
const SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.32) 0%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type StartParams = { dist?: string; angle?: string; side?: string; wind?: string; turb?: string };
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
  // A game controller's stick, while out of its dead zone: it flies instead
  // of the touch stick.
  const padStickRef = useRef<SidestickValue | null>(null);
  const padMemoryRef = useRef<PadMemory>(PAD_MEMORY);
  const [padName, setPadName] = useState<string | null>(null);
  // The drawn controls, moved by the game controller.
  const stickHandle = useRef<SidestickHandle>(null);
  const thrustHandle = useRef<LeverHandle>(null);
  const flapsHandle = useRef<LeverHandle>(null);
  const speedbrakeHandle = useRef<LeverHandle>(null);
  const resetRef = useRef(() => {});
  // The start chosen on the setup screen; without one, level at 3,000 ft on
  // the localizer, clean (headless twin: a320-game-approach). Ground
  // spoilers armed and autobrake LO either way.
  const { dist, angle, side, wind, turb } = useLocalSearchParams<StartParams>();
  const start = useMemo(() => parseStart({ dist, angle, side, wind, turb }), [dist, angle, side, wind, turb]);
  const [first] = useState(() => flightGameStart(start));
  const stateRef = useRef<AircraftState>(first);
  // The autoflight: a raw-data approach until TOGA starts a go-around.
  const autoflight = useMemo(() => gameAutoflight(start), [start]);
  const afRef = useRef<AutoflightOutput>({ af: autoflight.af });
  const fmaRef = useRef<FmaMemory | null>(null);
  const overspeedRef = useRef<OverspeedLimit | null>(null);
  const timeRef = useRef(0);
  const [firstWeather] = useState(newWeather);
  const weatherRef = useRef<WindState>(firstWeather);
  const trendRef = useRef(0); // the speed trend's smoothed rate, m/s²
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

  const [hud, setHud] = useState<Hud>(() => hudOf(first, 0, { af: autoflight.af }, autoflight.ctx, null, null, 0).hud);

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

  // The game controller, once a frame step: it moves the same controls as
  // the touch levers, and the drawn levers follow it.
  const pollGamepad = useCallback(
    (dt: number) => {
      const pad = readGamepad();
      if (!pad) {
        if (padStickRef.current) {
          padStickRef.current = null;
          stickHandle.current?.set(stickRef.current);
        }
        return;
      }
      const prev: PadControls = {
        stickX: 0,
        stickY: 0,
        thrustPos: fromModel(thrustRef.current),
        flaps: flapsRef.current,
        speedbrake: armedRef.current ? SPEEDBRAKE_ARM : speedbrakeRef.current,
        gearDown: gearRef.current,
      };
      const r = padStep(pad, prev, padMemoryRef.current, dt, AIRCRAFT.leverCl, AIRCRAFT.leverMct);
      padMemoryRef.current = r.memory;
      const c = r.controls;
      if (r.stick) {
        padStickRef.current = { x: c.stickX, y: c.stickY };
        stickHandle.current?.set(padStickRef.current);
      } else if (padStickRef.current) {
        padStickRef.current = null;
        stickHandle.current?.set(stickRef.current);
      }
      if (c.thrustPos !== prev.thrustPos) {
        thrustRef.current = toModel(c.thrustPos);
        thrustHandle.current?.set(thrustRef.current);
      }
      if (c.flaps !== prev.flaps) {
        flapsRef.current = c.flaps;
        flapsHandle.current?.set(c.flaps);
      }
      if (c.speedbrake !== prev.speedbrake) {
        armedRef.current = c.speedbrake === SPEEDBRAKE_ARM;
        speedbrakeRef.current = Math.max(0, c.speedbrake);
        speedbrakeHandle.current?.set(c.speedbrake);
      }
      if (c.gearDown !== prev.gearDown) onGearChange(c.gearDown);
      if (r.toggleSound) setMuted((m) => !m);
      if (r.reset) resetRef.current();
    },
    [onGearChange]
  );

  useEffect(() => {
    setGamepadActive(true);
    // The controller's name beside the code version, so it shows when it is
    // connected.
    const poll = setInterval(() => setPadName(gamepadName()), 1000);
    return () => {
      clearInterval(poll);
      setGamepadActive(false);
    };
  }, []);

  useGameLoop(
    useCallback((dt: number) => {
      pollGamepad(dt);
      const air = windAt(start?.wind ?? CALM, weatherRef.current, stateRef.current, dt);
      weatherRef.current = air.state;
      const stick = padStickRef.current ?? stickRef.current;
      const af = autoflightStep(
        AIRCRAFT,
        afRef.current.af,
        stateRef.current,
        { lever: thrustRef.current, stickX: stick.x, stickY: stick.y },
        autoflight.ctx,
        dt
      );
      afRef.current = af;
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
      overspeedRef.current = overspeedWarning(AIRCRAFT, stateRef.current, overspeedRef.current !== null);
      trendRef.current += (stateRef.current.vDot - trendRef.current) * (1 - Math.exp(-dt / TREND_TAU_S));
      frameCountRef.current = (frameCountRef.current + 1) % HUD_EVERY_N_FRAMES;
      if (frameCountRef.current === 0) {
        const h = hudOf(
          stateRef.current,
          trendRef.current,
          afRef.current,
          autoflight.ctx,
          overspeedRef.current,
          fmaRef.current,
          timeRef.current
        );
        fmaRef.current = h.memory;
        setHud(h.hud);
      }
      soundCountRef.current = (soundCountRef.current + 1) % SOUND_EVERY_N_FRAMES;
      if (soundCountRef.current === 0) {
        updateSound(stateRef.current, SOUND_EVERY_N_FRAMES * dt);
      }
    }, [start, autoflight, updateSound, pollGamepad])
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const onReset = useCallback(() => {
    const s = flightGameStart(start);
    stateRef.current = s;
    afRef.current = { af: autoflight.af };
    fmaRef.current = null;
    overspeedRef.current = null;
    timeRef.current = 0;
    weatherRef.current = newWeather();
    trendRef.current = 0;
    padMemoryRef.current = PAD_MEMORY;
    thrustRef.current = s.thrustCmd;
    flapsRef.current = s.flapsLever;
    speedbrakeRef.current = 0;
    armedRef.current = s.spoilersArmed;
    gearRef.current = s.gearDown;
    setGearDown(s.gearDown);
    setControlsKey((k) => k + 1);
    setHud(hudOf(s, 0, afRef.current, autoflight.ctx, null, null, 0).hud);
    resetSound();
  }, [start, autoflight, resetSound]);
  useEffect(() => {
    resetRef.current = onReset;
  }, [onReset]);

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
  const H = layout.h;
  const isLandscape = W > H;
  // iPad (an iOS window at least 600 pt both ways): the same arrangement
  // with a smaller share for the PFD, a taller ECAM strip with its memos
  // and a larger sidestick. Narrow windows (Split View) and other
  // platforms keep the phone layout.
  const tablet = Platform.OS === "ios" && Math.min(W, H) >= TABLET_MIN;
  const pfdW = isLandscape ? Math.min(H, W * (tablet ? TABLET_PFD_SHARE_W : 0.6)) : W;
  const phone = !isLandscape && !tablet;
  const pfdH = isLandscape
    ? H
    : Math.round(tablet ? Math.min(W, H * TABLET_PFD_SHARE) : H * (phone ? PHONE_PFD_SHARE : PFD_SHARE));
  const ctrlH = isLandscape ? H : H - pfdH;
  const leftW = Math.round(isLandscape ? (W - pfdW) * 0.6 : W * 0.53);
  const rightW = (isLandscape ? W - pfdW : W) - leftW;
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
  const placardH = gearPlacardHeight(gearW);
  const lightsH = gearLightsHeight(gearW - 2 * PAD);
  const topH = Math.round(placardH + LIGHTS_GAP + lightsH);
  const stickZoneH = ctrlH - topH;
  const stickSize = Math.max(80, Math.min(rightW - 2 * PAD, stickZoneH - 2 * PAD));

  const bandH = Math.round(H * PFD_SHARE) - pfdH;
  const phoneCtrlH = H - pfdH - bandH;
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
          ref={speedbrakeHandle}
          key={`sb${controlsKey}`}
          width={sbW}
          height={pedH}
          onChange={onSpeedbrakeChange}
          onArm={onSpoilersArm}
          armed={first.spoilersArmed}
        />
        <ThrustLever
          ref={thrustHandle}
          key={`thr${controlsKey}`}
          width={thrW}
          height={pedH}
          leverCl={AIRCRAFT.leverCl}
          leverMct={AIRCRAFT.leverMct}
          onChange={onThrustChange}
          initial={thrustRef.current}
        />
      </View>
    </View>
  );
  const right = (
    <View style={{ width: rightW, height: ctrlH }}>
      <View style={styles.row}>
        <FlapsLever
          ref={flapsHandle}
          key={`fl${controlsKey}`}
          width={flapsW}
          height={topH}
          onChange={onFlapsChange}
          initial={flapsRef.current}
        />
        <View style={{ width: gearW, height: topH }}>
          <GearLever
            width={gearW}
            height={placardH}
            down={gearDown}
            warning={hud.panel.gearNotDown}
            onChange={onGearChange}
          />
          <View style={styles.lights}>
            <GearLights width={gearW - 2 * PAD} gearPos={hud.panel.gearPos} />
          </View>
        </View>
      </View>
      <Sidestick
        ref={stickHandle}
        size={stickSize}
        zoneWidth={rightW}
        zoneHeight={stickZoneH}
        onChange={onStickChange}
        knobMax={tablet ? 140 : undefined}
      />
    </View>
  );
  // The buttons sit in the FMA's approach capability column (blank in the
  // game; the last one shows the FDs and the A/THR), sized as for the
  // narrower last column, 16.3% of the PFD's design width: reset and close,
  // sound below.
  const btn = clamp((0.163 * Math.min(pfdW, pfdH) - 15) / 2, 20, tablet ? 36 : 28);
  const buttons = (
    <GameButtons
      size={btn}
      muted={muted}
      onReset={onReset}
      onClose={() => router.back()}
      onToggleSound={() => setMuted((m) => !m)}
    />
  );
  const version = (
    <Text style={styles.codeVersion}>
      {padName ? `pad ${padName} · ` : ""}code {CODE_VERSION}
    </Text>
  );
  const phonePedestal = (
    <>
      <View style={[styles.band, { height: bandH }]}>
        <EcamStrip width={W - 2 * BEZEL} height={bandH - 2 * BEZEL} data={hud.panel} gearLights />
      </View>
      <View style={[styles.row, styles.pedestal, styles.divider]}>
        <View style={{ width: phoneThrW, padding: PAD }}>
          <ThrustLever
            ref={thrustHandle}
            key={`thr${controlsKey}`}
            width={phoneThrW - 2 * PAD}
            height={Math.round(phoneCtrlH * PHONE_THRUST_H)}
            leverCl={AIRCRAFT.leverCl}
            leverMct={AIRCRAFT.leverMct}
            onChange={onThrustChange}
            initial={thrustRef.current}
            stretch
          />
        </View>
        <View style={{ width: phoneRightW }}>
          <View style={[styles.row, { height: leversH, paddingTop: PAD }]}>
            <SpeedbrakeLever
              ref={speedbrakeHandle}
              key={`sb${controlsKey}`}
              width={colW}
              height={leversH - PAD}
              onChange={onSpeedbrakeChange}
              onArm={onSpoilersArm}
              armed={first.spoilersArmed}
            />
            <FlapsLever
              ref={flapsHandle}
              key={`fl${controlsKey}`}
              width={colW}
              height={leversH - PAD}
              onChange={onFlapsChange}
              initial={flapsRef.current}
            />
            <GearLever
              width={colW}
              height={Math.min(leversH - PAD, gearPlacardHeight(colW))}
              down={gearDown}
              warning={hud.panel.gearNotDown}
              onChange={onGearChange}
            />
          </View>
          <View style={{ margin: STICK_MARGIN }}>
            <Sidestick
              ref={stickHandle}
              size={Math.max(80, Math.min(panelW, panelH))}
              zoneWidth={panelW}
              zoneHeight={panelH}
              onChange={onStickChange}
              panel
            />
          </View>
        </View>
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
        {version}
      </View>
    </>
  );
  const pfd = (
    <PFD
      width={pfdW}
      height={pfdH}
      layoutHeight={phone ? pfdH + bandH : undefined}
      data={hud.pfd}
      leverMct={AIRCRAFT.leverMct}
      corner={buttons}
    />
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar hidden />
      <View style={styles.root} onLayout={onRootLayout}>
        {W > 0 &&
          (isLandscape ? (
            <View style={[styles.row, styles.pedestal]}>
              {left}
              {pfd}
              {right}
              {version}
            </View>
          ) : phone ? (
            <View style={styles.column}>
              {pfd}
              {phonePedestal}
            </View>
          ) : (
            <View style={styles.column}>
              {pfd}
              <View style={[styles.row, styles.pedestal, styles.divider]}>
                {left}
                {right}
                <View pointerEvents="none" style={[styles.shade, SHADE]} />
                {version}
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
    backgroundColor: "#000",
  },
  root: {
    flex: 1,
    backgroundColor: "#000",
  },
  row: {
    flexDirection: "row",
  },
  column: {
    flex: 1,
    flexDirection: "column",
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
    backgroundColor: "#000",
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
  codeVersion: {
    position: "absolute",
    right: 4,
    bottom: 2,
    color: "rgba(255,255,255,0.28)",
    fontSize: 7,
    fontFamily: "Courier",
  },
});
