import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import Animated, {
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useSharedValue,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { CAPTION_H } from "@/components/flightgame/controls/Caption";
import FlapsLever, { flapsLeverHeight } from "@/components/flightgame/controls/FlapsLever";
import BarCapsule from "@/components/flightgame/BarCapsule";
import GameButtons from "@/components/flightgame/GameButtons";
import PageDots, { type DisplayPage } from "@/components/flightgame/PageDots";
import GearLever, { gearPlacardHeight } from "@/components/flightgame/controls/GearLever";
import { POSTER_PLATE } from "@/components/flightgame/controls/PosterPart";
import { parseSensitivity, TRAVEL_SCALE } from "@/components/flightgame/controls/sensitivity";
import Sidestick, {
  type SidestickValue,
} from "@/components/flightgame/controls/Sidestick";
import SpeedbrakeLever, { speedbrakeLeverHeight } from "@/components/flightgame/controls/SpeedbrakeLever";
import { landscapeControlStore } from "@/components/flightgame/controls/landscapeControl";
import { lockLandscape } from "@/components/flightgame/controls/orientationLock";
import RudderKnob, { KNOB_PANEL_W } from "@/components/flightgame/controls/RudderKnob";
import RudderSlider from "@/components/flightgame/controls/RudderSlider";
import BrakePanel, { type BrakeReadings } from "@/components/flightgame/controls/BrakePanel";
import ToeBrakes from "@/components/flightgame/controls/ToeBrakes";
import TiltPanel, { TILT_BUTTON_H } from "@/components/flightgame/controls/TiltPanel";
import { useTilt } from "@/components/flightgame/controls/useTilt";
import type { JoyNow, JoyOrders } from "@/components/flightgame/controls/joystick";
import { useJoystick } from "@/components/flightgame/controls/useJoystick";
import ThrustLever from "@/components/flightgame/controls/ThrustLever";
import { autobrakeColumnHeight, EcamColumn, EcamStrip, panelData, type PanelData } from "@/components/flightgame/Ecam";
import {
  fcuPress,
  fcuPull,
  fcuPush,
  fcuTurn,
  fcuView,
  type FcuButton,
  type FcuKnob,
  type FcuPresets,
} from "@/components/flightgame/fcu/display";
import FcuZoom from "@/components/flightgame/fcu/FcuZoom";
import GlareshieldFcu, { GlareshieldStrip, type BackgroundTouch } from "@/components/flightgame/fcu/GlareshieldFcu";
import {
  BAND,
  GS_CAP,
  GS_MAX_SHARE,
  gsScale,
  partWidth,
  STRIP_PAD,
  stripHeight,
  zoomScale,
  type GsEnd,
  type ZoomRoom,
} from "@/components/flightgame/fcu/glareshield";
import EfisPanel from "@/components/flightgame/nd/EfisPanel";
import { modeAngles, rangeAngles } from "@/components/flightgame/nd/efisLayout";
import GameNavDisplay, {
  ND_DEFAULT_RANGE,
  ND_MODES,
  ND_RANGES,
  type NdData,
  type NdMode,
} from "@/components/flightgame/nd/GameNavDisplay";
import { ndRoute, toWaypoint, type NdRoute } from "@/components/flightgame/nd/route";
import { useGameAircraft, useGameLivery } from "@/components/aircraft/store";
import { flightFrame } from "./cockpit/a350Layout";
import CockpitLoading from "./cockpit/CockpitLoading";
import CockpitView from "./cockpit/CockpitView";
import { DECK_WAIT_MS } from "./cockpit/deckReady";
import { gaugesOf } from "./cockpit/feed";
import { cockpitFoot, FOOT_GAP, KNOB_COL } from "./cockpit/foot";
import OutsideView from "@/components/flightgame/outside/OutsideView";
import { SHOULDER, sillDepth, sillFall, type Sill } from "@/components/flightgame/outside/sill";
import SwipeHint, { Notice } from "@/components/flightgame/SwipeHint";
import { howToLandDue, noteHowToLandSeen, noteSwipeHintShown, noteSwiped, swipeHintDue } from "@/components/flightgame/hints";
import { whereShort } from "@/components/flightgame/setup/describe";
import { conditionsOf, conditionsSuffix, customConditions, DAYLIGHT } from "@/components/flightgame/setup/conditions";
import {
  approachWeather,
  ceilingOfPreset,
  parseCeiling,
  parseVisibility,
  turbulenceText,
  windLabel,
} from "@/components/flightgame/setup/weather";
import { lerpLive, unwrapDeg, type PfdLive } from "@/components/flightgame/pfd/live";
import Isis from "@/components/flightgame/pfd/Isis";
import { phoneLandscape } from "@/components/flightgame/phoneLandscape";
import { padLandscape } from "@/components/flightgame/padLandscape";
import PFD, { PFD_BEZEL, PFD_FACE, PFD_SILL, pfdFrame, type PFDData } from "@/components/flightgame/pfd/PFD";
import { useGameLoop } from "@/components/flightgame/useGameLoop";
import { BUFFET_TAP_MS, buffetFeel, detent, gearFeel } from "@/components/flightgame/haptics";
import { ghostFor } from "@/components/flightgame/replay/ghost";
import ReplayOverlay from "@/components/flightgame/replay/ReplayOverlay";
import { DebriefOverlay } from "@/components/flightgame/debrief/DebriefCard";
import { logApproach } from "@/components/flightgame/debrief/logStore";
import { landingFigures, type LandingKind } from "@/components/flightgame/landing/history";
import { landingHistoryStore, noteLanding } from "@/components/flightgame/landing/historyStore";
import { countInvite } from "@/components/community/countInvite";
import GetApp from "@/components/community/GetApp";
import { Comparison, ShareResult } from "@/components/community/Match";
import { decodeInvite, encodeInvite, gameFor, invitation, resultOf, type Invite, type Round } from "@/components/community/invite";
import type { LandingFacts, SharedLanding } from "@/components/community/sharedLanding";
import { EventResult } from "@/components/community/EventResult";
import { weeklyEvent, type Attempt } from "@/sim/game/events";
import { landingGameOf } from "@/components/flightgame/landing/games";
import { flareCue, type FlareCue } from "@/components/flightgame/landing/cue";
import { careerOutcome, levelById, levelRoute } from "@/components/progress/career";
import { awardsOf, progressOf, type Awards } from "@/components/progress/progress";
import { progressSources } from "@/components/progress/useProgress";
import AwardChips from "@/components/progress/Awards";
import { bestRanked, challengeSubtitle, NEW_BEST } from "@/components/ranking/ranking";
import { useReportRanking } from "@/components/ranking/useReportRanking";
import { useDailyLine } from "@/components/ranking/useDailyLine";
import { LandingCoach } from "./landing/LandingCoach";
import { advanceLesson, type Lesson, type LessonEvent } from "./landing/lesson";
import { FlareCueChip, TouchdownStamp } from "@/components/flightgame/landing/LandingOverlay";
import ChallengeReport, { TOP_BUTTON } from "@/components/flightgame/landing/ChallengeReport";
import { earlierOf } from "@/components/flightgame/landing/runwayTrace";
import { joltFt } from "@/components/flightgame/feel";
import { celebrationOf } from "@/components/flightgame/landing/celebration";
import CalloutChips from "@/components/flightgame/failures/CalloutChips";
import DebriefDeck from "@/components/flashcards/DebriefDeck";
import GpwsLight from "@/components/flightgame/failures/GpwsLight";
import { bestLike, type FailureMode } from "@/components/flightgame/failures/history";
import { failureHistoryStore, noteFailure } from "@/components/flightgame/failures/historyStore";
import {
  LANDING_GAME,
  RECORD_INIT,
  landingGameAutoflight,
  landingGameStart,
  landingReport,
  LANDING_START_RA_FT,
  landingStartIn,
  rankingCheck,
  reportDue,
  type LandingRecord,
  type LandingReport,
  type Touchdown,
} from "@/sim/game/landing";
import { flowFlying, flowInit, flowStep, type ChallengeFlow, type FlowEvent } from "@/sim/game/challengeFlow";
import {
  approachFacts,
  approachFactsSoFar,
  approachInit,
  approachStep,
  debriefOf,
  type ApproachFacts,
  type ApproachRecord,
} from "@/sim/game/approach";
import { autoflightData, dhFlag, pfdData, pfdLive, type FmaMemory } from "@/components/flightgame/pfd/pfdData";
import { ATTN_CONTROLS, NO_ATTENTION, type FwcOut, type FwcSounds, type FwcState } from "@/sim/aircraft/fwc";
import { parseStartParams } from "@/components/flightgame/setup/choices";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { useGameSound } from "@/components/flightgame/sound/useGameSound";
import { COCKPIT, COLORS, GLARESHIELD, INK } from "@/components/flightgame/theme";
import { DeviceLook } from "@/components/ui/scheme";
import { gradient } from "@/components/ui/gradient";
import Module from "@/components/flightgame/controls/Module";
import { flightPathAngle, groundSpeed, noseHeading, verticalSpeed } from "@/sim/aircraft/kinematics";
import type { AutobrakeMode } from "@/sim/aircraft/profile";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { flareFtOf, gameProfile } from "@/sim/aircraft/profiles/game";
import type { AircraftState } from "@/sim/aircraft/state";
import { overspeedWarning, type OverspeedLimit } from "@/sim/aircraft/warnings";
import { AF_CONTROLS, type AutoflightContext, type AutoflightOutput } from "@/sim/autoflight/autoflight";
import type { AutoflightState } from "@/sim/autoflight/types";
import type { Command } from "@/sim/content/schema";
import { failureReport, type FailureReport } from "@/sim/failures/assess";
import { DRILLS, drillPlan, surprisePlan } from "@/sim/failures/catalog";
import { failureAlerted, failureInit, type FailureRun } from "@/sim/failures/engine";
import { gpwsDrillStart } from "@/sim/failures/gpwsStarts";
import { profileStore } from "@/components/tester/store";
import { PillButton, TextLink } from "@/components/ui/Ink";
import { adrTasKt, airDataEcam, pfKtOf, speedAutoflight, speedStartState, type AirDataOut, type Side } from "@/sim/failures/airdata";
import { stallAutoflight, stallBuffet, stallStartState, vswKt } from "@/sim/failures/stall";
import { egpwsAutoflight, egpwsStartState, type TerrainAlert } from "@/sim/failures/terrain";
import { isFailureId, isGpwsCautionId, type CalloutId, type WsAhead } from "@/sim/failures/types";
import { pwsPlot } from "@/sim/failures/windshear";
import { REPLAY_INIT, replayStep, replayTrack, type ReplayRecord, type ReplayTrack } from "@/sim/game/replay";
import { gameTick, type GameSetup } from "@/sim/game/tick";
import {
  efisFdCommands,
  flightGameStart,
  gameAutoflight,
  gameCoupledAutoflight,
  gameCoupledStart,
  gameStartPlan,
  type GameStart,
} from "@/sim/headless/scenarios";
import type { RaSectors, TrafficPlot } from "@/sim/world/traffic";
import { KT_TO_MS, MS_TO_FPM, MS_TO_KT, R2D } from "@/sim/units";
import { isa, tasToCas } from "@/sim/world/atmosphere";
import { GAME_ILS, GAME_RUNWAY_ID, TURN_DEG, turnWind } from "@/sim/world/runways";
import { CALM, windFrom, windInit, type Turbulence, type WindState } from "@/sim/world/wind";

// The A320 of the training session: slats and flaps, gear, speedbrakes,
// reversers and autobrake. The A350 has the same speeds, levers and limits,
// which are what is read from here, and answers more slowly: `model` in the
// screen is the chosen aircraft's own (sim/aircraft/profiles/game.ts).
const AIRCRAFT = A320CEO_CFM56;
const JOY_DETENTS = { cl: AIRCRAFT.leverCl, mct: AIRCRAFT.leverMct };

// ~10 Hz redraw of the displays on a 60 Hz physics loop; the PFD's moving
// parts move every frame (pfd/live.ts).
const HUD_EVERY_N_FRAMES = 6;
const SOUND_EVERY_N_FRAMES = 3; // 20 Hz sound updates
// The speed trend arrow shows the airspeed's rate smoothed over about this
// long, so it does not flick with every gust (estimate).
const TREND_TAU_S = 1.5;
// The runway, as on the setup screen.
const RUNWAY_ID = GAME_RUNWAY_ID;
// The ND's wind, smoothed as the ADIRS's over about this long (estimate),
// so the gusts and turbulence do not flick its figures.
const ND_WIND_TAU_S = 3;
const ND_MODE_NAME: Record<NdMode, string> = { LS: "LS", NAV: "NAV", ARC: "ARC" };
// The EFIS knobs and the levers' heights (their captions under them), for
// the layouts that place them (padLandscape.ts).
const EFIS_KNOBS = {
  modeLabels: ND_MODES.map((m) => ND_MODE_NAME[m]),
  modeAngles: modeAngles(ND_MODES.length),
  rangeLabels: ND_RANGES.map(String),
  rangeAngles: rangeAngles(ND_RANGES.length),
};
const LEVERS = {
  speedbrake: (w: number) => speedbrakeLeverHeight(w) + CAPTION_H,
  flaps: (w: number) => flapsLeverHeight(w) + CAPTION_H,
  gear: (w: number) => gearPlacardHeight(w) + CAPTION_H,
};

// af and t: the autoflight's state and the game's time, for the FCU's
// windows and the FD pushbuttons' lights at its ends.
// altLaw: the flight controls in alternate law (a failure's).
// isis: the standby instrument's airspeed (ADR 3's probe) and altitude, in
// the UNRELIABLE SPEED drill.
type Hud = {
  flaps: number;
  speedbrake: number;
  spoilersArmed: boolean;
  stickX: number;
  stickY: number;
  pfd: PFDData;
  panel: PanelData;
  nd: NdData;
  af: AutoflightState;
  t: number;
  altLaw: boolean;
  isis: { kt: number; altFt: number } | null;
};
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
      flaps: s.flapsLever,
      speedbrake: s.speedbrakeLever,
      spoilersArmed: s.spoilersArmed,
      stickX: s.stickX,
      stickY: s.stickY,
      af: af.af,
      t,
      altLaw: false,
      isis: null,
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
// bottom of its share, so the pedestal is all controls, in three columns
// (decided 13 Dec 2026, the user, from a sketch on a screenshot; the stick
// was over the three levers in a row from 16 Nov 2026): the thrust
// quadrant full height on the left; in the middle the levers, the
// speedbrake and the flaps side by side at one size (25 Dec 2026, the
// user; the flaps over the gear on the right until then, the gear lever now
// beside the PFD under AUTO BRK); the stick's panel full height on the right (PHONE_STICK_W, the
// stick's full travel at least). The ECAM strip lies at the foot of the screen,
// under the controls, and the cockpit is shorter by PHONE_VIEW_GAIN of the
// height, which the windshield takes (decided 18 Nov 2026, the user, from
// a screenshot).
const PHONE_PFD_SHARE = 0.515;
const PHONE_VIEW_GAIN = 0.05;
const PHONE_THRUST_W = 0.28; // of the width (0.31 until 13 Dec 2026)
const PHONE_THRUST_H = 0.92; // of the pedestal height, stretched to it
const PHONE_STICK_W = 0.42; // the stick's column, of the width
// The refined cockpit (decided 14 Dec 2026, the user, from a picture; COCKPIT
// in theme.ts): in a phone's portrait the coaming round the FCU rises
// COAMING_RISE over the panel's top with rounded corners, the displays sit
// PANEL_GAP lower so the PFD's bezel shows whole under it, and each of the
// pedestal's columns is a rounded module (controls/Module.tsx), its
// contents MODULE_PAD inside it.
const COAMING_RISE = 6;
const COAMING_RADIUS = 34;
const PANEL_GAP = 10;
const MODULE_PAD = 4;
const MODULE_GAP = 3; // round each module, so 6 between two
// The speedbrake's share of the levers' column on an iPad: its words are short, the
// flaps' longest ("FLAPS FULL").
const SPEEDBRAKE_SHARE = 0.38;
const LEVER_GAP = 4; // between the flaps and the gear
// Landscape on an iPad: padLandscape.ts (14 Dec 2026, the view first; from
// 7 Dec 2026 sketch 1 of four, "Dual centre-by-side": the glareshield across
// the screen over the displays, the ECAM strip and the rudder under them,
// the gear and flaps beside the stick). A phone's landscape is its own
// since 14 Dec 2026 (phoneLandscape.ts: the displays first).
// The rudder slider (controls/RudderSlider.tsx; 7 Dec 2026, the user): in
// portrait over the ECAM strip, in landscape at the foot of the thrust
// levers' side (phoneLandscape.ts, padLandscape.ts); its height, pt.
const RUDDER_H = 38;
const RUDDER_MAX_W = 420;
// A phone's portrait (21 Dec 2026, the user, on a picture of it): the rudder
// in the left half of its row, its knob bigger, so the row a little taller.
const PORTRAIT_RUDDER_H = 50;
// With a LOSS OF BRAKING's panel the BRAKES pad takes this share of the
// rudder's row, on its left.
const TOE_SHARE = 0.4;
const PEDALS_GAP = 12;
// A phone's landscape: the gear lever's share of its column at most, where
// the gear and the flaps cannot both have their own height.
const PL_GEAR_SHARE = 0.42;
const LAND_GAP = 8;
// The UNRELIABLE SPEED drill's standby instrument (pfd/Isis.tsx; 8 Dec
// 2026). A phone's landscape: right of the ND (phoneLandscape.ts); an
// iPad's: at the head of the stick's console (padLandscape.ts). Portrait:
// at the head of the stick's column, ISIS_PED of its height at most, the
// stick's panel under it. STICK_ZONE_MIN is the stick's full travel across
// (Sidestick's 64 dp at 0.85 of the half width), which the stick's column
// keeps in portrait.
const STICK_ZONE_MIN = 152;
const ISIS_MIN = 44; // smaller, it is not shown
const ISIS_PED = 0.45;
// iPad (an iOS window at least TABLET_MIN both ways; decided 18 Nov 2026,
// the user: the iPhone's layouts, with the PFD and the ND side by side).
// Portrait: PAD_VIEW_SHARE of the height in view under the bar, then the
// two displays, squares of half the width (smaller in a short window, so
// the pedestal keeps PAD_PED_MIN of the height), the pedestal, and the
// ECAM strip, PAD_STRIP_SHARE. Landscape: padLandscape.ts. Narrower
// windows (Split View) and other platforms have a phone's layout.
const TABLET_MIN = 600;
const PAD_VIEW_SHARE = 0.17;
const PAD_PED_MIN = 0.36;
const PAD_STRIP_SHARE = 0.065;
const STICK_KNOB_TABLET = 140; // the stick's knob at most, pt
const PAD = 4;
// The live 3D cockpit's controls (styles.lookControls): cockpit/foot.ts.
const LOOK_KNOB_GAP = 8; // the rudder knob over the levers, in landscape
const BEZEL = 5; // margin round the ECAM strip
// A phone's portrait: the ECAM strip's columns either side of the PFD
// (EcamColumn): their width at least, the room they take from the PFD's
// side margin besides it (the bezel's), their gap from the screen's edge
// and the PFD's, and from the row's foot.
const PANEL_SIDE_W = 62;
const PANEL_SIDE_INSET = 2;
const PANEL_SIDE_PAD = 6;
const PANEL_SIDE_FOOT = 2;
const PANEL_SIDE_GAP = 6; // AUTO BRK to the landing gear lever's module
const GEAR_MODULE_PAD = 2;
// A phone's portrait (21 Dec 2026, the user, from a picture of a
// three-dimensional A320 cockpit): the window's frame round the windshield,
// pt: the header over it (under the status bar where it is deeper), a thin
// post on the left and the pillar on the right, the opening's corners
// rounded.
const WINDOW_FRAME = { top: 14, left: 6, right: 16, radius: 26 };
// A slim bar over the windshield's sky holds the page dots and the game
// buttons (sound, reset, close), so the instruments show only the
// aircraft; each sits on a dark capsule (BarCapsule).
const BAR_H = 40;
const BAR_H_TABLET = 48;
const BAR_BUTTON = 30;
const BAR_BUTTON_TABLET = 36;
// On a phone the ND (with its EFIS knobs under it) takes the PFD's place,
// and back, at a swipe across the display (decided 7 Nov 2026, the user: a
// swipe either way, no button), sliding in from the side the finger left;
// page dots show which is up. An iPad shows the two side by side.
const SWIPE_PX = 50; // a swipe this far, or
const SWIPE_SPEED = 500; // this fast (px/s), turns the page
const SLIDE_MS = 220;
// The windshield's outside view (decided 7 Nov 2026, the user: always on,
// over the PFD, which gives it a fifth of its height).
//
// Portrait (decided 11 Nov 2026, from the user's sketch on a screenshot:
// the black round the top of the PFD and the black bars at the top and the
// bottom of the screen should be outside view): the view runs from the top
// edge of the screen, under the status bar's place and the game's bar, down
// to the glareshield's edge over the displays (PFD_SILL, outside/sill.ts).
// It is one canvas lying over the top of the displays' row, clear below
// that edge, so the PFD and the ND both slide under it. The instruments and
// the controls sit lower by the home indicator's inset, less HOME_RESERVE.
// In landscape the view runs across the whole top of the screen.
const WINDSHIELD_SHARE = 0.2;
// The strip the home indicator lies in stays clear of the controls (on a
// phone the black under the ECAM strip, on an iPad pedestal plate): a thumb
// landing there would start the system's swipe home.
const HOME_RESERVE = 14;
// The ND's first line of text starts this far (its design units) inside
// its left and right edges: kept below the glareshield's fall.
const ND_TEXT_INSET = 28;
// Over a pair of displays the edge runs level to this far (design units)
// inside their outer edges, so the ND's top lines stay in view.
const PAIR_FALL_INSET = ND_TEXT_INSET;
// In portrait the edge is never this deep (design units below its top) on
// the screen: its shoulders fall on to the screen's sides.
const PORTRAIT_DROP = 400;
// The first time (hints.ts): how to reach the ND, then the way back. Under
// the bar, over the windshield (in landscape, at its top), clear of the
// instruments.
const HINT_AFTER_MS = 1500;
const HINT_FOR_MS = 5000;
const HINT_BACK_FOR_MS = 5000;
const NOTICE_GAP = 6; // under the bar
// The FCU on the glareshield (fcu/glareshield.ts; decided 21 Nov 2026, the
// user, from three sketches: "A, Airbus glareshield"), never over the
// windshield. Portrait: whole, on a strip under the windshield's edge, the
// displays lower by the strip and the pedestal shorter by it; it keeps
// GS_SIDE clear of the screen's sides. Landscape: its halves either side of
// the PFD, GS_GAP from it and the screen's sides, on the strip across the
// top of the side plates, the controls lower by it.
const GS_SIDE = 12;
const GS_GAP = 8;
// Reset and close end the approach. In flight each asks first (decided 14
// Nov 2026, from the design critique: the two sit side by side and a slip
// of the thumb ended the approach); on the ground and after a crash they
// act at once. In the app the question is a native alert, the game paused
// under it (decided 18 Nov 2026, the user: "Exit to menu" and "Cancel"); on
// the web, which has none, a second tap within CONFIRM_MS.
const CONFIRM_MS = 3500;
const ASKING = { reset: "Tap again to restart the approach", close: "Tap again to leave the approach" } as const;
const DECK_FAILED = "3D cockpit unavailable, flying the 2D panel";
const ALERT = {
  reset: { title: "Restart the approach?", confirm: "Restart approach" },
  close: { title: "Leave the approach?", confirm: "Exit to menu" },
} as const;
// Under the bar's text and buttons, over the windshield's sky.
const BAR_SHADE = {
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.15) 70%, rgba(0, 0, 0, 0) 100%)",
} as ViewStyle;
// The web page under the cockpit: no browser gestures (scroll, pinch zoom)
// or text selection while the thumbs are on the controls.
const NO_BROWSER_GESTURES = (Platform.OS === "web" ? { touchAction: "none", userSelect: "none" } : {}) as ViewStyle;

