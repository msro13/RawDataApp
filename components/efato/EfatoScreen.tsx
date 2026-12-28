// The engine failure after take-off, flown by hand (23 Dec 2026, the user:
// "an interactive and dynamic Hands on Game to practice EFATO"): the
// take-off roll from 70 kt, the failure at V1 or in the climb-out, then the
// whole procedure to green dot and the after take-off checklist. The thumbs
// have the stick, the rudder, its trim and the two thrust levers; the crew
// takes the orders and asks for the confirmations; the debrief judges it
// all against the manuals.
//
// The view goes to what the crew is working at (27 Dec 2026, the user: "The
// view should point automatically towards the item and then expect an action
// from the user"): the flight deck in 3D over the windshield, a hand on the
// control, look/ (look.ts when, LookView.tsx how, frame.ts where).
//
// The exercise is sim/efato, stepped here 60 times a second; the displays
// redraw ten times a second from hud.ts, what moves on them every frame
// (pfd/live.ts). Where it all goes is layout.ts's.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Alert, Platform, StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import PageHead from "@/components/PageHead";
import { GAME_AIRCRAFT } from "@/components/aircraft/choice";
import BarCapsule from "@/components/flightgame/BarCapsule";
import { parseSensitivity, TRAVEL_SCALE } from "@/components/flightgame/controls/sensitivity";
import Sidestick, { type SidestickValue } from "@/components/flightgame/controls/Sidestick";
import GameButtons from "@/components/flightgame/GameButtons";
import { BUFFET_TAP_MS, buffetFeel, detent, gearFeel } from "@/components/flightgame/haptics";
import OutsideView from "@/components/flightgame/outside/OutsideView";
import { lerpLive, unwrapDeg } from "@/components/flightgame/pfd/live";
import type { PfdLive } from "@/components/flightgame/pfd/liveData";
import PFD from "@/components/flightgame/pfd/PFD";
import type { FmaMemory } from "@/components/flightgame/pfd/pfdData";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { COCKPIT, COLORS, GPWS_PB, PFD_FONT, PFD_FONT_BOLD, RADIUS, SPACING, UI } from "@/components/flightgame/theme";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { PillButton } from "@/components/ui/Ink";
import { NO_ATTENTION, type FwcSounds } from "@/sim/aircraft/fwc";
import { noseHeading } from "@/sim/aircraft/kinematics";
import { P } from "@/sim/efato/flight";
import { airborne, apOn, efatoInit, efatoTick, type EfatoWorld, type Hands, type Tap } from "@/sim/efato/game";
import { drawPlan } from "@/sim/efato/plan";
import { judge, type EfatoScore } from "@/sim/efato/score";
import { TAKEOFF, type EfatoAircraft, type Side } from "@/sim/efato/technique";
import { rng } from "@/sim/failures/catalog";
import { R2D } from "@/sim/units";

import { setupOf, weatherOf } from "./choices";
import CrewStrip from "./CrewStrip";
import { DeviceLook } from "@/components/ui/scheme";

import Debrief from "./Debrief";
import { efatoLive, paceInit, paceStep, rateOf, type Pace } from "./display";
import EngineDisplay from "./EngineDisplay";
import { hudOf } from "./hud";
import { efatoLayout, insetsOf, type Rect } from "./layout";
import { lookLayout } from "./look/frame";
import { lookInit, lookStep, tapOf, type LookState } from "./look/look";
import type { LeverTouch } from "./look/LookCanvas";
import LookView from "./look/LookView";
import { sceneOf } from "./look/scene";
import OrderDeck from "./OrderDeck";
import { Pedals, RudderTrim } from "./Pedals";
import { noteEfato } from "./store";
import TwinLevers, { type LeversHandle } from "./TwinLevers";
import { shakeOf, useEfatoSound } from "./useEfatoSound";