// The coaming round the FCU, lit from above (COCKPIT).
const COAMING_SHADE = gradient(`linear-gradient(180deg, ${COCKPIT.coamingTop} 0%, ${COCKPIT.coamingBottom} 100%)`);
// The instrument panel and the pedestal, lit from above (21 Dec 2026, the
// three-dimensional cockpit).
const PANEL_SHADE = gradient(`linear-gradient(180deg, ${COCKPIT.panelTop} 0%, ${COCKPIT.panelBottom} 100%)`);
const PEDESTAL_SHADE = gradient(`linear-gradient(180deg, ${COCKPIT.pedestalTop} 0%, ${COCKPIT.pedestal} 100%)`);

// The pedestal's top edge, in the shadow of the instrument panel.
const SHADE = gradient("linear-gradient(180deg, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0) 100%)");

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type StartParams = {
  dist?: string;
  angle?: string;
  side?: string;
  wind?: string;
  turb?: string;
  vis?: string; // an old visibility preset (CLEAR, HAZE, MINIMA, FOG)
  ceil?: string; // the ceiling in feet, or "none"; the visibility follows it
  rain?: string;
  timeOfDay?: string;
  sens?: string;
  inset?: string; // the web preview of a phone's layout, see previewInsets
  ipad?: string; // "1": the web preview of the iPad's layout (iOS only otherwise)
  // "landing": the landing game (sim/game/landing.ts); "career" and
  // "daily": a Career level or the Daily Challenge, the landing game in
  // their own conditions (landing/games.ts); "drill": a memory-item drill
  mode?: string;
  level?: string; // the Career level, with mode=career (or a drill's, with mode=drill)
  failure?: string; // the drill's failure (sim/failures/catalog.ts), with mode=drill
  fail?: string; // "surprise": a failure may come on the approach (the setup's choice)
};
const TURBULENCE: Turbulence[] = ["NONE", "LIGHT", "MODERATE"];

// The start from the route's parameters (dist, angle, side, and the tower's
// wind as "130/15G25" with the turbulence), if any.
const parseStart = (p: StartParams): GameStart | undefined => parseStartParams(p);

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
const newWeather = (seed?: number): WindState => windInit(seed ?? Math.floor(Math.random() * 2 ** 32));
// A surprise on the game's default start (no setup): 12 NM out.
const DEFAULT_SURPRISE_START: GameStart = { distNm: 12, angleDeg: 0, side: "R" };
// The callout chips' and the windshear messages' state, as last given; the
// TCAS drill's traffic and its RA's sectors.
type FailureShow = {
  windshear: boolean;
  wsAhead: WsAhead | null;
  pwsIcon: boolean;
  traffic: TrafficPlot | null;
  raSectors: RaSectors | null;
  terrain: TerrainAlert;
};
const NO_FAILURE_SHOW: FailureShow = {
  windshear: false,
  wsAhead: null,
  pwsIcon: false,
  traffic: null,
  raSectors: null,
  terrain: null,
};