const HUD_EVERY = 6; // steps of the loop
const SOUND_EVERY = 3;
const TREND_TAU_S = 1.5; // the speed trend's smoothing, as the flight game's
// The feet off the pedals once the trim holds the rudder this near them.
const FEET_OFF = 0.04;
const CONFIRM_MS = 3500;
const MOVE_MS = 320; // the displays, as the view goes to a control
const BUTTON = 30;

// The web page under the cockpit: no browser gestures or text selection
// while the thumbs are on the controls (as the flight game's).
const NO_BROWSER_GESTURES = (Platform.OS === "web" ? { touchAction: "none", userSelect: "none" } : {}) as ViewStyle;
const BAR_SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.15) 70%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;

type Params = Record<"when" | "what" | "sky" | "coached" | "aircraft" | "seed" | "inset", string | undefined>;

// All of a flight that the loop moves on, apart from the exercise's state.
type Running = {
  pace: Pace;
  prev: PfdLive;
  cur: PfdLive;
  heading: number;
  accel: number;
  memory: FmaMemory | null;
  attention: FwcSounds;
  steps: number;
  shook: number;
  look: LookState;
};
const START = { stickX: 0, stickY: 0 };

export default function EfatoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const { when, what, sky, coached: coachedParam, seed, inset } = params;
  const setup = useMemo(() => setupOf({ when, what, sky, coached: coachedParam }), [when, what, sky, coachedParam]);
  const aircraft: EfatoAircraft = GAME_AIRCRAFT.find((a) => a === params.aircraft) ?? "A320";
  const weather = useMemo(() => weatherOf(setup.sky), [setup.sky]);
  const [random] = useState(() => (seed ? rng(Number(seed) || 1) : Math.random));

  // --- The flight ---
  const draw = useCallback(() => efatoInit(drawPlan(setup, aircraft, random)), [setup, aircraft, random]);
  const [first] = useState(draw);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<"READY" | "FLYING" | "OVER">("READY");
  const [failed, setFailed] = useState<Side>(first.plan.side); // which lever is the dead engine's
  const [over, setOver] = useState<{ world: EfatoWorld; score: EfatoScore } | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [fast, setFast] = useState(setup.coached);
  const worldRef = useRef<EfatoWorld>(first);
  const [begin] = useState(() => running(first));
  const runRef = useRef<Running>(begin);
  const live = useSharedValue<PfdLive>(begin.cur);
  const [hud, setHud] = useState(() => hudOf(first, begin.pace, begin.heading, 0, null).hud);
  const { update: updateSound, reset: resetSound, resume: resumeSound } = useEfatoSound(muted, aircraft);

  // --- The hands and the feet ---
  const stickRef = useRef(START);
  const leverRef = useRef<number>(P.leverMct);
  const pedalsRef = useRef<number | null>(null);
  const feetOnRef = useRef(false); // a thumb on the slide
  const trimRef = useRef<-1 | 0 | 1>(0);
  const trimResetRef = useRef(false);
  const tapsRef = useRef<Tap[]>([]);
  const rudderAt = useSharedValue(0);
  const trimAt = useSharedValue(0);
  const lever1 = useSharedValue(P.leverMct);
  const lever2 = useSharedValue(P.leverMct);
  const leversRef = useRef<LeversHandle>(null);
  const onStick = useCallback((v: SidestickValue) => {
    stickRef.current = { stickX: v.x, stickY: v.y };
  }, []);
  const onLever = useCallback((t: number) => {
    leverRef.current = t;
  }, []);
  const onPedals = useCallback((v: number) => {
    pedalsRef.current = v;
  }, []);
  const onFeet = useCallback((on: boolean) => {
    feetOnRef.current = on;
    if (on) pedalsRef.current = worldRef.current.f.rudder;
  }, []);
  const onTrim = useCallback((dir: -1 | 0 | 1) => {
    trimRef.current = dir;
  }, []);
  const onTrimReset = useCallback((held: boolean) => {
    trimResetRef.current = held;
  }, []);
  const onTap = useCallback((t: Tap) => {
    tapsRef.current.push(t);
  }, []);
  const onIdle = useCallback((side: Side) => onTap(side === "L" ? "LEVER_1" : "LEVER_2"), [onTap]);
  const onTakeover = useCallback(() => {
    if (apOn(worldRef.current)) onTap("AP");
  }, [onTap]);

  // --- The look at a control ---
  // The deck draws once it is loaded; without it, the strip's picture says
  // which control is asked about.
  const [deck3d, setDeck3d] = useState<"LOADING" | "READY" | "FAILED">("LOADING");
  const onDeckReady = useCallback(() => setDeck3d("READY"), []);
  const onDeckFailed = useCallback(() => setDeck3d("FAILED"), []);
  const [look, setLook] = useState(begin.look);
  const [scene, setScene] = useState(() => sceneOf(first, begin.cur, [P.leverMct, P.leverMct]));
  const onDeed = useCallback(() => {
    const due = runRef.current.look.look;
    const tap = due && tapOf(due);
    if (!tap) return;
    detent(true);
    onTap(tap);
  }, [onTap]);
  const onLeverTouch = useCallback((what: LeverTouch, side: Side, t: number) => {
    const levers = leversRef.current;
    if (what === "TAKE") levers?.take(side);
    else if (what === "MOVE") levers?.move(t);
    else levers?.drop();
  }, []);

  const show = useCallback(() => {
    const run = runRef.current;
    const h = hudOf(worldRef.current, run.pace, run.heading, run.accel, run.memory);
    run.memory = h.memory;
    setHud(h.hud);
    if (run.look.look) setScene(sceneOf(worldRef.current, run.cur, [lever1.get(), lever2.get()]));
  }, [lever1, lever2]);

  // --- The loop ---
  useGameLoop(
    useCallback(
      (dt: number) => {
        const run = runRef.current;
        const was = worldRef.current;
        if (was.ended) return;
        const coached = was.plan.coached;
        const rate = rateOf(run.pace, was, fast);
        const steps = Math.max(1, Math.round(rate));
        const stepS = rate < 1 ? dt * rate : dt;
        let w = was;
        for (let i = 0; i < steps && !w.ended; i++) {
          const hands: Hands = {
            ...stickRef.current,
            lever: leverRef.current,
            pedals: pedalsRef.current,
            trim: trimRef.current,
            trimReset: trimResetRef.current,
          };
          const out = efatoTick(w, hands, tapsRef.current, stepS);
          tapsRef.current = [];
          w = out.world;
          const a = run.attention;
          run.attention = {
            crc: out.sounds.crc,
            cavalry: a.cavalry ?? out.sounds.cavalry,
            singleChime: a.singleChime || out.sounds.singleChime,
            tripleClick: a.tripleClick || out.sounds.tripleClick,
            cChord: a.cChord || out.sounds.cChord,
          };
        }
        worldRef.current = w;
        // The feet: let go on the runway the pedals centre; in the air they
        // stay, until the trim or the AP holds the rudder for them.
        const feet = pedalsRef.current;
        if (!feetOnRef.current && feet !== null && (!airborne(w) || apOn(w) || Math.abs(feet - w.f.trim) < FEET_OFF)) {
          pedalsRef.current = null;
        }
        const s = w.f.s;
        run.pace = paceStep(run.pace, w, coached, dt);
        const was3d = run.look;
        run.look = lookStep(was3d, w, coached ? run.pace.cue : null, dt);
        const turned = run.look.look !== was3d.look;
        if (turned) setLook(run.look);
        run.accel += ((s.vDot - run.accel) * stepS * steps) / TREND_TAU_S;
        run.heading = unwrapDeg(noseHeading(s) * R2D, run.heading);
        run.prev = run.cur;
        run.cur = efatoLive(w, run.heading);
        run.steps += 1;
        // What the hands feel: the engine going, its shaking, the ground.
        gearFeel(was.f.s, s, dt);
        if (!was.f.dead && w.f.dead) detent(true);
        run.shook += dt * 1000;
        if (run.shook >= BUFFET_TAP_MS) {
          run.shook = 0;
          buffetFeel(shakeOf(w));
        }
        if (run.steps % SOUND_EVERY === 0 || w.ended) {
          updateSound(w, run.attention);
          run.attention = { ...NO_ATTENTION, crc: run.attention.crc };
        }
        if (run.steps % HUD_EVERY === 0 || turned || w.ended) show();
        if (w.ended) {
          const score = judge(w);
          noteEfato(w, score);
          setOver({ world: w, score });
          setPhase("OVER");
          resetSound();
        }
      },
      [fast, show, updateSound, resetSound]
    ),
    useCallback(
      (alpha: number) => {
        const { prev, cur } = runRef.current;
        live.set(lerpLive(prev, cur, alpha));
        rudderAt.set(worldRef.current.f.rudder);
        trimAt.set(worldRef.current.f.trim);
      },
      [live, rudderAt, trimAt]
    ),
    phase === "FLYING" && !paused
  );

  const onGo = useCallback(() => {
    resumeSound();
    detent(true);
    setPhase("FLYING");
  }, [resumeSound]);
  const onAgain = useCallback(() => {
    const w = draw();
    worldRef.current = w;
    runRef.current = running(w);
    stickRef.current = START;
    leverRef.current = P.leverMct;
    pedalsRef.current = null;
    feetOnRef.current = false;
    trimRef.current = 0;
    trimResetRef.current = false;
    tapsRef.current = [];
    live.set(runRef.current.cur);
    rudderAt.set(0);
    trimAt.set(0);
    lever1.set(P.leverMct);
    lever2.set(P.leverMct);
    setLook(runRef.current.look);
    setDeck3d((was) => (was === "FAILED" ? "LOADING" : was)); // lost with the app away: made again
    resetSound();
    setOver(null);
    setFailed(w.plan.side);
    setAttempt((n) => n + 1);
    show();
    setPhase("READY");
  }, [draw, live, rudderAt, trimAt, lever1, lever2, resetSound, show]);
  const onExit = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/efato");
  }, [router]);

  // Reset and close ask first in flight: a native alert with the flight
  // held, on the web a second tap (as the flight game's).
  const [asking, setAsking] = useState<"reset" | "close" | null>(null);
  useEffect(() => {
    if (!asking) return;
    AccessibilityInfo.announceForAccessibility("Tap again to confirm");
    const t = setTimeout(() => setAsking(null), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [asking]);
  const confirm = useCallback(
    (what: "reset" | "close", act: () => void) => {
      if (phase !== "FLYING" || asking === what) {
        setAsking(null);
        act();
        return;
      }
      if (Platform.OS === "web") {
        setAsking(what);
        return;
      }
      setPaused(true);
      const resume = () => setPaused(false);
      Alert.alert(
        what === "reset" ? "Restart the take-off?" : "Leave the exercise?",
        undefined,
        [
          { text: "Cancel", style: "cancel", onPress: resume },
          {
            text: what === "reset" ? "Restart" : "Leave",
            style: "destructive",
            onPress: () => {
              resume();
              act();
            },
          },
        ],
        { cancelable: true, onDismiss: resume }
      );
    },
    [asking, phase]
  );

  // --- Where it goes ---
  const measured = useSafeAreaInsets();
  const insets = insetsOf(Platform.OS === "web" ? inset : undefined, measured);
  const [win, setWin] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setWin({ w: width, h: height });
  };
  const travelScale = TRAVEL_SCALE[parseSensitivity(savedChoices()?.sens)];
  if (win.w === 0) return <View style={styles.root} onLayout={onLayout} />;

  const l = efatoLayout(win, insets);
  const at = (r: Rect): ViewStyle => ({ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h });
  const ready = phase === "READY";
  const looking = deck3d === "READY" ? look.look : null;
  const aside = lookLayout(l, look.wide);
  const seen = looking ? aside : null;
  // In landscape the deck goes on behind the orders and the stick.
  const backed = seen && look.wide && l.landscape ? styles.backed : null;
  const strip = ready
    ? {
        lines: [],
        cue: {
          text: "Left thumb on the rudder, right on the stick",
          why: `The roll starts at 70 kt with FLX set. V1 ${TAKEOFF.v1Kt}, VR ${TAKEOFF.vrKt}, V2 ${TAKEOFF.v2Kt}. ${
            setup.coached ? "The coach says what comes next." : "Fly the whole procedure on your own."
          }`,
          wait: false,
        },
        guarded: null,
      }
    : { lines: hud.lines, cue: hud.cue, guarded: looking ? null : hud.guarded };

  return (
    <View style={[styles.root, NO_BROWSER_GESTURES]} onLayout={onLayout}>
      <PageHead title="Engine failure after take-off" />
      <View pointerEvents="none" style={at(l.view)}>
        <OutsideView
          width={l.view.w}
          height={l.view.h}
          live={live}
          weather={weather}
          topInset={l.bar.y + l.bar.h}
          frameBottom={l.landscape ? l.viewFoot : undefined}
          game
        />
      </View>

      {deck3d !== "FAILED" && (
        <LookView
          aircraft={aircraft}
          weather={weather}
          look={looking}
          layout={aside}
          scene={scene}
          onReady={onDeckReady}
          onFailed={onDeckFailed}
          onDeed={onDeed}
          onLever={onLeverTouch}
        />
      )}

      <Animated.View pointerEvents="none" style={[at(l.pfd), styles.display, moved(l.pfd, seen ? seen.pfd : l.pfd)]}>
        <PFD width={l.pfd.w} height={l.pfd.h} data={hud.pfd} live={live} ls={false} leverMct={P.leverMct} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[at(l.ewd), moved(l.ewd, seen ? seen.ewd : l.ewd)]}>
        <EngineDisplay width={l.ewd.w} height={l.ewd.h} data={hud.ewd} />
        {hud.damage && <View pointerEvents="none" style={styles.ring} />}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[at(l.strip), moved(l.strip, seen ? seen.strip : l.strip)]}>
        <CrewStrip width={l.strip.w} height={l.strip.h} {...strip} />
      </Animated.View>
      <View style={[at(l.deck), backed]}>
        {ready ? (
          <View style={styles.go}>
            <PillButton title="Take off" onPress={onGo} style={styles.goPill} />
          </View>
        ) : (
          <OrderDeck width={l.deck.w} height={l.deck.h} tall={l.landscape} buttons={hud.deck} answers={hud.answers} target={hud.tap} onTap={onTap} />
        )}
      </View>
      <View style={[at(l.levers), styles.plate]}>
        <TwinLevers
          key={attempt}
          ref={leversRef}
          width={l.levers.w}
          height={l.levers.h}
          left={lever1}
          right={lever2}
          leverCl={P.leverCl}
          leverMct={P.leverMct}
          mode={hud.levers}
          failed={failed}
          highlight={hud.lever}
          onChange={onLever}
          onIdle={onIdle}
        />
      </View>
      <View style={at(l.trim)}>
        <RudderTrim width={l.trim.w} height={l.trim.h} deg={hud.trimDeg} off={hud.ap} highlight={hud.trim} onRun={onTrim} onReset={onTrimReset} />
      </View>
      <View style={[at(l.stick), backed]}>
        <Sidestick
          key={attempt}
          panel
          size={Math.min(l.stick.w, l.stick.h)}
          zoneWidth={l.stick.w}
          zoneHeight={l.stick.h}
          travelScale={travelScale}
          highlight={hud.stick}
          onChange={onStick}
          onTakeover={onTakeover}
        />
      </View>
      <View style={at(l.rudder)}>
        <Pedals key={attempt} width={l.rudder.w} height={l.rudder.h} at={rudderAt} trim={trimAt} highlight={hud.rudder} onChange={onPedals} onHold={onFeet} />
      </View>

      {hud.master && <MasterLight kind={hud.master} on={hud.ewd.flashOn || hud.master === "CAUT"} style={{ left: l.pfd.x + 4, top: l.viewFoot - 40 }} />}

      <View pointerEvents="box-none" style={[styles.bar, BAR_SHADE, { paddingTop: l.bar.y, paddingLeft: l.bar.x + 4, paddingRight: win.w - l.bar.x - l.bar.w + 4 }]}>
        <View style={[styles.barRow, { height: l.bar.h }]}>
          <BarCapsule height={BUTTON} style={styles.capsule}>
            <Text style={styles.barText} numberOfLines={1}>
              {`${aircraft}  ${setup.coached ? "Coached" : "Check"}`}
            </Text>
            <Text style={styles.barClock} numberOfLines={1}>
              {ready ? "" : hud.clock}
            </Text>
          </BarCapsule>
          <PillButton
            small
            glass={!fast}
            icon="play-arrow"
            title="4×"
            text="footnote"
            accessibilityLabel={`Waits at four times the speed: ${fast ? "on" : "off"}`}
            onPress={() => setFast((v) => !v)}
            style={styles.fast}
          />
          <GameButtons
            size={BUTTON}
            muted={muted}
            onReset={() => confirm("reset", onAgain)}
            onClose={() => confirm("close", onExit)}
            onToggleSound={() => setMuted((v) => !v)}
            asking={asking}
            onSky
          />
        </View>
      </View>

      {phase === "OVER" && over && <DeviceLook><Debrief {...over} insets={insets} wide={l.landscape} onAgain={onAgain} onExit={onExit} /></DeviceLook>}
    </View>
  );
}

function running(w: EfatoWorld): Running {
  const heading = noseHeading(w.f.s) * R2D;
  const cur = efatoLive(w, heading);
  return { pace: paceInit(w), prev: cur, cur, heading, accel: w.f.s.vDot, memory: null, attention: NO_ATTENTION, steps: 0, shook: 0, look: lookInit(w) };
}

// A display standing aside, smaller, or away, while the view is on a control.
const moved = (from: Rect, to: Rect | null) => ({
  opacity: to ? 1 : 0,
  transformOrigin: "top left" as const,
  transform: [{ translateX: to ? to.x - from.x : 0 }, { translateY: to ? to.y - from.y : 0 }, { scale: to ? to.w / from.w : 1 }],
  transitionProperty: ["opacity" as const, "transform" as const],
  transitionDuration: MOVE_MS,
});

// MASTER WARN, flashing, or MASTER CAUT on the glareshield's edge, until
// the pilot monitoring cancels it.
function MasterLight({ kind, on, style }: { kind: "WARN" | "CAUT"; on: boolean; style: ViewStyle }) {
  const colour = kind === "WARN" ? GPWS_PB.red : GPWS_PB.amber;
  return (
    <View pointerEvents="none" style={[styles.light, style, { borderColor: colour, backgroundColor: on ? colour : GPWS_PB.face }]} accessibilityLabel={`Master ${kind === "WARN" ? "warning" : "caution"}`}>
      <Text style={[styles.lightText, { color: on ? COLORS.black : colour }]}>{`MASTER\n${kind}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COCKPIT.panel,
  },
  display: {
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.black,
    overflow: "hidden",
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 3,
    borderColor: UI.coach,
    borderRadius: RADIUS.sm,
  },
  backed: {
    borderRadius: RADIUS.lg,
    backgroundColor: UI.barGlass,
  },
  plate: {
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COCKPIT.moduleEdge,
  },
  go: {
    flex: 1,
    justifyContent: "center",
  },
  goPill: {
    height: 56,
  },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  capsule: {
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginRight: "auto",
  },
  barText: {
    color: UI.text,
    fontSize: 13,
    fontWeight: "600",
  },
  barClock: {
    minWidth: 34,
    color: COLORS.green,
    fontFamily: PFD_FONT,
    fontSize: 13,
    textAlign: "right",
  },
  fast: {
    height: BUTTON,
    paddingHorizontal: SPACING.sm,
  },
  light: {
    position: "absolute",
    width: 60,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    borderWidth: 2,
  },
  lightText: {
    fontFamily: PFD_FONT_BOLD,
    fontSize: 10,
    lineHeight: 12,
    textAlign: "center",
  },
});