export default function FlightGameScreen({ round }: { round?: Round }) {
  const router = useRouter();
  const [layout, setLayout] = useState({ w: 0, h: 0 }); // the whole window

  const stickRef = useRef<SidestickValue>({ x: 0, y: 0 });
  // The start chosen on the setup screen; without one, level at 3,000 ft on
  // the localizer, clean (headless twin: a320-game-approach). Ground
  // spoilers armed and autobrake LO either way.
  const { dist, angle, side, wind, turb, vis, ceil, rain, timeOfDay, sens, inset, ipad, mode, level, failure, fail } =
    useLocalSearchParams<StartParams>();
  // The landing game: 340 ft, the A/THR on VAPP, flying at once, and a
  // report after the touchdown; the Challenge calm and clear, a Career
  // level or the Daily Challenge in its own wind and cloud (the day's as
  // the game opened).
  const scenario = round?.scenario;
  const [game] = useState(() => scenario ? gameFor(scenario) : landingGameOf(mode, level));
  const [shared, setShared] = useState<{ invite: Invite; facts: LandingFacts } | undefined>();
  const [previous, setPrevious] = useState<Attempt[]>([]);
  const [attemptNumber, setAttempt] = useState(0);
  const [matchReason, setMatchReason] = useState<string | null>(null);
  const event = round?.week && !round.challenge ? weeklyEvent(round.week) : null;
  const contestTitle = event?.title ?? "Your controls";
  const landing = game !== null;
  // A drill flown as a Career level: kept with its debrief.
  const drillLevel = mode === "drill" ? (levelById(level)?.id ?? null) : null;
  // A memory-item drill (Home's Memory items): its own start, its failure;
  // or a surprise failure on the chosen approach (the setup's choice).
  const drillId = mode === "drill" && isFailureId(failure) ? failure : null;
  // The side the player flies from in a drill that cares (UNRELIABLE
  // SPEED: their PFD's ADR, their AP): their Profile's seat; the first
  // officer's without one (the game's sidestick is the right seat's).
  const [pfSide] = useState((): Side => (profileStore.get()?.role === "Captain" ? 1 : 2));
  const surprise = !round && !landing && drillId === null && fail === "surprise";
  const safeArea = useSafeAreaInsets();
  const insets = useMemo(() => ({ ...safeArea, ...previewInsets(inset) }), [safeArea, inset]);
  // Ranked starts and drills keep their own conditions, even on a hand-edited link.
  const conditions = useMemo(() => game || drillId ? DAYLIGHT : conditionsOf(scenario ?? { rain, timeOfDay }),
    [game, drillId, scenario, rain, timeOfDay]);
  const outsideWeather = useMemo(() => {
    if (game) return approachWeather(game.ceilingFt, conditions);
    if (scenario) return approachWeather(scenario.ceiling ?? null, conditions);
    if (drillId) return approachWeather(DRILLS[drillId].ceilingFt, conditions);
    const ceiling = parseCeiling(ceil);
    return approachWeather(ceiling === undefined ? ceilingOfPreset(parseVisibility(vis)) : ceiling, conditions);
  }, [ceil, vis, game, drillId, scenario, conditions]);
  const start = useMemo(
    () => scenario
      ? scenario.approach ?? landingStartIn(game!.wind)
      : game
        ? game.kind === "challenge"
          ? LANDING_GAME
          : landingStartIn(game.wind)
        : drillId
          ? DRILLS[drillId].start
          : parseStart({ dist, angle, side, wind, turb }),
    [game, drillId, dist, angle, side, wind, turb, scenario]
  );
  // The windshield's weather with the tower's wind, for its windsock.
  const windshieldWeather = useMemo((): typeof outsideWeather & { wind?: { fromDeg: number; speedKt: number } } => {
    const w = start?.wind;
    return w ? { ...outsideWeather, wind: { fromDeg: w.fromDeg, speedKt: w.speedKt } } : outsideWeather;
  }, [outsideWeather, start]);
  // The same for the landing's film, whose frame is the scenery's (sim/game/replay.ts).
  const filmWeather = useMemo(
    () => windshieldWeather.wind ? { ...windshieldWeather, wind: turnWind(windshieldWeather.wind, -TURN_DEG) } : windshieldWeather,
    [windshieldWeather]
  );
  // A drill that starts coupled on the ILS (the TCAS drill): AP1, the FDs
  // and the A/THR on, the levers in CL.
  const coupled = drillId !== null && DRILLS[drillId].coupled === true;
  // A drill that starts as the Challenge does (LOSS OF BRAKING): 340 ft,
  // stable, the A/THR active; without its report.
  const challengeStart = landing || (drillId !== null && DRILLS[drillId].challengeStart === true);
  // A drill that starts on radar vectors (EGPWS): in cloud, AP1 in HDG and
  // V/S toward a wrong altitude, the speedbrakes out, a hill ahead.
  const vectors = drillId !== null && DRILLS[drillId].vectorsStart === true;
  // A GPWS caution drill: its own situation on final (gpwsStarts.ts).
  const gpwsDrill = drillId !== null && isGpwsCautionId(drillId) ? drillId : null;
  const gpwsStart = useMemo(() => (gpwsDrill ? gpwsDrillStart(gpwsDrill) : null), [gpwsDrill]);
  // A drill that starts slow at idle in alternate law (STALL RECOVERY): in
  // cloud, the AP, the FDs and the A/THR off, in a turn, the speedbrakes out.
  const stall = drillId !== null && DRILLS[drillId].stallStart === true;
  // A drill that starts descending on vectors (UNRELIABLE SPEED): in
  // cloud, AP1 in V/S and the A/THR in SPEED, CONF 1, the speedbrakes out.
  const speedDrill = drillId !== null && DRILLS[drillId].speedStart === true;
  // The aircraft chosen on Home, its flight model and where its flare begins.
  const aircraft = useGameAircraft();
  const model = gameProfile(aircraft);
  const flareFt = flareFtOf(aircraft);
  const startState = useCallback(
    () =>
      gpwsStart
        ? gpwsStart.state
        : challengeStart
        ? landingGameStart(model, start ?? LANDING_GAME)
        : speedDrill
          ? speedStartState()
          : stall
          ? stallStartState()
          : vectors
            ? egpwsStartState()
            : coupled && start
              ? gameCoupledStart(start)
              : flightGameStart(start),
    [gpwsStart, challengeStart, speedDrill, stall, vectors, coupled, start, model]
  );
  // What Statistics calls this flight's landing (landing/history.ts).
  const historyLabel = useMemo((): { kind: LandingKind; title: string; detail: string; level?: string; day?: string } => {
    if (game)
      return {
        kind: game.kind,
        title: game.title,
        detail: game.detail,
        ...(game.level ? { level: game.level.id } : {}),
        ...(game.day ? { day: game.day } : {}),
      };
    if (drillId) return { kind: "approach", title: whereShort({ dist: DRILLS[drillId].start.distNm, angle: 0, side: "R" }), detail: "Memory items drill, calm" };
    if (!start) return { kind: "approach", title: "Approach", detail: "Level at 3,000 ft on the localizer" };
    const ceiling = parseCeiling(ceil);
    const turbulence = TURBULENCE.find((t) => t === turb) ?? "NONE";
    return {
      kind: "approach",
      title: whereShort({ dist: start.distNm, angle: start.angleDeg, side: start.side }),
      detail: [
        windLabel(start.wind ?? CALM),
        turbulenceText(turbulence).toLowerCase(),
        ...(ceiling === undefined ? [] : [ceiling === null ? "no ceiling" : `cloud ${ceiling.toLocaleString("en-GB")} ft`]),
      ].join(" · ") + conditionsSuffix(conditions),
    };
  }, [game, drillId, start, ceil, turb, conditions]);
  // The stick's sensitivity: the start's (Setup's launches carry it), else
  // Profile's, saved with the setup's choices (the Challenge, the drills
  // and the Ranking's launches carry none: until 1 Dec 2026 they flew at
  // the default whatever Profile said).
  const travelScale = TRAVEL_SCALE[parseSensitivity(sens ?? savedChoices()?.sens)];
  const [first] = useState(startState);
  const stateRef = useRef<AircraftState>(first);
  const headingRef = useRef(noseHeading(first) * R2D); // unwrapped
  // The autoflight: a raw-data approach until TOGA starts a go-around.
  const autoflight = useMemo(
    () =>
      gpwsStart
        ? { af: gpwsStart.af, ctx: gpwsStart.ctx }
        : challengeStart
        ? landingGameAutoflight(start ?? LANDING_GAME)
        : speedDrill
          ? speedAutoflight(pfSide)
          : stall
          ? stallAutoflight()
          : vectors
            ? egpwsAutoflight()
            : coupled && start
              ? gameCoupledAutoflight(start)
              : gameAutoflight(start),
    [gpwsStart, challengeStart, speedDrill, pfSide, stall, vectors, coupled, start]
  );
  // Only the first unranked training landing can pause for coaching.
  const [guided] = useState(() => !round && game?.flareCue === true && howToLandDue() && !landingHistoryStore.get()?.length);
  const [lesson, setLesson] = useState<Lesson>(guided ? "practice" : "done");
  const lessonRef = useRef(lesson);
  // Keep the gesture callbacks stable as the prompt changes mid-drag.
  const teach = useCallback((e: LessonEvent) => {
    const next = advanceLesson(lessonRef.current, e, flareFt);
    if (lessonRef.current === next) return;
    lessonRef.current = next;
    setLesson(next);
  }, [flareFt]);
  const [flow, setFlow] = useState<ChallengeFlow>(() => flowInit(guided));
  const flowRef = useRef(flow);
  const send = useCallback((e: FlowEvent) => {
    const next = flowStep(flowRef.current, e);
    if (next === flowRef.current) return;
    flowRef.current = next;
    setFlow(next);
  }, []);
  useEffect(() => {
    if (!guided) return;
    if (flow.phase === "brief" && (lesson === "approach" || lesson === "done")) send({ type: "start" });
    if (flow.phase === "landed" || lesson === "done") noteHowToLandSeen();
  }, [guided, flow.phase, lesson, send]);
  const waiting = lesson === "flare" || lesson === "idle" || lesson === "hold";
  const highlightStick = lesson === "practice" || lesson === "centre" || lesson === "flare" || lesson === "hold";
  const recordRef = useRef<LandingRecord>(RECORD_INIT);
  const reportedRef = useRef(false); // steps can run on until the screen stops them
  const [report, setReport] = useState<{
    report: LandingReport;
    firstLanding: boolean;
    touchdown: Touchdown;
    peakG: number;
    bounced: boolean;
    subtitle: string;
    check: { g: number | null; why: string | null };
    bestBefore: number | null;
    // A Career level's (progress/career.ts): its stars, a better best or a
    // level opened to celebrate, and the level it opened. A new rank
    // celebrates too, but leaves the subtitle out of the light (newBest).
    stars?: number;
    newBest: boolean;
    celebrate: boolean;
    opened: string | null;
    awards: Awards;
    earlier: ReturnType<typeof earlierOf>; // the touchdowns before it, on its runway
  } | null>(null);
  // The Challenge's line for the world ranking (the Daily's its own).
  const ranking = useReportRanking(!round && game?.kind === "challenge" ? report : null);
  const dailyLine = useDailyLine(!round && game?.kind === "daily" && game.day && report ? { check: report.check, day: game.day } : null);
  // The landing's replay (sim/game/replay.ts): recorded on every flight,
  // offered by whichever debrief ends one that touched down, played over it.
  const replayRef = useRef<ReplayRecord>(REPLAY_INIT);
  const [replay, setReplay] = useState<ReplayTrack | null>(null);
  const [ghost, setGhost] = useState<ReplayTrack | null>(null);
  // An approach (not the landing game): its recorder from the start, and
  // the debrief once it has ended (sim/game/approach.ts), kept in the
  // Approach tab's log.
  const ceilingFt = outsideWeather.cloudBaseFt ?? null;
  const approachContext = useMemo(
    () => ({ p: model, vappKt: autoflight.ctx.perf.vappKt, approachWind: autoflight.ctx.perf.approachWind }),
    [autoflight, model]
  );
  const [firstApproach] = useState(() => approachInit(approachContext, first, { ceilingFt }));
  const approachRef = useRef<ApproachRecord>(firstApproach);
  const [debrief, setDebrief] = useState<ApproachFacts | null>(null);
  const debriefShown = useMemo(() => (debrief ? debriefOf(debrief) : null), [debrief]);
  // Shown, or kept on leaving: the landing's report (reportedRef, for
  // Statistics) comes at its own time.
  const debriefedRef = useRef(false);
  // Into the log with the setup it was flown in (a start from Setup; the
  // game's address without one has nothing to fly again).
  const noteApproach = useCallback(
    (facts: ApproachFacts) => {
      if (!start || round) return;
      const { turbulence = "NONE", ...wind } = start.wind ?? CALM;
      logApproach({ dist: start.distNm, angle: start.angleDeg, side: start.side, wind, turbulence, ceilingFt, ...customConditions(conditions) }, facts);
    },
    [start, ceilingFt, round, conditions]
  );
  const afRef = useRef<AutoflightOutput>({ af: autoflight.af });
  // The failure on this approach, if any (sim/failures): a drill's (W/S
  // AHEAD's caution drawn to turn into the warning or not), or a surprise
  // drawn for each approach (none at all a quarter of the time).
  const newFailure = useCallback((): FailureRun | null => {
    if (drillId) return failureInit(drillPlan(drillId, { seed: Math.floor(Math.random() * 2 ** 31), pfSide }));
    if (!surprise) return null;
    const plan = surprisePlan(start ?? DEFAULT_SURPRISE_START, Math.floor(Math.random() * 2 ** 31));
    return plan ? failureInit(plan) : null;
  }, [drillId, surprise, start, pfSide]);
  const [firstFailure] = useState(newFailure);
  const failureRef = useRef<FailureRun | null>(firstFailure);
  const failureShowRef = useRef<FailureShow>(NO_FAILURE_SHOW);
  // UNRELIABLE SPEED's air data, as the last step left it.
  const airDataRef = useRef<AirDataOut | null>(null);
  // The callout chips tapped, for the next step; the chips on the screen.
  const tapsRef = useRef<CalloutId[]>([]);
  const [chips, setChips] = useState<CalloutId[] | null>(null);
  // The GPWS caution drills: the GPWS/G/S pushbutton's light, as last given.
  const gpwsLitRef = useRef<"GPWS" | "G/S" | null>(null);
  const [gpwsLit, setGpwsLit] = useState<"GPWS" | "G/S" | null>(null);
  const chipsKeyRef = useRef("");
  // One call: the chips go at once (the step that takes the tap ends them
  // too; their key is left as it is, so a step before it does not bring
  // them back).
  const onCallout = useCallback((id: CalloutId) => {
    tapsRef.current.push(id);
    setChips(null);
  }, []);
  // The failure's debrief, the drill's best before it.
  const failureReportedRef = useRef(false);
  const [failureDebrief, setFailureDebrief] = useState<{
    report: FailureReport;
    best: number | null;
    newBest: boolean;
  } | null>(null);
  const failureMode: FailureMode = drillId ? "drill" : "surprise";
  const gameSetup = useMemo(
    (): GameSetup => ({ p: model, wind: start?.wind ?? CALM, ctx: autoflight.ctx, vappKt: autoflight.ctx.perf.vappKt }),
    [start, autoflight, model]
  );
  const flying = (landing ? flowFlying(flow) && report === null : debrief === null) && failureDebrief === null;
  // The presses, for the next step: the FD pushbuttons at the FCU's ends
  // (each its own side's FD, as in the aircraft) and the FCU's knobs and
  // pushbuttons; the LS pushbuttons (the PFD's LS scales, on at the start,
  // raw data).
  const commandsRef = useRef<Command[]>([]);
  const [lsOn, setLsOn] = useState(true);
  // The takeover pushbutton: the autopilot off. On the tilt control's
  // panel only since 21 Dec 2026 (the user: the stick's panel without it);
  // flying the stick, the FCU's AP pushbuttons take the autopilot off.
  const onTakeover = useCallback(() => {
    commandsRef.current.push({ press: AF_CONTROLS.AP_DISC });
  }, []);
  const onLs = useCallback(() => setLsOn((v) => !v), []);
  // The glareshield's ends (fcu/glareshield.ts): FD1 and FD2, the LS
  // pushbuttons, MASTER WARN and MASTER CAUT.
  const onGsEnd = useCallback(
    (pb: GsEnd) => {
      if (pb === "FD1" || pb === "FD2") commandsRef.current.push(...efisFdCommands(afRef.current.af, pb === "FD1" ? 1 : 2));
      else if (pb === "LS1" || pb === "LS2") onLs();
      else commandsRef.current.push({ press: pb === "MASTER_WARN" ? ATTN_CONTROLS.MASTER_WARN : ATTN_CONTROLS.MASTER_CAUT });
    },
    [onLs]
  );
  // The FCU's close-up (fcu/FcuZoom.tsx): a tap on the panel's empty
  // space brings it closer, `x` the tapped point; `closing` while it goes
  // back; `landscape` the orientation it opened in.
  const [zoom, setZoom] = useState<{ x: number; closing: boolean; landscape: boolean } | null>(null);
  const zoomLandscape = layout.w > layout.h;
  const onFcuBackground = useCallback(
    (e: BackgroundTouch) => {
      if (e.phase !== "tap") return;
      detent();
      setZoom({ x: e.x, closing: false, landscape: zoomLandscape });
    },
    [zoomLandscape]
  );
  const onZoomClose = useCallback(() => setZoom((z) => (z ? { ...z, closing: true } : z)), []);
  const onZoomClosed = useCallback(() => setZoom(null), []);
  // The warning computer's lights, as last drawn.
  const [attn, setAttn] = useState({ warn: false, caut: false });
  const attnRef = useRef(attn);
  const fmaRef = useRef<FmaMemory | null>(null);
  const dhSinceRef = useRef<number | null>(null);
  const overspeedRef = useRef<OverspeedLimit | null>(null);
  const timeRef = useRef(0);
  const taxiStartRef = useRef<number | null>(null);
  // The last touchdown, for the windshield's jolt (feel.ts).
  const joltRef = useRef<{ t0: number; sinkFpm: number } | null>(null);
  // Base training's flare cue (landing/cue.ts), as the HUD last gave it.
  const cueRef = useRef<FlareCue>(null);
  const [cue, setCue] = useState<FlareCue>(null);
  // The FCU (fcu/; decided 20 Nov 2026, the user): its altitude knob's
  // steps, and the values its knobs pre-select, shown in its windows until
  // they lapse (fcu/display.ts).
  const [altStep, setAltStep] = useState<100 | 1000>(100);
  const [presets, setPresets] = useState<FcuPresets>({});
  const presetsRef = useRef<FcuPresets>({});
  const putPresets = useCallback((next: FcuPresets) => {
    presetsRef.current = next;
    setPresets(next);
  }, []);
  const onFcuTurn = useCallback(
    (knob: FcuKnob, clicks: number) => {
      const s = stateRef.current;
      const now = {
        t: timeRef.current,
        speedTargetKt: afRef.current.speed?.kt ?? tasToCas(s.vTAS, -s.z) * MS_TO_KT,
        machNow: s.vTAS / isa(-s.z).a,
        vsFpm: verticalSpeed(s) * MS_TO_FPM,
        fpaDeg: flightPathAngle(s) * R2D,
      };
      const r = fcuTurn(knob, afRef.current.af, presetsRef.current, clicks, now, altStep);
      if (r.command) commandsRef.current.push(r.command);
      putPresets({ ...presetsRef.current, [knob]: r.preset });
    },
    [altStep, putPresets]
  );
  // A push or a pull takes the knob's pre-selection with it.
  const spend = useCallback(
    (knob: FcuKnob) => {
      const { [knob]: _gone, ...rest } = presetsRef.current;
      putPresets(rest);
    },
    [putPresets]
  );
  const onFcuPush = useCallback(
    (knob: FcuKnob) => {
      commandsRef.current.push(...fcuPush(knob, afRef.current.af));
      spend(knob);
    },
    [spend]
  );
  const onFcuPull = useCallback(
    (knob: FcuKnob) => {
      commandsRef.current.push(...fcuPull(knob, afRef.current.af, presetsRef.current, timeRef.current));
      spend(knob);
    },
    [spend]
  );
  const onFcuPress = useCallback((pb: FcuButton) => {
    commandsRef.current.push(...fcuPress(pb));
  }, []);
  const [firstWeather] = useState(() => newWeather(scenario?.seed));
  const initialSeed = useRef(firstWeather.rng);
  const weatherRef = useRef<WindState>(firstWeather);
  const trendRef = useRef(0); // the speed trend's smoothed rate, m/s²
  const windRef = useRef({ n: first.windN, e: first.windE }); // the ND's, smoothed
  // The ND's map: the route from the start, the ground speed of its turn.
  const route = useMemo(
    () => {
      const plan = start ? gameStartPlan(start) : null;
      return ndRoute(first, plan?.joinNm, plan ? plan.groundSpeedKt : groundSpeed(first) * MS_TO_KT, RUNWAY_ID);
    },
    [first, start]
  );
  const [display, setDisplay] = useState<DisplayPage>("PFD");
  // Where the next page comes from: "left" a swipe to the left (it comes in
  // from the right).
  const [slide, setSlide] = useState<"left" | "right">("left");
  const [ndMode, setNdMode] = useState<NdMode>("ARC");
  const [ndRange, setNdRange] = useState(ND_DEFAULT_RANGE);
  const thrustRef = useRef<number>(first.thrustCmd);
  const buffetTapRef = useRef(-Infinity); // the game's time of the last buffet tap
  const rudderRef = useRef(0); // the pedals, −1..1, right +
  // A LOSS OF BRAKING's brake controls (sim/failures/brakes.ts): the toe
  // brakes, 0..1; A/SKID & N/W STRG; the parking brake, on while held. The
  // panel shows from the touchdown, its needles at the HUD's rate.
  const pedalsRef = useRef(0);
  const askidOffRef = useRef(false);
  const parkRef = useRef(false);
  const [askidOff, setAskidOff] = useState(false);
  const [parkOn, setParkOn] = useState(false);
  const [brakeReadings, setBrakeReadings] = useState<BrakeReadings | null>(null);
  const flapsRef = useRef(first.flapsLever);
  const speedbrakeRef = useRef(first.speedbrakeLever);
  const armedRef = useRef(first.spoilersArmed);
  // An AUTO BRK pushbutton's press, for the next step.
  const autobrakePbRef = useRef<Exclude<AutobrakeMode, "OFF"> | null>(null);
  const gearRef = useRef(first.gearDown);
  const [gearDown, setGearDown] = useState(first.gearDown);
  // Remounts the levers on reset so their graphics match the new state.
  const [controlsKey, setControlsKey] = useState(0);
  const frameCountRef = useRef(0);
  const soundCountRef = useRef(0);
  const [muted, setMuted] = useState(false);
  // Hold the aircraft and mute its sound while a native alert asks.
  const [confirming, setConfirming] = useState(false);
  // The live 3D cockpit over the panel (cockpit/CockpitView.tsx): the
  // flight goes on, the thrust lever and the stick laid over it. The A350
  // opens on it; the A320, whose deck is the user's own model (23 Dec
  // 2026), on its 2D panel, the 3D button beside it.
  const livery = useGameLivery();
  const a350 = aircraft === "A350";
  const [looking, setLooking] = useState(a350);
  // Until the deck is drawn its loading screen covers it, and the flight
  // waits: the simulation and its sounds (23 Dec 2026, the
  // user). Each time it comes up, as it is made anew.
  const [replaying, setReplaying] = useState(false);
  const [deckUp, setDeckUp] = useState(false);
  const deckLoading = looking && !replaying && !deckUp;
  // A shared link opened during a flight (23 Dec 2026): its page over the
  // game, which waits.
  const covered = !useIsFocused();
  const paused = confirming || deckLoading || covered;
  // A new control view starts from the actual lever positions, without
  // generating a tactile event or resetting the aircraft.
  const [leverSync, setLeverSync] = useState(() => ({
    thrust: first.thrustCmd, flaps: first.flapsLever, speedbrake: first.speedbrakeLever, armed: first.spoilersArmed, n: 0, levers: 0,
  }));
  const reverseAvailable = useSharedValue(first.onGround);
  const onLook = useCallback((on: boolean) => {
    const positions = { thrust: thrustRef.current, flaps: flapsRef.current, speedbrake: speedbrakeRef.current, armed: armedRef.current };
    rudderRef.current = 0;
    setLeverSync(l => ({ ...positions, n: l.n + 1, levers: l.levers }));
    setDeckUp(false);
    setLooking(on);
  }, []);
  const onReplay = useCallback(() => {
    setDeckUp(false);
    setReplaying(true);
  }, []);
  const onReplayDone = useCallback(() => setReplaying(false), []);
  const onDeckUp = useCallback(() => setDeckUp(true), []);
  // No 3D here, or not in time: the 2D panel, and a word why.
  const [deckFailed, setDeckFailed] = useState(false);
  const onDeckFailed = useCallback(() => {
    onLook(false);
    setDeckFailed(true);
    AccessibilityInfo.announceForAccessibility(DECK_FAILED);
  }, [onLook]);
  useEffect(() => {
    if (!deckLoading) return;
    const t = setTimeout(onDeckFailed, DECK_WAIT_MS);
    return () => clearTimeout(t);
  }, [deckLoading, onDeckFailed]);
  useEffect(() => {
    if (!deckFailed) return;
    const t = setTimeout(() => setDeckFailed(false), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [deckFailed]);
  const { update: updateSound, say: sayFailure, reset: resetSound, crowd, hushCrowd } = useGameSound(model, muted || paused, autoflight.ctx.ils, conditions.rain);
  // Once a report or a debrief has stopped the flight: no sound updates
  // from the steps the loop still runs before it stops (they started the
  // engines again under the report), until the next flight.
  const hushedRef = useRef(false);
  // The warning computer (sim/aircraft/fwc.ts): its state, its last
  // output (the glareshield's lights), its sounds since the last sound
  // update.
  const fwcRef = useRef<FwcState | undefined>(undefined);
  const fwcOutRef = useRef<FwcOut | null>(null);
  const attentionRef = useRef<FwcSounds>(NO_ATTENTION);

  const [hud, setHud] = useState<Hud>(
    () => hudOf(first, noseHeading(first) * R2D, 0, { n: first.windN, e: first.windE }, route, { af: autoflight.af }, autoflight.ctx, null, null, 0).hud
  );
  // The PFD's moving parts: the last two steps' values, and what the
  // display shows between them (see useGameLoop).
  const [firstLive] = useState(() => pfdLive(first, noseHeading(first) * R2D, { af: autoflight.af }, AIRCRAFT));
  const liveRef = useRef({ prev: firstLive, cur: firstLive });
  const live = useSharedValue<PfdLive>(firstLive);

  const onStickChange = useCallback((v: SidestickValue) => {
    stickRef.current = v;
    if (lessonRef.current !== "done") teach({ type: "stick", x: v.x, y: v.y });
  }, [teach]);
  const onThrustChange = useCallback((t: number) => {
    thrustRef.current = t;
    if (lessonRef.current === "idle" && t <= AIRCRAFT.idleLeverMax) teach({ type: "idle", pull: stickRef.current.y });
  }, [teach]);
  const onRudderChange = useCallback((v: number) => {
    rudderRef.current = v;
  }, []);
  const onPedals = useCallback((v: number) => {
    pedalsRef.current = v;
  }, []);
  const onAskid = useCallback((off: boolean) => {
    askidOffRef.current = off;
    setAskidOff(off);
    detent(true);
  }, []);
  const onPark = useCallback((on: boolean) => {
    parkRef.current = on;
    setParkOn(on);
    if (on) detent(true);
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
  const onAutobrake = useCallback((mode: Exclude<AutobrakeMode, "OFF">) => {
    autobrakePbRef.current = mode;
  }, []);

  // The window's shape (the layout below works from these too).
  const isLandscape = layout.w > layout.h;
  const W = Math.max(0, layout.w - insets.left - insets.right);
  const safeH = Math.max(0, layout.h - insets.top - insets.bottom);
  // iPad (an iOS window at least 600 pt both ways): the same arrangement
  // with a smaller share for the PFD, a taller ECAM strip with its memos
  // and a larger sidestick. Narrow windows (Split View) and other
  // platforms keep the phone layout.
  // `ipad=1` on the game's address lays a large browser window out as an
  // iPad's, to check it and take its picture (the web only).
  const tablet = (Platform.OS === "ios" || (Platform.OS === "web" && ipad === "1")) && Math.min(W, safeH) >= TABLET_MIN;
  const wideL = isLandscape && !tablet; // phone landscape: phoneLandscape.ts
  const phone = !isLandscape && !tablet; // phone portrait: PHONE_PFD_SHARE
  // Tilt in landscape, on a phone or an iPad, unless the stick was chosen
  // (the choice kept for the next flight: landscapeControl.ts); until
  // readings come (a computer's browser has none), the stick.
  const control = landscapeControlStore.use() ?? "tilt";
  const wantTilt = isLandscape && control === "tilt";
  // A computer's joystick or a paired controller (controls/joystick.ts): it moves what the on-screen
  // controls do. The flaps' and the speedbrake's levers, moved a step at a
  // time, are drawn again where it leaves them (leverSync.levers).
  const joystick = useJoystick({
    active: !covered && report === null && debrief === null && failureDebrief === null,
    detents: JOY_DETENTS,
    now: useCallback(
      (): JoyNow => ({
        thrust: thrustRef.current,
        flaps: flapsRef.current,
        speedbrake: speedbrakeRef.current,
        armed: armedRef.current,
        gearDown: gearRef.current,
        onGround: stateRef.current.onGround,
      }),
      []
    ),
    onOrders: useCallback(
      (o: JoyOrders) => {
        if (o.stick) onStickChange(o.stick);
        if (o.thrust !== undefined) onThrustChange(o.thrust);
        if (o.rudder !== undefined) onRudderChange(o.rudder);
        if (o.brakes !== undefined) onPedals(o.brakes);
        if (o.disconnect) onTakeover();
        if (o.gearDown !== undefined) onGearChange(o.gearDown);
        if (o.flaps === undefined && o.speedbrake === undefined && o.armed === undefined) return;
        if (o.flaps !== undefined) onFlapsChange(o.flaps);
        if (o.speedbrake !== undefined) onSpeedbrakeChange(o.speedbrake);
        if (o.armed !== undefined) onSpoilersArm(o.armed);
        const positions = { flaps: flapsRef.current, speedbrake: speedbrakeRef.current, armed: armedRef.current };
        setLeverSync((l) => ({ ...l, ...positions, levers: l.levers + 1 }));
      },
      [onStickChange, onThrustChange, onRudderChange, onPedals, onTakeover, onGearChange, onFlapsChange, onSpeedbrakeChange, onSpoilersArm]
    ),
  });
  const tilt = useTilt({ active: wantTilt && joystick.name === null, landscape: true, scale: travelScale, onStick: onStickChange });
  const tiltOn = wantTilt && joystick.name === null && tilt.ready;
  const centreTilt = tilt.centre;
  // The button changes what it shows: TILT to the stick; STICK to tilt,
  // asking for the sensor first if it has not answered yet.
  const onTiltMode = useCallback(() => {
    if (tiltOn) {
      landscapeControlStore.set("stick");
    } else {
      if (!tilt.ready) tilt.request();
      landscapeControlStore.set("tilt");
    }
    detent(true);
  }, [tilt, tiltOn]);
  // Landscape kept while tilt flies; free again with the stick or on leaving.
  useEffect(() => {
    lockLandscape(tiltOn);
  }, [tiltOn]);
  useEffect(() => () => lockLandscape(false), []);
  // Neutral as each landing starts, once nothing holds it (the 3D
  // cockpit's loading screen): how the phone is held then.
  const attempt = landing ? flow.attempt : 0;
  const centredRef = useRef(0);
  useEffect(() => {
    if (paused || centredRef.current === attempt) return;
    centredRef.current = attempt;
    centreTilt();
  }, [attempt, paused, centreTilt]);

  useGameLoop(
    useCallback((dt: number) => {
      const stick = stickRef.current;
      const commands = commandsRef.current;
      commandsRef.current = [];
      const taps = tapsRef.current;
      tapsRef.current = [];
      const pb = autobrakePbRef.current ?? undefined;
      autobrakePbRef.current = null;
      // The step (sim/game/tick.ts): the wind and a failure's microburst,
      // the presses, the autoflight, the flight model, the recorders.
      const r = gameTick(
        {
          s: stateRef.current,
          af: afRef.current,
          weather: weatherRef.current,
          record: recordRef.current,
          failure: failureRef.current,
          fwc: fwcRef.current,
        },
        {
          stickX: stick.x,
          stickY: stick.y,
          rudder: rudderRef.current,
          brakes: pedalsRef.current,
          askidOff: askidOffRef.current,
          parkingBrake: parkRef.current,
          thrust: thrustRef.current,
          flapsLever: flapsRef.current,
          gearDown: gearRef.current,
          speedbrakeLever: speedbrakeRef.current,
          spoilersArmed: armedRef.current,
          autobrakePb: pb,
        },
        commands,
        taps,
        gameSetup,
        dt
      );
      const before = r.before;
      stateRef.current = r.world.s;
      if (before.onGround !== r.world.s.onGround) reverseAvailable.set(r.world.s.onGround);
      afRef.current = r.world.af;
      weatherRef.current = r.world.weather;
      recordRef.current = r.world.record;
      failureRef.current = r.world.failure;
      fwcRef.current = r.world.fwc;
      const af = r.world.af;
      // The warning computer: its lights now, its sounds kept for the next
      // sound update (the cavalry charge's start or stop, the chimes).
      fwcOutRef.current = r.fwc;
      if (r.fwc.warn !== attnRef.current.warn || r.fwc.caut !== attnRef.current.caut) {
        attnRef.current = { warn: r.fwc.warn, caut: r.fwc.caut };
        setAttn(attnRef.current);
      }
      const heard = attentionRef.current;
      attentionRef.current = {
        crc: r.fwc.sounds.crc,
        cavalry: r.fwc.sounds.cavalry ?? heard.cavalry,
        singleChime: heard.singleChime || r.fwc.sounds.singleChime,
        tripleClick: heard.tripleClick || r.fwc.sounds.tripleClick,
        cChord: heard.cChord || r.fwc.sounds.cChord,
      };
      // Start the airport movements within 5 km so even a long intercept
      // reaches a busy taxiway. Keep one clock through pause and rollout.
      if (taxiStartRef.current === null && Math.hypot(before.x - GAME_ILS.thresholdX_m, before.y - GAME_ILS.thresholdY_m) <= 5000) {
        taxiStartRef.current = timeRef.current;
      }
      timeRef.current += dt;
      replayRef.current = replayStep(replayRef.current, before, stateRef.current, dt, { p: AIRCRAFT, ils: autoflight.ctx.ils ?? GAME_ILS });
      // The wheels meeting the runway, felt: harder landings, stronger; and
      // seen, the eye jolted with the gear's stroke (feel.ts).
      gearFeel(before, stateRef.current, dt);
      if (!before.onGround && !before.crashed && stateRef.current.onGround && !stateRef.current.crashed) {
        joltRef.current = { t0: timeRef.current, sinkFpm: stateRef.current.gear?.sinkFpm ?? 0 };
      }
      // The stall's buffet, felt (alternate law, past the warning's α).
      const buffet = stallBuffet(AIRCRAFT, stateRef.current);
      if (buffet > 0 && timeRef.current - buffetTapRef.current >= BUFFET_TAP_MS / 1000) {
        buffetTapRef.current = timeRef.current;
        buffetFeel(buffet);
      }
      // A failure: its messages, its voices, the callout chips and, at its
      // end, the debrief (scored and kept for Statistics); the simulation
      // stops there, as in the Challenge.
      const fo = r.failure;
      airDataRef.current = fo?.airData ?? null;
      if (fo) {
        failureShowRef.current = {
          windshear: fo.windshear,
          wsAhead: fo.wsAhead,
          pwsIcon: fo.pwsIcon,
          traffic: fo.traffic,
          raSectors: fo.raSectors,
          terrain: fo.terrain ?? null,
        };
        if (fo.gpwsLight !== undefined && (fo.gpwsLight ?? null) !== gpwsLitRef.current) {
          gpwsLitRef.current = fo.gpwsLight ?? null;
          setGpwsLit(gpwsLitRef.current);
        }
        sayFailure(fo.say);
        const key = fo.chips ? fo.chips.join() : "";
        if (key !== chipsKeyRef.current) {
          chipsKeyRef.current = key;
          setChips(fo.chips);
        }
        if (fo.run.done && !failureReportedRef.current) {
          failureReportedRef.current = true;
          const rep = failureReport(fo.run);
          if (rep) {
            const best = bestLike(failureHistoryStore.get(), rep, failureMode);
            noteFailure({ mode: failureMode, title: rep.title, detail: historyLabel.title, report: rep, ...(drillLevel ? { level: drillLevel } : {}) });
            setReplay(replayTrack(replayRef.current, taxiStartRef.current));
            setFailureDebrief({ report: rep, best, newBest: best !== null && rep.score > best });
            chipsKeyRef.current = "";
            setChips(null);
            hushedRef.current = true;
            resetSound();
          }
        }
      }
      // The approach's debrief (sim/game/approach.ts): once the approach
      // has ended it shows over the cockpit, the simulation and its sounds
      // stop, and it is kept in the Approach tab's log. After a failure's
      // alert (a W/S AHEAD caution too) the failure's debrief takes its place.
      if (!landing && !debriefedRef.current && !failureAlerted(failureRef.current)) {
        const ar = approachStep(approachRef.current, before, stateRef.current, af, dt, approachContext);
        approachRef.current = ar;
        const facts = approachFacts(ar);
        if (facts) {
          debriefedRef.current = true;
          setDebrief(facts);
          setReplay(replayTrack(replayRef.current, taxiStartRef.current));
          hushedRef.current = true;
          resetSound();
          noteApproach(facts);
        }
      }
      // Every landing is scored and kept for Statistics; the Challenge
      // shows its report too, and stops there. After a failure's alert the
      // debrief takes its place.
      const rec = recordRef.current;
      // The Challenge's flow: the touchdown, then its stamp once the peak
      // is in.
      if (landing && rec.tdT !== null) {
        if (flowRef.current.phase === "flying") send({ type: "touchdown", t: rec.tdT });
        send({ type: "tick", t: rec.t, peakG: rec.peakG, bounced: rec.bounced, crashed: rec.crashed });
      }
      if (reportDue(rec) && !reportedRef.current) {
        reportedRef.current = true;
        const rep = failureAlerted(failureRef.current) ? null : landingReport(rec);
        if (rep) {
          // The Challenge's and the Daily's figure for their ranking
          // (components/ranking); a Career level never ranks.
          const check = game?.ranks || (!game && start && !drillId && !surprise) ? rankingCheck(rec) : null;
          if (check && rec.touchdown) {
            setMatchReason(check.why);
            if (check.g !== null) {
              const config = scenario ?? (game ? { day: game.day, seed: initialSeed.current } :
                { approach: start, ceiling: ceilingFt, seed: initialSeed.current, ...customConditions(conditions) });
              const candidate = invitation(config, resultOf(rep.score, check.g, rec.touchdown));
              const invite = decodeInvite(encodeInvite(candidate));
              setShared(invite ? { invite, facts: { touchdown: rec.touchdown, peakG: rec.peakG, spoilersOut: rec.spoilersOut } } : undefined);
            }
          }
          const before = landingHistoryStore.get() ?? [];
          // The pilot's progress either side of it (components/progress):
          // what it earned, and a Career level's stars.
          const progressBefore = game ? progressOf(progressSources()) : null;
          if (!round) noteLanding({ ...historyLabel, report: rep, td: landingFigures(rec), ...(check && game ? { rankingG: check.g } : {}) });
          if (game && progressBefore) {
            const progressAfter = progressOf(progressSources());
            const awards = awardsOf(progressBefore, progressAfter);
            let line: { subtitle: string; bestBefore: number | null; stars?: number; celebrate: boolean; opened: string | null };
            if (round) {
              line = { subtitle: "", bestBefore: null, celebrate: false, opened: null };
            } else if (game.kind === "career" && game.level) {
              const o = careerOutcome(game.level, rep.score, rep.crashed, progressBefore.career, progressAfter.career);
              line = { subtitle: o.subtitle, bestBefore: null, stars: o.stars, celebrate: o.celebrate, opened: o.opened?.id ?? null };
            } else {
              const kind = game.kind === "daily" ? "daily" : "challenge";
              const mine = kind === "daily" ? before.filter((e) => e.kind === "daily" && e.day === game.day) : before;
              const rankedBefore = check ? (bestRanked(mine, kind)?.rankingG ?? null) : null;
              const first = !mine.some((e) => e.kind === kind);
              const subtitle = challengeSubtitle({ g: check?.g ?? null, bestBefore: rankedBefore, first, kind });
              line = { subtitle, bestBefore: rankedBefore, celebrate: subtitle === NEW_BEST, opened: null };
            }
            const track = replayTrack(replayRef.current, taxiStartRef.current);
            if (!round && game.kind === "challenge") setGhost(ghostFor(track, check?.g != null ? rep.score : null));
            setReplay(track);
            setReport({
              report: rep,
              firstLanding: !round && before.length === 0,
              touchdown: rec.touchdown!,
              peakG: rec.peakG,
              bounced: rec.bounced,
              check: check ?? { g: null, why: null },
              awards,
              earlier: round ? [] : earlierOf(before),
              ...line,
              newBest: line.celebrate,
              celebrate: line.celebrate || awards.rankUp !== null,
            });
            send({ type: "report" });
            hushedRef.current = true;
            resetSound(); // the simulation stops: so do its sounds
            // The cabin's reaction, by the landing's load (landing/celebration.ts).
            const heard = celebrationOf({ grade: rep.grade, score: rep.score, g: Math.round(rec.peakG * 100) / 100, bounced: rec.bounced, crashed: rep.crashed, celebrate: false }).crowd;
            if (heard) crowd(heard);
          }
        }
      }
      headingRef.current = unwrapDeg(noseHeading(stateRef.current) * R2D, headingRef.current);
      const l = liveRef.current;
      l.prev = l.cur;
      l.cur = pfdLive(stateRef.current, headingRef.current, af, AIRCRAFT);
      l.cur.simSeconds = timeRef.current;
      l.cur.taxiSeconds = taxiStartRef.current === null ? 0 : timeRef.current - taxiStartRef.current;
      const jolt = joltRef.current;
      if (jolt && l.cur.eyeFt >= 0) l.cur.eyeFt += joltFt(timeRef.current - jolt.t0, jolt.sinkFpm);
      // UNRELIABLE SPEED: the player's speed scale and the OVER SPEED
      // warning on their side's ADR, the standby instrument's on ADR 3's
      // probe.
      const pfKt = airDataRef.current ? pfKtOf(airDataRef.current) : undefined;
      if (pfKt !== undefined) l.cur.iasKt = pfKt;
      if (airDataRef.current) l.cur.stbyKt = airDataRef.current.adrKt[2];
      overspeedRef.current = overspeedWarning(AIRCRAFT, stateRef.current, overspeedRef.current !== null, pfKt);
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
        if (game?.flareCue) {
          const s = stateRef.current;
          if (lessonRef.current !== "done" && h.hud.pfd.raFt != null && !s.onGround) {
            teach({ type: "height", feet: h.hud.pfd.raFt, idle: thrustRef.current <= AIRCRAFT.idleLeverMax, pull: stickRef.current.y });
          }
          const c = flareCue(h.hud.pfd.raFt, s.onGround, s.thrustCmd <= AIRCRAFT.idleLeverMax, flareFt);
          if (c !== cueRef.current) {
            cueRef.current = c;
            setCue(c);
          }
        }
        const show = failureShowRef.current;
        h.hud.pfd.windshear = show.windshear;
        h.hud.pfd.wsAhead = show.wsAhead;
        const run = failureRef.current;
        if (show.pwsIcon && run && run.plan.microburst) {
          h.hud.nd.pws = { ...pwsPlot(run.plan.microburst, stateRef.current.x, stateRef.current.y), level: show.wsAhead };
        }
        h.hud.pfd.raSectors = show.raSectors;
        h.hud.pfd.terrain = show.terrain;
        // UNRELIABLE SPEED (sim/failures/airdata.ts): the player's PFD and
        // ND on their side's ADR, its speed and trend, its TAS and the wind
        // the ADIRU works out with it; alternate law (VSW's barber pole,
        // the amber X's), THR LK on the FMA, the E/WD's lines.
        const ad = airDataRef.current;
        if (ad) {
          const s = stateRef.current;
          const pfd = h.hud.pfd;
          pfd.iasKt = pfKtOf(ad);
          pfd.speedTrendKt = s.onGround ? 0 : ad.pfRateKtS * 10;
          if (ad.altLaw) {
            pfd.vswKt = vswKt(AIRCRAFT, s);
            pfd.vAlphaProtKt = undefined;
            pfd.vAlphaMaxKt = undefined;
          }
          if (ad.thrLk && pfd.fma) pfd.fma = { ...pfd.fma, thrust: ["THR LK"] };
          const tasKt = adrTasKt(pfKtOf(ad), -s.z);
          const dTas = s.vTAS - tasKt * KT_TO_MS;
          const hdg = noseHeading(s);
          const w = windFrom(windRef.current.n + dTas * Math.cos(hdg), windRef.current.e + dTas * Math.sin(hdg));
          h.hud.nd = { ...h.hud.nd, tasKt, windFromDeg: w.fromDeg, windKt: w.speedKt };
          h.hud.panel = { ...h.hud.panel, ecam: airDataEcam(ad) };
          h.hud.altLaw = ad.altLaw;
          h.hud.isis = { kt: ad.adrKt[2], altFt: pfd.altFt };
        }
        // A LOSS OF BRAKING's panel, from the touchdown: its needles.
        const brk = run?.brk;
        if (brk && run.onsetT !== null) {
          const b = brk.sys;
          setBrakeReadings((r) =>
            r && Math.abs(r.accuPsi - b.accuPsi) < 10 && Math.abs(r.leftPsi - b.leftPsi) < 10 && Math.abs(r.rightPsi - b.rightPsi) < 10
              ? r
              : { accuPsi: b.accuPsi, leftPsi: b.leftPsi, rightPsi: b.rightPsi }
          );
        }
        if (show.traffic) {
          const t = show.traffic;
          h.hud.nd.traffic = {
            relBrgDeg: t.brgDeg - noseHeading(stateRef.current) * R2D,
            distNm: t.distNm,
            relAltHundreds: t.relAltHundreds,
            arrow: t.arrow,
            level: t.level,
          };
        }
        setHud(h.hud);
      }
      soundCountRef.current = (soundCountRef.current + 1) % SOUND_EVERY_N_FRAMES;
      if (soundCountRef.current === 0 && !hushedRef.current) {
        const afNow = afRef.current.af;
        const autolanding = (afNow.ap1 || afNow.ap2) && (afNow.vertical === "FLARE" || afNow.vertical === "ROLL OUT");
        updateSound(stateRef.current, SOUND_EVERY_N_FRAMES * dt, autolanding, attentionRef.current, timeRef.current);
        attentionRef.current = { ...NO_ATTENTION, crc: attentionRef.current.crc };
      }
    }, [
      game,
      flareFt, teach, round, scenario, start, ceilingFt, drillId, surprise, conditions,
      drillLevel,
      autoflight,
      route,
      updateSound,
      crowd,
      send,
      landing,
      resetSound,
      historyLabel,
      gameSetup,
      sayFailure,
      failureMode,
      approachContext,
      noteApproach,
      reverseAvailable,
    ]),
    useCallback(
      (alpha: number) => {
        const l = liveRef.current;
        live.set(lerpLive(l.prev, l.cur, alpha));
      },
      [live]
    ),
    flying && !paused && !waiting
  );
  // And whenever the flight is not running (a report, a debrief, the
  // first landing's lesson), its loops stay stopped.
  useEffect(() => {
    if (!flying) resetSound();
  }, [flying, resetSound]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onLook(false);
      return true;
    });
    return () => sub.remove();
  }, [onLook]);

  // A landing left before its report was due is kept all the same.
  const keepLanding = useCallback(() => {
    if (round || reportedRef.current || !recordRef.current.touchdown || failureAlerted(failureRef.current)) return;
    reportedRef.current = true;
    const rep = landingReport(recordRef.current);
    if (rep)
      noteLanding({
        ...historyLabel,
        report: rep,
        td: landingFigures(recordRef.current),
        ...(game?.ranks ? { rankingG: rankingCheck(recordRef.current).g } : {}),
      });
  }, [historyLabel, game, round]);
  // So is an approach left before its debrief was due, as it was ending (a
  // touchdown, a go-around, a crash; not one left on final).
  const keepApproach = useCallback(() => {
    if (landing || debriefedRef.current || failureAlerted(failureRef.current)) return;
    debriefedRef.current = true;
    const facts = approachFactsSoFar(approachRef.current);
    if (facts) noteApproach(facts);
  }, [landing, noteApproach]);

  const onReset = useCallback(() => {
    keepLanding();
    keepApproach();
    const s = startState();
    recordRef.current = RECORD_INIT;
    reportedRef.current = false;
    hushedRef.current = false;
    replayRef.current = REPLAY_INIT;
    setReplay(null);
    setReplaying(false);
    autobrakePbRef.current = null;
    pedalsRef.current = 0;
    askidOffRef.current = false;
    parkRef.current = false;
    setAskidOff(false);
    setParkOn(false);
    setBrakeReadings(null);
    // The same drill again; a surprise drawn anew.
    failureRef.current = newFailure();
    failureReportedRef.current = false;
    failureShowRef.current = NO_FAILURE_SHOW;
    airDataRef.current = null;
    gpwsLitRef.current = null;
    setGpwsLit(null);
    tapsRef.current = [];
    chipsKeyRef.current = "";
    setChips(null);
    setFailureDebrief(null);
    putPresets({});
    joltRef.current = null;
    cueRef.current = null;
    setCue(null);
    if (landing) {
      setReport(null);
      teach({ type: "finish" });
      send({ type: "retry" });
    } else {
      approachRef.current = approachInit(approachContext, s, { ceilingFt });
      debriefedRef.current = false;
      setDebrief(null);
    }
    stateRef.current = s;
    headingRef.current = noseHeading(s) * R2D;
    const l = pfdLive(s, headingRef.current, { af: autoflight.af }, AIRCRAFT);
    liveRef.current = { prev: l, cur: l };
    live.set(l); // the loop may be stopped (a report, a debrief)
    afRef.current = { af: autoflight.af };
    fwcRef.current = undefined;
    fwcOutRef.current = null;
    attentionRef.current = NO_ATTENTION;
    attnRef.current = { warn: false, caut: false };
    setAttn(attnRef.current);
    commandsRef.current = [];
    fmaRef.current = null;
    dhSinceRef.current = null;
    overspeedRef.current = null;
    timeRef.current = 0;
    taxiStartRef.current = null;
    weatherRef.current = newWeather(scenario?.seed);
    initialSeed.current = weatherRef.current.rng;
    if (event?.index === 3) {
      setPrevious(runs => shared ? [...runs.slice(-1), { score: shared.invite.target.score, centre: shared.invite.target.centre, stable: false }] : []);
    }
    setAttempt(n => n + 1);
    setMatchReason(null);
    setShared(undefined);
    trendRef.current = 0;
    windRef.current = { n: s.windN, e: s.windE };
    thrustRef.current = s.thrustCmd;
    reverseAvailable.set(s.onGround);
    flapsRef.current = s.flapsLever;
    speedbrakeRef.current = s.speedbrakeLever;
    armedRef.current = s.spoilersArmed;
    gearRef.current = s.gearDown;
    setGearDown(s.gearDown);
    setControlsKey((k) => k + 1);
    setLeverSync((l) => ({ thrust: s.thrustCmd, flaps: s.flapsLever, speedbrake: s.speedbrakeLever, armed: s.spoilersArmed, n: l.n + 1, levers: l.levers }));
    setHud(hudOf(s, headingRef.current, 0, windRef.current, route, afRef.current, autoflight.ctx, null, null, 0).hud);
    resetSound();
    hushCrowd();
    centreTilt();
  }, [
    keepLanding,
    keepApproach,
    reverseAvailable,
    scenario,
    event?.index, shared,
    startState,
    landing,
    autoflight,
    route,
    resetSound,
    hushCrowd,
    live,
    centreTilt,
    approachContext,
    ceilingFt,
    newFailure,
    putPresets,
    teach,
    send,
  ]);

  // Back to where the game was opened from; opened by its address (the
  // web), to Home (the Approach tab's place until 14 Dec 2026).
  const onClose = useCallback(() => {
    keepLanding();
    keepApproach();
    if (router.canGoBack()) router.back();
    else router.replace(round ? "/" : "/home");
  }, [router, keepLanding, keepApproach, round]);
  const onToggleSound = useCallback(() => setMuted((m) => !m), []);
  const onJoystick = useCallback(() => router.push("/joystick"), [router]);
  const result = debrief && debrief.outcome !== "landed" ? undefined : shared?.invite;
  // What its link shows: the report and the replay (community/sharedLanding.ts).
  const sharedLanding = useMemo((): SharedLanding | undefined => result && shared && replay
    ? { flight: encodeInvite(result), track: replay, weather: filmWeather, aircraft, livery, facts: shared.facts } : undefined,
    [result, shared, replay, filmWeather, aircraft, livery]);
  // A colleague's link flown to its end, whatever the end (a crew's
  // challenge and a device handed over are not links).
  const flown = round?.invite && !round.board && !round.passed && (report || debrief) ? round.invite : null;
  useEffect(() => { if (flown) countInvite("flown", encodeInvite(flown)); }, [flown]);
  const extra = (report || debrief) && <>
    {round?.invite && <Comparison target={round.invite.target} current={result?.target} why={matchReason} from={round.from} />}
    {round?.board && <EventResult previous={previous} key={attemptNumber} round={round} result={result?.target} stable={debriefShown?.stable === true} why={matchReason} />}
    {result && (debrief || round?.invite) && <ShareResult invite={result} replyTo={round?.invite} landing={sharedLanding} />}
    {round?.invite && !round.passed && <GetApp />}
    {game?.level?.id === "base-1" && report && !report.report.crashed &&
      <TextLink strong tint={INK.sky} title="Fly the unassisted Challenge"
        onPress={() => router.replace({ pathname: "/flightgame/play", params: { mode: "landing" } })} />}
  </>;
  const onRanking = useCallback(
    () => router.push(game?.kind === "daily" ? { pathname: "/ranking", params: { board: "daily" } } : "/ranking"),
    [router, game]
  );
  // A Career report's Next level: the game again on that level (the route
  // is keyed by its level, app/flightgame/play.tsx, so it starts anew).
  const onLevel = useCallback(
    (id: string) => {
      const l = levelById(id);
      if (!l) return;
      keepLanding();
      router.replace(levelRoute(l));
    },
    [router, keepLanding]
  );
  // The web's button waiting for its second tap (CONFIRM_MS).
  const [asking, setAsking] = useState<keyof typeof ASKING | null>(null);
  useEffect(() => {
    if (!asking) return;
    AccessibilityInfo.announceForAccessibility(ASKING[asking]);
    const t = setTimeout(() => setAsking(null), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [asking]);
  // Reset or close: at once on the ground or after a crash; in flight,
  // asked first, in a native alert with the game paused (on the web, a
  // second tap).
  const confirm = useCallback(
    (what: keyof typeof ASKING, act: () => void) => {
      const s = stateRef.current;
      if (s.onGround || s.crashed || asking === what) {
        setAsking(null);
        act();
        return;
      }
      if (Platform.OS === "web") {
        setAsking(what);
        return;
      }
      const a = ALERT[what];
      setConfirming(true);
      Alert.alert(
        a.title,
        undefined,
        [
          { text: "Cancel", style: "cancel", onPress: () => setConfirming(false) },
          {
            text: a.confirm,
            style: "destructive",
            onPress: () => {
              setConfirming(false);
              act();
            },
          },
        ],
        { cancelable: true, onDismiss: () => setConfirming(false) }
      );
    },
    [asking]
  );
  const onResetPress = useCallback(() => confirm("reset", onReset), [confirm, onReset]);
  const onClosePress = useCallback(() => confirm("close", onClose), [confirm, onClose]);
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
    if (landing || !swipeHintDue()) return; // the Challenge is flown on the PFD
    const t = setTimeout(() => {
      if (!swipeHintDue()) return; // the page was turned meanwhile
      noteSwipeHintShown();
      setHint({ to: "ND", forMs: HINT_FOR_MS });
    }, HINT_AFTER_MS);
    return () => clearTimeout(t);
  }, [landing]);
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

  // The layouts. Portrait (a phone: PHONE_PFD_SHARE): the windshield from
  // the top of the screen down to the glareshield's edge over the displays,
  // the pedestal under them (the thrust quadrant on the left, the stick's
  // panel over the speedbrake, flaps and gear levers on the right), the
  // ECAM strip at the foot. Landscape: a phone's, phoneLandscape.ts (the
  // windshield across the top, the displays in the middle on the ECAM
  // strip, the controls in the thumbs' corners); an iPad's, padLandscape.ts
  // (the windshield behind the cockpit, the displays at the foot, the
  // consoles either side). An iPad shows the PFD and the ND side by side in
  // both (PAD_*); a phone one at a time in portrait, a swipe apart.
  // Portrait keeps clear of the safe area's sides only and runs to the top
  // and bottom edges of the screen (WINDSHIELD_SHARE): `top` and `bottom`
  // are the insets it runs into. Landscape runs to every edge.
  const top = isLandscape ? 0 : insets.top;
  const bottom = isLandscape ? 0 : insets.bottom;
  const barH = tablet ? BAR_H_TABLET : BAR_H;
  // Portrait: the height the instruments and the controls are sized for,
  // the safe area's less the bar.
  const H = safeH - barH;
  const pair = tablet || isLandscape; // the PFD and the ND side by side
  // (A phone's portrait ends on the rudder since the ECAM strip went
  // beside the PFD, 21 Dec 2026: it keeps out of the home indicator's
  // inset, whose sideways swipe changes apps.)
  const reserve = !isLandscape && !tablet ? bottom : Math.min(bottom, HOME_RESERVE);

  // Phone portrait: the windshield's extra height, and the height left for
  // the cockpit, which the shares below are of; the PFD's share before the
  // windshield takes its part of it.
  const gain = phone ? Math.round(H * PHONE_VIEW_GAIN) : 0;
  const cockpitH = H - gain;
  const baseH = Math.round(cockpitH * PHONE_PFD_SHARE);
  const winPart = Math.round(baseH * WINDSHIELD_SHARE);
  // iPad portrait: the strip, the view, and the displays, squares of half
  // the width (smaller in a short window).
  const pStripH = Math.round(clamp(H * PAD_STRIP_SHARE, 64, 84));
  const pWin = Math.round(H * PAD_VIEW_SHARE);
  const winH = phone ? winPart + gain : pWin;
  const bandH = phone ? Math.round(cockpitH * PFD_SHARE) - baseH : pStripH; // the ECAM strip's
  // The FCU's scale (points a design unit) and its strip's height. In a
  // phone's portrait the coaming runs the whole width (see `see`), the
  // panel as wide; on an iPad's, the glareshield's edge runs level nearly
  // across the pair.
  const gsCap = tablet ? GS_CAP.tablet : GS_CAP.phone;
  const gsPadH = STRIP_PAD.top + STRIP_PAD.bottom;
  const pGsW = phone ? W - 2 * GS_SIDE : W * 0.62;
  const pGsS = isLandscape ? 0 : gsScale("all", pGsW, H * GS_MAX_SHARE.portrait - gsPadH, gsCap);
  const pGsH = stripHeight(pGsS);
  const pD = Math.max(0, Math.floor(Math.min(W / 2, H - pWin - pStripH - pGsH - H * PAD_PED_MIN)));
  const panelGap = phone ? PANEL_GAP : 0; // under the coaming, over the displays
  const rudderH = phone ? PORTRAIT_RUDDER_H : RUDDER_H;
  const pedH = (phone ? cockpitH - baseH - bandH - pGsH - panelGap : H - pWin - pD - pStripH - pGsH) - rudderH;
  // The view above the displays' row, which sits lower by the home
  // indicator's inset less its reserve.
  const viewH = top + barH + winH + bottom - reserve;

  // A phone's landscape (phoneLandscape.ts, decided 14 Dec 2026): the
  // displays first, as large as the screen lets them be, the FCU's band
  // over them, the controls in the thumbs' corners.
  const pl = useMemo(
    () => (wideL ? phoneLandscape({ width: layout.w, height: layout.h, insets, barH, crown: PFD_SILL.crown, isis: speedDrill }) : null),
    [wideL, layout.w, layout.h, insets, barH, speedDrill]
  );
  // An iPad's landscape (padLandscape.ts, decided 14 Dec 2026): the view
  // first, the PFD and the ND the same squares at the foot of the screen
  // under the coaming with the FCU, the left console with the ECAM strip,
  // the levers and the EFIS knobs, the right one the stick's.
  const padOn = isLandscape && tablet;
  const pad = useMemo(
    () =>
      padOn
        ? padLandscape({
            width: layout.w,
            height: layout.h,
            insets,
            barH,
            crown: PFD_SILL.crown,
            tiltH: TILT_BUTTON_H,
            knobs: EFIS_KNOBS,
            levers: LEVERS,
            isis: speedDrill,
          })
        : null,
    [padOn, layout.w, layout.h, insets, barH, speedDrill]
  );
  const lS = pl ? pl.side : (pad?.side ?? 0);
  const lGsS = pl ? pl.bandS : (pad?.fcu.s ?? 0);
  const lGsH = pl ? pl.bandH : (pad?.fcu.h ?? 0);
  const lPfdH = pl ? pl.shownH : lS;
  const lRowW = 2 * lS;
  const lY0 = pl ? pl.y0 : (pad?.y0 ?? 0); // the displays' top
  const lX0 = pl ? pl.x0 : (pad?.x0 ?? 0);

  // The displays, each pfdW × pfdH (a phone's PFD laid out taller, pfdLayoutH),
  // in a row rowW wide.
  // A phone's portrait (21 Dec 2026, the user): the ECAM strip's
  // instruments in a column either side of the PFD (EcamColumn), the PFD
  // down to the pedestal in the strip's place; each column as wide as the
  // room the PFD leaves, PANEL_SIDE_W at least (the PFD a little narrower
  // where it leaves less).
  const phoneBoxH = baseH - winPart + bandH;
  const sideW = phone ? Math.max(PANEL_SIDE_W, Math.floor((W - phoneBoxH) / 2) + PANEL_SIDE_INSET) : 0;
  const pfdW = isLandscape ? lS : phone ? W - 2 * sideW : pD;
  const pfdH = isLandscape ? lPfdH : phone ? phoneBoxH : pD;
  const rowW = (pair ? 2 : 1) * pfdW;
  const pfdLayoutH = phone ? pfdH : wideL ? lS : undefined;
  const frame = pfdFrame(pfdW, pfdH, pfdLayoutH);
  // The row's top and left on the screen (portrait: in the safe area's width,
  // under the FCU's strip).
  const boxTop = isLandscape ? lY0 : viewH + pGsH + panelGap;
  const boxLeft = isLandscape ? lX0 : Math.round((W - rowW) / 2);
  const viewW = isLandscape ? layout.w : W; // the windshield's canvas
  // The glareshield's edge over the row (PFD_SILL, outside/sill.ts): level
  // over the PFD's FMA, or over a pair to near their outer edges, then its
  // shoulders, gentle in portrait; in landscape they come down to the
  // controls' top. The canvas reaches down to its deepest point.
  const sillK = frame.k;
  // The windshield's edge stays where it was without the strip, the strip
  // lying under it over the displays' top.
  const gsH = isLandscape ? lGsH : pGsH; // the FCU's strip under the edge
  const sillY = pad ? pad.fcu.y : boxTop - panelGap - gsH + PFD_SILL.crown * sillK;
  const sillCx = pair ? boxLeft + rowW / 2 : boxLeft + frame.left + 500 * sillK;
  // (On a phone in landscape, level over the FCU's band, which reaches
  // past the displays.)
  const sillFlat = pl
    ? (partWidth("all") * lGsS) / 2 + GS_GAP
    : pair
      ? Math.max(0, rowW / 2 - PAIR_FALL_INSET * sillK)
      : PFD_SILL.flat * sillK;
  const sillDrop = isLandscape ? gsH : PORTRAIT_DROP * sillK;
  // A phone's portrait (13 Dec 2026, the user, from a sketch on a
  // screenshot): no black either side of the PFD's scales; since 14 Dec
  // 2026 (the refined cockpit) the PFD in its bezel on the blue-grey
  // instrument panel, under a rounded coaming round the FCU, the windshield
  // down to the coaming's foot and framed as it was over the edge (sillY).
  // An iPad's landscape likewise has no edge: the windshield runs down to
  // the coaming and the consoles, framed over the FCU (`open`).
  const see = phone;
  const open = see || pad !== null;
  const sill = useMemo<Sill>(
    () => ({
      y: sillY,
      cx: sillCx,
      flat: sillFlat,
      k: sillK,
      drop: sillDrop,
      shoulder: isLandscape ? SHOULDER.landscape : SHOULDER.portrait,
    }),
    [sillY, sillCx, sillFlat, sillK, sillDrop, isLandscape]
  );
  const viewCanvasH = Math.ceil(sillY + sillDepth(viewW, sill));
  // The game's buttons in the bar over the windshield's sky; the page dots
  // between them on a phone.
  const btn = tablet ? BAR_BUTTON_TABLET : BAR_BUTTON;
  const buttons = useMemo(
    () => (
      <GameButtons
        size={btn}
        muted={muted}
        onReset={onResetPress}
        onClose={onClosePress}
        onToggleSound={onToggleSound}
        onJoystick={joystick.name === null ? undefined : onJoystick}
        asking={asking}
        onSky
      />
    ),
    [btn, muted, onResetPress, onClosePress, onToggleSound, joystick.name, onJoystick, asking]
  );
  const dots = pair ? null : <PageDots page={display} onPick={onPickPage} hit={btn} />;
  // The FCU on the glareshield: whole in portrait, centred under the
  // windshield's edge; in landscape its halves either side of the PFD.
  const fcuShown = fcuView(hud.af, presets, hud.t);
  const fcuPanel = (part: "all", scale: number, onBackground: (e: BackgroundTouch) => void = onFcuBackground) => (
    <GlareshieldFcu
      part={part}
      s={scale}
      view={fcuShown}
      altStep={altStep}
      onAltStep={setAltStep}
      onTurn={onFcuTurn}
      onPush={onFcuPush}
      onPull={onFcuPull}
      onPress={onFcuPress}
      ends={{ fd1: hud.af.fd1, fd2: hud.af.fd2, ls: lsOn, warn: attn.warn, caut: attn.caut, flashOn: Math.floor(hud.t * 2) % 2 === 0 }}
      onEnd={onGsEnd}
      onBackground={onBackground}
    />
  );
  // The close-up, over everything in its orientation's layout but the bar.
  const zoomS0 = isLandscape ? lGsS : pGsS;
  const zoomRoom: ZoomRoom = {
    width: isLandscape ? layout.w : W,
    height: layout.h,
    top: insets.top + barH,
    bottom: insets.bottom,
    left: isLandscape ? insets.left : 0,
    right: isLandscape ? insets.right : 0,
  };
  const fcuZoom =
    zoom && zoom.landscape === isLandscape && zoomS0 > 0 ? (
      <FcuZoom
        from={{ left: Math.round(sillCx - (partWidth("all") * zoomS0) / 2), top: sillY + STRIP_PAD.top }}
        s0={zoomS0}
        s1={zoomScale(zoomS0, zoomRoom)}
        room={zoomRoom}
        focusX={zoom.x}
        closing={zoom.closing}
        onClose={onZoomClose}
        onClosed={onZoomClosed}
        panel={(onBackground) => fcuPanel("all", zoomScale(zoomS0, zoomRoom), onBackground)}
      />
    ) : null;
  // On a phone the panel alone, the windshield round it (see `see`).
  const gsPortrait =
    pGsH > 0 ? (
      see ? (
        <>
          <View pointerEvents="none" style={[styles.coamingShade, SHADE, { top: sillY + pGsH, width: W }]} />
          <View style={[styles.coaming, COAMING_SHADE, { top: sillY - COAMING_RISE, width: W, height: pGsH + COAMING_RISE }]}>
            <View
              pointerEvents="none"
              style={[
                styles.recess,
                {
                  left: Math.round(sillCx - (partWidth("all") * pGsS) / 2) - 3,
                  top: COAMING_RISE + STRIP_PAD.top - 3,
                  width: partWidth("all") * pGsS + 6,
                  height: pGsH - STRIP_PAD.top - STRIP_PAD.bottom + 6,
                },
              ]}
            />
            <View style={[styles.at, { left: Math.round(sillCx - (partWidth("all") * pGsS) / 2), top: COAMING_RISE + STRIP_PAD.top }]}>
              {fcuPanel("all", pGsS)}
            </View>
          </View>
        </>
      ) : (
        <GlareshieldStrip style={{ left: 0, top: sillY, width: W, height: pGsH }}>
          <View style={[styles.at, { left: Math.round(sillCx - (partWidth("all") * pGsS) / 2), top: STRIP_PAD.top }]}>{fcuPanel("all", pGsS)}</View>
        </GlareshieldStrip>
      )
    ) : null;
  // An iPad's landscape: the coaming over the displays, from one console
  // to the other, the FCU in its recess.
  const gsPad =
    pad && lGsH > 0 ? (
      <>
        <View
          pointerEvents="none"
          style={[styles.coamingShade, SHADE, { left: pad.coaming.x, top: pad.coaming.y + pad.coaming.h, width: pad.coaming.w }]}
        />
        <View
          style={[
            styles.coaming,
            COAMING_SHADE,
            { left: pad.coaming.x, top: pad.coaming.y, width: pad.coaming.w, height: pad.coaming.h },
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              styles.recess,
              {
                left: Math.round(sillCx - (partWidth("all") * lGsS) / 2) - pad.coaming.x - 3,
                top: COAMING_RISE + STRIP_PAD.top - 3,
                width: partWidth("all") * lGsS + 6,
                height: lGsH - STRIP_PAD.top - STRIP_PAD.bottom + 6,
              },
            ]}
          />
          <View style={[styles.at, { left: Math.round(sillCx - (partWidth("all") * lGsS) / 2) - pad.coaming.x, top: COAMING_RISE + STRIP_PAD.top }]}>
            {fcuPanel("all", lGsS)}
          </View>
        </View>
      </>
    ) : null;
  // A phone's landscape: the FCU's band (BAND), its windows working as on
  // the whole panel, its grip under it bringing the whole panel closer.
  const bandW = partWidth("all") * lGsS;
  const bandLeft = Math.round(sillCx - bandW / 2);
  const gsBand =
    pl && lGsH > 0 ? (
      <GlareshieldStrip style={{ left: 0, top: sillY, width: layout.w, height: lGsH }}>
        <View style={[styles.at, styles.bandCrop, { left: bandLeft, top: STRIP_PAD.top, width: bandW, height: Math.round(BAND.units * lGsS) }]}>
          {fcuPanel("all", lGsS)}
        </View>
        <Pressable
          onPress={() => onFcuBackground({ phase: "tap", x: bandW / 2, dx: 0 })}
          hitSlop={{ top: 2, bottom: 6, left: 0, right: 0 }}
          accessibilityRole="button"
          accessibilityLabel="Bring the FCU closer"
          style={[styles.at, styles.bandGrip, { left: bandLeft, top: STRIP_PAD.top + Math.round(BAND.units * lGsS), width: bandW, height: BAND.grip }]}
        >
          <View style={styles.grip} />
        </Pressable>
      </GlareshieldStrip>
    ) : null;
  // The controls at the 3D cockpit's foot: the thrust lever for the left
  // thumb, the stick (or the tilt control's buttons) for the right.
  const foot = cockpitFoot(W, layout.h - insets.top - insets.bottom, isLandscape);
  const framing = useMemo(() => flightFrame(layout.w, layout.h, {
    top: insets.top, bottom: insets.bottom,
    left: insets.left + FOOT_GAP + foot.thrustW, right: insets.right + FOOT_GAP + foot.stickW,
    controlsTop: layout.h - foot.h - insets.bottom - FOOT_GAP,
  }), [layout, insets, foot.h, foot.thrustW, foot.stickW]);
  const gauges = gaugesOf(fcuShown, hud.nd, hud.panel, hud.pfd.thrustLever, hud.af.lateral ?? "", hud.af.vertical ?? "",
    {
      flaps: hud.flaps, speedbrake: hud.speedbrake, gearDown,
      stick: looking ? { side: pfSide, roll: hud.stickX, pitch: hud.stickY } : undefined,
      a320: a350 || !looking ? undefined : {
        autobrake: hud.panel.autobrake, decel: hud.panel.decel, slatIdx: hud.panel.slatIdx, flapIdx: hud.panel.flapIdx,
        confMoving: hud.panel.confMoving, gearNotDown: hud.panel.gearNotDown, overspeed: hud.panel.overspeed, ecam: hud.panel.ecam,
        armed: hud.spoilersArmed, warn: attn.warn, caut: attn.caut, fd: [hud.af.fd1, hud.af.fd2], ls: lsOn,
      },
    });
  const glass = {
    pfd: hud.pfd, ls: lsOn, altLaw: stall || hud.altLaw, leverMct: AIRCRAFT.leverMct,
    nd: hud.nd, route, mode: ndMode, rangeNm: ndRange,
  };
  const bar = (
    <View style={[styles.bar, { height: barH }]}>
      <View style={styles.barSide}>
        {flying && !zoom && (
          <PillButton small glass text="footnote" title={a350 ? "A350 3D" : "3D"} accessibilityLabel="Look around the 3D cockpit" onPress={() => onLook(true)} style={{ height: btn, paddingHorizontal: 12 }} />
        )}
      </View>
      {dots && <BarCapsule height={btn}>{dots}</BarCapsule>}
      <View style={[styles.barSide, styles.barEnd]}>{buttons}</View>
    </View>
  );
  // What shows under the bar: the button asking for its second tap, or
  // the first-time hint.
  const notice = asking ? (
    <Notice key={asking} text={ASKING[asking]} />
  ) : deckFailed ? (
    <Notice key="deck" text={DECK_FAILED} />
  ) : hint !== null && hint.to !== display && !pair ? (
    <SwipeHint key={hint.to} to={hint.to} />
  ) : null;

  // The rudder row: the rudder slider; with a LOSS OF BRAKING's panel, the
  // BRAKES pad on its left (the toe brakes, ToeBrakes.tsx).
  const brakesShown = brakeReadings !== null;
  const pedals = (w: number, h: number = RUDDER_H, half = !a350) =>
    brakesShown ? (
      <View style={[styles.row, { width: w, gap: PEDALS_GAP }]}>
        <ToeBrakes width={Math.round((w - PEDALS_GAP) * TOE_SHARE)} height={h} onChange={onPedals} />
        <RudderSlider width={w - PEDALS_GAP - Math.round((w - PEDALS_GAP) * TOE_SHARE)} height={h} onChange={onRudderChange} joystick={joystick.rudder} />
      </View>
    ) : (
      <View style={{ width: w }}>
        <RudderSlider width={half ? Math.floor(w / 2) : w} height={h} onChange={onRudderChange} joystick={joystick.rudder} tactile={!a350} />
      </View>
    );

  // Portrait: the controls under the displays, the ECAM strip under them at
  // the foot of the screen; its black runs on down the home indicator's
  // reserve, so the strip, which takes no touches, lies between the
  // controls and the system's swipe home.
  const thrW = Math.round(W * PHONE_THRUST_W);
  // The stick's column on the right, the levers' in the middle (between
  // the thrust quadrant and the stick): the speedbrake full height on its
  // left; on its right, on an iPad, the flaps over the gear, each at its own
  // shape, smaller together where the pedestal is short.
  const stickColW = Math.min(W - thrW, Math.max(STICK_ZONE_MIN + 2 * PAD, Math.round(W * PHONE_STICK_W)));
  const leverColW = W - thrW - stickColW;
  // Inside a module: its gap round it and its padding.
  const inner = 2 * MODULE_GAP + 2 * MODULE_PAD;
  // On a phone (25 Dec 2026, the user, on a picture of it) the gear lever is
  // beside the PFD, under AUTO BRK, and the flaps the speedbrake's size.
  const sbW = Math.floor((leverColW - inner - PAD) * (phone ? 0.5 : SPEEDBRAKE_SHARE));
  const leverW = leverColW - inner - PAD - sbW; // the flaps' and the gear's
  const leverH = pedH - inner;
  const sbH = Math.min(leverH, Math.round(speedbrakeLeverHeight(sbW) + CAPTION_H));
  const flapsNat = flapsLeverHeight(leverW) + CAPTION_H;
  const gearNat = gearPlacardHeight(leverW) + CAPTION_H;
  const pairK = Math.min(1, (leverH - LEVER_GAP) / (flapsNat + gearNat));
  const flapsH = phone ? sbH : Math.floor(flapsNat * pairK);
  const gearH = Math.floor(gearNat * pairK);
  const panelW = stickColW - inner;
  // The UNRELIABLE SPEED drill's standby instrument at the head of the
  // stick's column (STICK_ZONE_MIN's note), the stick's panel under it.
  const pIsisW = speedDrill ? Math.floor(Math.min(panelW, (pedH - inner) * ISIS_PED)) : 0;
  const pIsisShown = pIsisW >= ISIS_MIN;
  const panelH = pedH - inner - (pIsisShown ? pIsisW + PAD : 0);
  const moduleH = pedH - 2 * MODULE_GAP;
  const isisData = hud.isis ?? { kt: hud.pfd.iasKt, altFt: hud.pfd.altFt };
  const isis = (size: number) => <Isis size={size} live={live} kt={isisData.kt} altFt={isisData.altFt} />;
  const pedestal = (
    <>
      <View style={[styles.row, styles.plateRow, PEDESTAL_SHADE, styles.divider, { height: pedH }]}>
        <Module width={thrW - 2 * MODULE_GAP} height={moduleH} padding={MODULE_PAD} style={styles.moduleAt}>
          <ThrustLever
            highlight={lesson === "idle"}
            key={`thr${controlsKey}.${leverSync.n}`}
            width={thrW - inner}
            height={Math.min(Math.round(pedH * PHONE_THRUST_H), pedH - inner)}
            leverCl={AIRCRAFT.leverCl}
            leverMct={AIRCRAFT.leverMct}
            detentNotice={!a350} reverseAvailable={a350 ? undefined : reverseAvailable}
            onChange={onThrustChange}
            joystick={joystick.thrust}
            initial={leverSync.thrust}
            stretch
          />
        </Module>
        {/* (On a phone the captions reach its corners: no screws there.) */}
        <Module width={leverColW - 2 * MODULE_GAP} height={moduleH} padding={MODULE_PAD} style={styles.moduleAt} screws={!phone}>
          {/* After a LOSS OF BRAKING's touchdown the brake panel takes the
              levers' place (they stay mounted, hidden: their positions
              hold). */}
          {brakesShown && (
            <BrakePanel
              width={leverColW - inner}
              height={leverH}
              readings={brakeReadings}
              askidOff={askidOff}
              onAskid={onAskid}
              park={parkOn}
              onPark={onPark}
            />
          )}
          <View style={[styles.row, styles.leverRow, { height: leverH, gap: PAD }, brakesShown && styles.hidden]}>
            <SpeedbrakeLever
              key={`sb${controlsKey}.${leverSync.levers}`}
              width={sbW}
              height={sbH}
              onChange={onSpeedbrakeChange}
              onArm={onSpoilersArm}
              armed={leverSync.armed}
              initial={leverSync.speedbrake}
              caption
            />
            <View style={[styles.leverPair, { width: leverW, height: leverH, gap: LEVER_GAP }]}>
              <FlapsLever
                key={`fl${controlsKey}.${leverSync.levers}`}
                width={leverW}
                height={flapsH}
                onChange={onFlapsChange}
                initial={leverSync.flaps}
                caption
                tall={phone}
              />
              {!phone && (
                <GearLever width={leverW} height={gearH} down={gearDown} warning={hud.panel.gearNotDown} onChange={onGearChange} caption />
              )}
            </View>
          </View>
        </Module>
        <Module width={stickColW - 2 * MODULE_GAP} height={moduleH} padding={MODULE_PAD} style={[styles.moduleAt, styles.stickModule]} screws>
          {pIsisShown && <View style={styles.isisHead}>{isis(pIsisW)}</View>}
          <Sidestick
            highlight={highlightStick}
            size={Math.max(80, Math.min(panelW, panelH))}
            travelScale={travelScale}
            zoneWidth={panelW}
            zoneHeight={panelH}
            tactile={!a350}
            onChange={onStickChange}
            joystick={joystick.stick}
            knobMax={tablet ? STICK_KNOB_TABLET : undefined}
            panel
          />
        </Module>
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
      {/* The rudder in the row's left half on a phone (with a LOSS OF
          BRAKING's BRAKES pad, the whole row). */}
      <View style={[styles.plateRow, styles.rudderRow, phone && !brakesShown && styles.rudderLeft, { height: rudderH }]}>
        {pedals(phone && !brakesShown ? Math.round(W / 2) - GS_SIDE : Math.min(W - 2 * GS_SIDE, RUDDER_MAX_W), rudderH, !phone && !a350)}
      </View>
      {phone ? (
        <View style={[styles.foot, styles.plateRow]} />
      ) : (
        <View style={[styles.band, styles.foot, see && styles.plateRow]}>
          <EcamStrip width={W - 2 * BEZEL} height={bandH - 2 * BEZEL} data={hud.panel} gearLights onAutobrake={onAutobrake} />
        </View>
      )}
    </>
  );
  const pfdView = (
    <PFD
      width={pfdW}
      height={pfdH}
      layoutHeight={pfdLayoutH}
      data={hud.pfd}
      ls={lsOn}
      live={live}
      leverMct={AIRCRAFT.leverMct}
      compactFma
      altLaw={stall || hud.altLaw}
      clearSides={see}
      bezel={see}
    />
  );
  // The ND, its EFIS knobs under it (room for its knobs at a size to turn:
  // decided 15 Nov 2026, with the aircraft's knobs and the FD and LS
  // pushbuttons). It starts below the edge's top, and lower still where its
  // top lines of text would be under the edge's fall either side.
  // Slimmer on a phone in landscape, where the ND is short (7 Dec 2026).
  // On an iPad in landscape the knobs are left of the displays and the ND
  // as large as the PFD (14 Dec 2026, the user).
  const efisH = pad ? 0 : Math.round(clamp(pfdH * 0.2, wideL ? 50 : 70, 92));
  // The lower it starts, the smaller and narrower it is, and the less the
  // edge's fall over its narrower top lines: a few rounds settle it, either
  // side of where it settles; the lower of the last two is kept.
  const ndLeft = boxLeft + (pair ? pfdW : 0);
  const ndUnder = Math.ceil(sillY + gsH - boxTop + panelGap) + 3;
  const ndTopFor = (top: number) => {
    const kNd = Math.max(0, Math.min(pfdW / 1000, (pfdH - efisH - top) / 820));
    const text = (pfdW - 1000 * kNd) / 2 + ND_TEXT_INSET * kNd;
    return ndUnder + Math.ceil(Math.max(0, sillFall(ndLeft + text, sill) - gsH, sillFall(ndLeft + pfdW - text, sill) - gsH));
  };
  let ndTop = ndUnder;
  if (!pad) {
    // (An iPad's coaming runs level over the whole ND.)
    for (let i = 0; i < 6; i++) ndTop = ndTopFor(ndTop);
    ndTop = Math.max(ndTop, ndTopFor(ndTop));
  }
  const efisPanel = (width: number, height: number, stacked: boolean) => (
    <EfisPanel
      width={width}
      height={height}
      stacked={stacked}
      modes={ND_MODES}
      mode={ndMode}
      modeLabel={(m) => ND_MODE_NAME[m]}
      onMode={setNdMode}
      ranges={ND_RANGES}
      rangeNm={ndRange}
      onRange={setNdRange}
    />
  );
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
      {efisH > 0 && efisPanel(pfdW, efisH, false)}
    </View>
  );
  // A phone's portrait: the ECAM strip's columns either side of the
  // displays, from the PFD's bezel's top to the row's foot; on the right the
  // landing gear lever in its own module under the AUTO BRK pushbuttons.
  const sideTop = Math.max(0, Math.round(PFD_FACE.top * frame.k) - PFD_BEZEL.width - 1);
  const colW = sideW - PANEL_SIDE_PAD;
  const colH = pfdH - sideTop - PANEL_SIDE_FOOT;
  const brkH = Math.ceil(autobrakeColumnHeight(colW));
  const gearModH = colH - brkH - PANEL_SIDE_GAP;
  const gearW = colW - 2 * GEAR_MODULE_PAD - 2;
  const gearLeverH = Math.floor(Math.min(gearModH - 2 * GEAR_MODULE_PAD - 2, gearPlacardHeight(gearW) + CAPTION_H));
  const ecamSide = (side: "left" | "right") => (
    <View style={[styles.ecamSide, { width: sideW, paddingTop: sideTop }, side === "left" ? styles.ecamLeft : styles.ecamRight]}>
      <EcamColumn side={side} width={colW} height={side === "left" ? colH : brkH} data={hud.panel} onAutobrake={onAutobrake} />
      {side === "right" && (
        <Module width={colW} height={gearModH} padding={GEAR_MODULE_PAD} style={styles.gearModule}>
          <GearLever width={gearW} height={gearLeverH} down={gearDown} warning={hud.panel.gearNotDown} onChange={onGearChange} caption />
        </Module>
      )}
    </View>
  );
  // A pair side by side; one at a time, a swipe apart.
  const displays = pair ? (
    <View style={styles.row}>
      <View style={{ width: pfdW, height: pfdH, overflow: "hidden", backgroundColor: COLORS.black }}>{pfdView}</View>
      {ndView}
    </View>
  ) : (
    <GestureDetector gesture={swipe}>
      <View style={{ width: pfdW, height: pfdH, overflow: "hidden", backgroundColor: see ? undefined : COLORS.black }}>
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

  // The windshield from the top of the screen, lying over the top of the
  // displays down to the glareshield's edge (it takes no touches: the swipe
  // is the display's); the bar over its sky, under the status bar's place.
  // On a phone in portrait it lies under the displays instead, down to the
  // pedestal (`see`).
  // An iPad's landscape: down to the lower console's top.
  const windshieldH = pad
    ? Math.ceil(Math.max(pad.left.plate.y, pad.right.plate.y, pad.coaming.y + pad.coaming.h))
    : see
      ? Math.ceil(sillY + pGsH) // to the coaming's foot
      : viewCanvasH;
  const view = (
    <View pointerEvents="none" style={[styles.view, { height: windshieldH }]}>
      {/* Away while the replay or 3D cockpit draws the airport: one at a time on the GPU. */}
      {!replaying && !looking && (
        <OutsideView
          width={viewW}
          height={windshieldH}
          live={live}
          weather={windshieldWeather}
          topInset={insets.top + barH}
          sill={open ? undefined : sill}
          frameBottom={open ? sillY : undefined}
          game
        />
      )}
      {/* A phone's portrait: the window's frame round the view, its
          opening's lower corners under the coaming. */}
      {see && (
        <View
          style={[
            styles.windowOpening,
            {
              left: WINDOW_FRAME.left,
              right: WINDOW_FRAME.right,
              top: Math.max(insets.top, WINDOW_FRAME.top),
              height: windshieldH + WINDOW_FRAME.radius,
            },
          ]}
        />
      )}
    </View>
  );
  const barOver = (
    <View
      pointerEvents="box-none"
      style={[
        styles.barOver,
        BAR_SHADE,
        { paddingTop: insets.top, paddingLeft: isLandscape ? insets.left : 0, paddingRight: isLandscape ? insets.right : 0 },
      ]}
    >
      {bar}
    </View>
  );

  // Portrait: the view's room, the displays, the pedestal and the strip,
  // the windshield and its bar over them.
  const portrait = (
    <View style={styles.column}>
      {see && view}
      <View style={{ height: viewH + pGsH + panelGap }} />
      <View style={[styles.rowCentre, see && styles.instrumentPanel, see && PANEL_SHADE, { height: pfdH }]}>
        {sideW > 0 && ecamSide("left")}
        {displays}
        {sideW > 0 && ecamSide("right")}
      </View>
      {pedestal}
      {gsPortrait}
      {!see && view}
      {fcuZoom}
      {barOver}
      <View pointerEvents="none" style={[styles.notice, { top: top + barH + NOTICE_GAP }]}>
        {notice}
      </View>
    </View>
  );

  // A phone's landscape (phoneLandscape.ts): the PFD and the ND side by
  // side in the middle, as large as they can be, on the ECAM strip, the
  // FCU's band over them; in the left thumb's corner the thrust quadrant
  // and the speedbrake over the rudder; in the right thumb's the stick's
  // panel (or the tilt control), the gear over the flaps beside it; the
  // windshield and its bar over all.
  const plLever = pl ? pl.right.leverW : 0;
  const plColH = pl ? pl.right.h : 0;
  const plGearNat = gearPlacardHeight(plLever) + CAPTION_H;
  const plFlapsNat = flapsLeverHeight(plLever) + CAPTION_H;
  // Where the column is short the flaps keep the more of it: they move
  // through five positions, the gear lever two (PL_GEAR_SHARE at most).
  const plRoom = Math.max(0, plColH - LEVER_GAP);
  const plGearH = Math.floor(plGearNat + plFlapsNat <= plRoom ? plGearNat : Math.min(plGearNat, plRoom * PL_GEAR_SHARE));
  const plFlapsH = Math.floor(Math.min(plFlapsNat, plRoom - plGearH));
  const plStickH = Math.max(0, plColH - TILT_BUTTON_H - PAD);
  const landscapePhone = pl && (
    <View style={styles.fill}>
      <View style={[styles.plate, { top: pl.ct }]}>
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
      <View style={[styles.at, { left: lX0, top: lY0 }]}>
        {displays}
        <View style={[styles.band, { height: pl.stripH }]}>
          <EcamStrip width={lRowW - 2 * BEZEL} height={pl.stripH - 2 * BEZEL} data={hud.panel} gearLights memos={false} onAutobrake={onAutobrake} />
        </View>
      </View>
      {pl.isis && <View style={[styles.at, { left: pl.isis.x, top: pl.isis.y }]}>{isis(pl.isis.w)}</View>}
      {/* The left thumb's corner. */}
      <View style={[styles.at, styles.row, { left: pl.left.x, top: pl.ct + PAD, height: pl.left.h, gap: PAD }]}>
        <ThrustLever
          highlight={lesson === "idle"}
          key={`thr${controlsKey}.${leverSync.n}`}
          width={pl.left.thrW}
          height={pl.left.h}
          leverCl={AIRCRAFT.leverCl}
          leverMct={AIRCRAFT.leverMct}
          detentNotice={!a350} reverseAvailable={a350 ? undefined : reverseAvailable}
          onChange={onThrustChange}
          joystick={joystick.thrust}
          initial={leverSync.thrust}
          stretch
        />
        <SpeedbrakeLever
          key={`sb${controlsKey}.${leverSync.levers}`}
          width={pl.left.leverW}
          height={pl.left.h}
          onChange={onSpeedbrakeChange}
          onArm={onSpoilersArm}
          armed={leverSync.armed}
          initial={leverSync.speedbrake}
          caption
        />
      </View>
      <View style={[styles.at, { left: pl.rudder.x, top: pl.rudder.y }]}>{pedals(pl.rudder.w)}</View>
      {/* The right thumb's corner. */}
      <View style={[styles.at, styles.row, { left: pl.right.x, top: pl.ct + PAD, height: plColH, gap: PAD }]}>
        <View style={{ width: plLever, height: plColH }}>
          {/* After a LOSS OF BRAKING's touchdown the brake panel takes the
              levers' place (they stay mounted, hidden: their positions
              hold). */}
          {brakesShown && (
            <BrakePanel
              width={plLever}
              height={plColH}
              readings={brakeReadings}
              askidOff={askidOff}
              onAskid={onAskid}
              park={parkOn}
              onPark={onPark}
            />
          )}
          <View style={[styles.leverPair, { width: plLever, height: plColH, gap: LEVER_GAP }, brakesShown && styles.hidden]}>
            <GearLever
              width={plLever}
              height={plGearH}
              down={gearDown}
              warning={hud.panel.gearNotDown}
              onChange={onGearChange}
              caption
            />
            <FlapsLever
              key={`fl${controlsKey}.${leverSync.levers}`}
              width={plLever}
              height={plFlapsH}
              onChange={onFlapsChange}
              initial={leverSync.flaps}
              caption
            />
          </View>
        </View>
        {/* The corner: the tilt control's buttons, or the STICK button over
            the stick's panel. */}
        <View style={{ width: pl.right.stickW, height: plColH, gap: PAD }}>
          <TiltPanel
            width={pl.right.stickW}
            height={tiltOn ? plColH : TILT_BUTTON_H}
            tilt={tiltOn}
            stick={tilt.stick}
            onMode={onTiltMode}
            onCentre={centreTilt}
            onTakeover={onTakeover}
          />
          {!tiltOn && plStickH > 0 && (
            <Sidestick
              highlight={highlightStick}
              size={Math.max(80, Math.min(pl.right.stickW, plStickH))}
              travelScale={travelScale}
              zoneWidth={pl.right.stickW}
              zoneHeight={plStickH}
              tactile={!a350}
              onChange={onStickChange}
              joystick={joystick.stick}
              panel
            />
          )}
        </View>
      </View>
      {gsBand}
      {view}
      {fcuZoom}
      {barOver}
      <View pointerEvents="none" style={[styles.notice, { top: insets.top + barH + NOTICE_GAP }]}>
        {notice}
      </View>
    </View>
  );

  // An iPad's landscape (padLandscape.ts): the windshield under all, down
  // to the cockpit's top; the left console (the ECAM strip, the levers and
  // the EFIS knobs, the rudder), the PFD and the ND on the instrument panel
  // under the coaming with the FCU, the right console (the stick); the bar
  // over all.
  const landscapePad = pad && (
    <View style={styles.fill}>
      {view}
      <View
        style={[
          styles.console,
          styles.consoleLeft,
          { left: pad.left.plate.x, top: pad.left.plate.y, width: pad.left.plate.w, height: pad.left.plate.h },
        ]}
      >
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
      <View
        style={[
          styles.console,
          styles.consoleRight,
          { left: pad.right.plate.x, top: pad.right.plate.y, width: pad.right.plate.w, height: pad.right.plate.h },
        ]}
      >
        <View pointerEvents="none" style={[styles.shade, SHADE]} />
      </View>
      <View
        style={[
          styles.at,
          styles.instrumentPanel,
          { left: pad.coaming.x, top: lY0, width: pad.coaming.w, height: layout.h - lY0, paddingLeft: pad.x0 - pad.coaming.x },
        ]}
      >
        {displays}
      </View>
      <View style={[styles.at, styles.band, styles.ecamBand, { left: pad.left.strip.x, top: pad.left.strip.y }]}>
        <EcamStrip
          width={pad.left.strip.w - 2 * BEZEL}
          height={pad.left.strip.h - 2 * BEZEL}
          data={hud.panel}
          gearLights
          levers
          memos={false}
          onAutobrake={onAutobrake}
        />
      </View>
      <View style={[styles.at, { left: pad.left.thrust.x, top: pad.left.thrust.y }]}>
        <ThrustLever
          highlight={lesson === "idle"}
          key={`thr${controlsKey}.${leverSync.n}`}
          width={pad.left.thrust.w}
          height={pad.left.thrust.h}
          leverCl={AIRCRAFT.leverCl}
          leverMct={AIRCRAFT.leverMct}
          detentNotice={!a350} reverseAvailable={a350 ? undefined : reverseAvailable}
          onChange={onThrustChange}
          joystick={joystick.thrust}
          initial={leverSync.thrust}
          stretch
        />
      </View>
      <View style={[styles.at, { left: pad.left.speedbrake.x, top: pad.left.speedbrake.y }]}>
        <SpeedbrakeLever
          key={`sb${controlsKey}.${leverSync.levers}`}
          width={pad.left.speedbrake.w}
          height={pad.left.speedbrake.h}
          onChange={onSpeedbrakeChange}
          onArm={onSpoilersArm}
          armed={leverSync.armed}
          initial={leverSync.speedbrake}
          caption
        />
      </View>
      {/* After a LOSS OF BRAKING's touchdown the brake panel takes the
          flaps', the gear's and the knobs' place (they stay mounted,
          hidden: their positions hold). */}
      {brakesShown && (
        <View style={[styles.at, { left: pad.left.flaps.x, top: pad.left.flaps.y }]}>
          <BrakePanel
            width={pad.left.efis.x + pad.left.efis.w - pad.left.flaps.x}
            height={pad.left.efis.h}
            readings={brakeReadings}
            askidOff={askidOff}
            onAskid={onAskid}
            park={parkOn}
            onPark={onPark}
          />
        </View>
      )}
      <View style={[styles.at, { left: pad.left.flaps.x, top: pad.left.flaps.y }, brakesShown && styles.hidden]}>
        <FlapsLever
          key={`fl${controlsKey}.${leverSync.levers}`}
          width={pad.left.flaps.w}
          height={pad.left.flaps.h}
          onChange={onFlapsChange}
          initial={leverSync.flaps}
          caption
        />
      </View>
      <View style={[styles.at, { left: pad.left.gear.x, top: pad.left.gear.y }, brakesShown && styles.hidden]}>
        <GearLever
          width={pad.left.gear.w}
          height={pad.left.gear.h}
          down={gearDown}
          warning={hud.panel.gearNotDown}
          onChange={onGearChange}
          caption
        />
      </View>
      <View style={[styles.at, styles.efisColumn, { left: pad.left.efis.x, top: pad.left.efis.y }, brakesShown && styles.hidden]}>
        {efisPanel(pad.left.efis.w, pad.left.efis.h, true)}
      </View>
      <View style={[styles.at, { left: pad.left.rudder.x, top: pad.left.rudder.y }]}>{pedals(pad.left.rudder.w)}</View>
      {pad.right.isis && (
        <View style={[styles.at, { left: pad.right.isis.x, top: pad.right.isis.y }]}>{isis(pad.right.isis.w)}</View>
      )}
      {/* The bottom right corner: the tilt control's buttons, or the STICK
          button over the stick's panel. */}
      <View style={[styles.at, { left: pad.right.tilt.x, top: pad.right.tilt.y }]}>
        <TiltPanel
          width={pad.right.tilt.w}
          height={tiltOn ? pad.right.stick.y + pad.right.stick.h - pad.right.tilt.y : pad.right.tilt.h}
          tilt={tiltOn}
          stick={tilt.stick}
          onMode={onTiltMode}
          onCentre={centreTilt}
          onTakeover={onTakeover}
        />
      </View>
      {!tiltOn && pad.right.stick.h > 0 && (
        <View style={[styles.at, { left: pad.right.stick.x, top: pad.right.stick.y }]}>
          <Sidestick
            highlight={highlightStick}
            size={Math.max(80, Math.min(pad.right.stick.w, pad.right.stick.h))}
            travelScale={travelScale}
            zoneWidth={pad.right.stick.w}
            zoneHeight={pad.right.stick.h}
            tactile={!a350}
            onChange={onStickChange}
            joystick={joystick.stick}
            knobMax={STICK_KNOB_TABLET}
            panel
          />
        </View>
      )}
      {gsPad}
      {fcuZoom}
      {barOver}
      <View pointerEvents="none" style={[styles.notice, { top: insets.top + barH + NOTICE_GAP }]}>
        {notice}
      </View>
    </View>
  );

  // Keep the first report focused on replay without changing Career unlocks.
  const nextLevel = report?.firstLanding ? null : report?.opened;
  const replayTip = !!report?.firstLanding && !!replay;

  // The status bar is hidden by the route (app/flightgame/_layout.tsx).
  return (
    <View style={styles.safe} onLayout={onRootLayout}>
      <View
        style={[
          styles.root,
          NO_BROWSER_GESTURES,
          { paddingLeft: isLandscape ? 0 : insets.left, paddingRight: isLandscape ? 0 : insets.right },
        ]}
      >
        {W > 0 && !looking && (isLandscape ? (landscapePhone ?? landscapePad) : portrait)}
        {/* The live 3D cockpit over the panel, under the landing's words and
            cards; away while the replay draws the airport (one at a time on
            the GPU). */}
        {looking && !replaying && W > 0 && (
          <View style={styles.look} accessibilityViewIsModal>
            <CockpitView
              aircraft={a350 ? "A350" : "A320"} live={live} gauges={gauges} glass={glass} weather={windshieldWeather}
              framing={framing} onReady={onDeckUp} onFailed={onDeckFailed}
              cameraButton={{ top: insets.top + (barH - btn) / 2, left: insets.left + FOOT_GAP + 58, height: btn }}
            />
            {fcuZoom}
            <View pointerEvents="box-none" style={[styles.lookBar, { top: insets.top + (barH - btn) / 2, left: insets.left + FOOT_GAP, right: insets.right + FOOT_GAP }]}>
              <PillButton small glass text="footnote" title="2D" accessibilityLabel="Back to the instrument panel" onPress={() => onLook(false)} style={{ height: btn, paddingHorizontal: 12 }} />
              {buttons}
            </View>
            <View pointerEvents="box-none" style={[styles.lookControls, { left: insets.left + FOOT_GAP, right: insets.right + FOOT_GAP, bottom: insets.bottom + FOOT_GAP, height: foot.h }]}>
              <ThrustLever
                highlight={lesson === "idle"}
                key={`thr3d.${leverSync.n}`}
                width={foot.thrustW}
                height={foot.h}
                leverCl={AIRCRAFT.leverCl}
                leverMct={AIRCRAFT.leverMct}
                onChange={onThrustChange}
                joystick={joystick.thrust}
                initial={leverSync.thrust}
                stretch
              />
              {/* The rudder knob: beside the levers, for the left thumb
                  once they are at idle; in landscape over their inner edge. */}
              <View pointerEvents="box-none" style={foot.knobOver
                ? { position: "absolute", left: foot.thrustW - KNOB_PANEL_W, bottom: foot.h + LOOK_KNOB_GAP }
                : styles.lookKnob}>
                <RudderKnob onChange={onRudderChange} joystick={joystick.rudder} />
              </View>
              {tiltOn ? (
                <TiltPanel width={foot.stickW} height={foot.h} tilt stick={tilt.stick} onMode={onTiltMode} onCentre={centreTilt} onTakeover={onTakeover} />
              ) : (
                <Sidestick
                  highlight={highlightStick}
                  size={Math.max(80, Math.min(foot.stickW, foot.h))}
                  travelScale={travelScale}
                  zoneWidth={foot.stickW}
                  zoneHeight={foot.h}
                  onChange={onStickChange}
                  joystick={joystick.stick}
                  panel
                />
              )}
            </View>
          </View>
        )}
        {deckLoading && (
          <CockpitLoading aircraft={a350 ? "A350" : "A320"} width={layout.w} height={layout.h}
            close={{ top: insets.top + (barH - btn) / 2, right: insets.right + FOOT_GAP, size: btn }}
            note={asking ? ASKING[asking] : undefined} onClose={onClosePress} />
        )}
        {/* In portrait over the windshield, between the bar and the
            glareshield, so the instruments stay in view. */}
        {landing && flow.stamp && <TouchdownStamp stamp={flow.stamp} centreY={(insets.top + barH + sillY) / 2} />}
        {landing && lesson === "done" && cue && !flow.stamp && <FlareCueChip cue={cue} centreY={(insets.top + barH + sillY) / 2} />}
        {/* The GPWS caution drills' GPWS/G/S pushbutton, at the left under the bar. */}
        {gpwsDrill && !failureDebrief && (
          <View pointerEvents="none" style={[styles.gpws, { top: insets.top + barH + NOTICE_GAP, left: insets.left + NOTICE_GAP }]}>
            <GpwsLight lit={gpwsLit} />
          </View>
        )}
        {/* A failure's callout chips, under the bar, over the windshield. */}
        {chips && (
          <View pointerEvents="box-none" style={[styles.notice, { top: insets.top + barH + NOTICE_GAP }]}>
            <CalloutChips
              chips={chips}
              onTap={onCallout}
              compact={wideL}
              maxWidth={wideL ? Math.max(260, lRowW + 2 * LAND_GAP) : undefined}
            />
          </View>
        )}
        {failureDebrief && (
          <DebriefDeck
            report={failureDebrief.report}
            kicker={`${failureDebrief.report.title} · memory items`}
            best={failureDebrief.best}
            newBest={failureDebrief.newBest}
            onReplay={replay ? onReplay : undefined}
            actions={[
              { label: "Exit", onPress: onClose },
              { label: "Fly it again", onPress: onReset, primary: true },
            ]}
          />
        )}
        {lesson !== "done" && !deckLoading && (flow.phase === "brief" || flow.phase === "flying") && (
          <LandingCoach step={lesson} tilt={tiltOn} feet={hud.pfd.raFt ?? LANDING_START_RA_FT} flareFt={flareFt}
            top={Math.max(insets.top + barH, sillY - 10)} skip={() => teach({ type: "finish" })} />
        )}
        {game && report && (
          <DeviceLook>
          <ChallengeReport
            kicker={round ? contestTitle : game.kicker}
            contest={!!round}
            extra={extra}
            // A match's result goes back by its own button, under the scores.
            share={result && !round?.invite && <ShareResult invite={result} landing={sharedLanding} icon={TOP_BUTTON} />}
            insets={insets}
            track={replay}
            flareFt={flareFt}
            ghost={!round && game.kind === "challenge" ? ghost : null}
            earlier={report.earlier}
            onRanking={round || game.kind === "career" ? undefined : onRanking}
            sunset={game.kind !== "career"}
            report={report.report}
            touchdown={report.touchdown}
            peakG={report.peakG}
            bounced={report.bounced}
            subtitle={report.firstLanding && report.opened ? "" : report.subtitle}
            replayTip={replayTip}
            stars={report.stars}
            newBest={report.newBest}
            celebrate={report.celebrate}
            awards={!round && <AwardChips awards={report.awards} />}
            footnote={round ? undefined : game.kind === "challenge" ? ranking.line : game.kind === "daily" ? dailyLine.line : undefined}
            onFootnote={round ? undefined : game.kind === "challenge" ? ranking.onPress : game.kind === "daily" ? dailyLine.onPress : undefined}
            // The way out is the card's cross; Replay leads the foot in
            // Exit's former place (13 Dec 2026, the user).
            onClose={onClose}
            actions={[
              ...(replay ? [{ label: "Replay", icon: "play-arrow" as const, onPress: onReplay, primary: replayTip }] : []),
              ...(game.kind === "career"
                ? [
                    { label: "Fly again", onPress: onReset, primary: !nextLevel && !replayTip },
                    ...(nextLevel ? [{ label: "Next level", onPress: () => onLevel(nextLevel), primary: true }] : []),
                  ]
                : [
                    { label: "Fly again", onPress: onReset, primary: !replayTip },
                  ]),
            ]}
          />
          </DeviceLook>
        )}
        {!landing && debriefShown && <DeviceLook><DebriefOverlay extra={extra} debrief={debriefShown} onReplay={replay ? onReplay : undefined} onAgain={onReset} onExit={onClose} /></DeviceLook>}
        {replaying && replay && <ReplayOverlay ghost={ghost} invite={result} replyTo={round?.invite} landing={sharedLanding} score={report?.report.score ?? debriefShown?.landing?.score} track={replay} weather={filmWeather} insets={insets} onClose={onReplayDone} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  look: { ...StyleSheet.absoluteFill, backgroundColor: INK.bg },
  lookBar: { position: "absolute", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lookKnob: { width: KNOB_COL, alignItems: "center", marginRight: "auto" }, // beside the levers on an iPad too
  lookControls: { position: "absolute", flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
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
  isisHead: {
    alignSelf: "center",
  },
  leverRow: {
    alignItems: "center",
  },
  leverPair: {
    justifyContent: "center",
  },
  rowCentre: {
    flexDirection: "row",
    justifyContent: "center",
    backgroundColor: COLORS.black,
  },
  instrumentPanel: {
    backgroundColor: COCKPIT.panel,
  },
  // An iPad's landscape: a console either side of the instrument panel,
  // lit along its top; the ECAM strip's band and the EFIS knobs' panel
  // rounded on it.
  console: {
    position: "absolute",
    backgroundColor: COCKPIT.pedestal,
    borderTopWidth: 1.5,
    borderColor: COCKPIT.coamingEdge,
    overflow: "hidden",
  },
  // Rounded toward the coaming, as it is.
  consoleLeft: {
    borderTopRightRadius: COAMING_RADIUS / 2,
  },
  consoleRight: {
    borderTopLeftRadius: COAMING_RADIUS / 2,
  },
  ecamBand: {
    borderRadius: 12,
  },
  efisColumn: {
    borderRadius: 12,
    overflow: "hidden",
  },
  coaming: {
    position: "absolute",
    left: 0,
    borderTopLeftRadius: COAMING_RADIUS,
    borderTopRightRadius: COAMING_RADIUS,
    borderTopWidth: 1.5,
    borderColor: COCKPIT.coamingEdge,
    backgroundColor: COCKPIT.coamingBottom,
    // Over the instrument panel, its shadow on it.
    boxShadow: `0px 6px 12px ${COCKPIT.shadow}`,
  },
  coamingShade: {
    position: "absolute",
    left: 0,
    height: 12,
  },
  recess: {
    position: "absolute",
    borderRadius: 10,
    backgroundColor: COCKPIT.recess,
    // Sunk in the coaming: dark along its top inside, lit along its foot.
    boxShadow: `inset 0px 3px 5px rgba(0, 0, 0, 0.9), 0px 1px 0px ${COCKPIT.lit}`,
  },
  column: {
    flex: 1,
    flexDirection: "column",
  },
  fill: {
    flex: 1,
  },
  // A phone's landscape: the FCU's band, and the grip under it.
  bandCrop: {
    overflow: "hidden",
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  bandGrip: {
    alignItems: "center",
    justifyContent: "center",
  },
  grip: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: GLARESHIELD.grip,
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
  view: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    overflow: "hidden",
  },
  // The window's opening: the frame is its shadow, spread over the rest of
  // the view; its edge lit, the glass shaded just inside it.
  windowOpening: {
    position: "absolute",
    borderRadius: WINDOW_FRAME.radius,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    boxShadow: `0px 0px 0px 3px ${COCKPIT.frameTop}, 0px 0px 0px 400px ${COCKPIT.frameBottom}, inset 0px 2px 10px rgba(0, 0, 0, 0.45)`,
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
  plateRow: {
    backgroundColor: COCKPIT.pedestal,
  },
  moduleAt: {
    margin: MODULE_GAP,
  },
  stickModule: {
    gap: PAD,
  },
  hidden: {
    display: "none",
  },
  rudderRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  rudderLeft: {
    alignItems: "flex-start",
    paddingLeft: GS_SIDE,
  },
  foot: {
    flex: 1, // the ECAM strip, then black down the home indicator's reserve
  },
  ecamSide: {
    height: "100%",
  },
  gearModule: {
    marginTop: PANEL_SIDE_GAP,
    alignItems: "center",
    justifyContent: "center",
  },
  ecamLeft: {
    alignItems: "flex-end",
  },
  ecamRight: {
    alignItems: "flex-start",
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#2a3138",
  },
  band: {
    padding: BEZEL,
    backgroundColor: COLORS.black,
  },
  gpws: {
    position: "absolute",
  },
  shade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 10,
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
  notice: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
});
