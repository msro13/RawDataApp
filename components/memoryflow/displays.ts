// What the flight deck shows of the aircraft in a memory item's flow
// (craft.ts): the PFD, the ND, the FCU, the E/WD and the levers, by the
// game's own displays. Pure, tested in
// components/__tests__/memoryFlow.test.ts.
import type { GameAircraft } from "@/components/aircraft/choice";
import { gaugesOf } from "@/components/flightgame/cockpit/feed";
import type { GlassData } from "@/components/flightgame/cockpit/Glass";
import type { Gauges } from "@/components/flightgame/cockpit/instruments";
import { panelData } from "@/components/flightgame/ecamData";
import { altText, type FcuView, hdgText, spdText, vsText } from "@/components/flightgame/fcu/display";
import type { NdData } from "@/components/flightgame/nd/GameNavDisplay";
import { ndRoute, toWaypoint } from "@/components/flightgame/nd/route";
import { NO_RA, type PfdLive } from "@/components/flightgame/pfd/liveData";
import type { PFDData } from "@/components/flightgame/pfd/PFD";
import { pfdData, pfdLive } from "@/components/flightgame/pfd/pfdData";
import { poseOf } from "@/components/flightgame/outside/livePose";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import type { Flow } from "@/data/memoryFlows";
import { trimState } from "@/sim/aircraft/integrator";
import { gameProfile } from "@/sim/aircraft/profiles/game";
import type { AircraftState } from "@/sim/aircraft/state";
import type { Fma } from "@/sim/autoflight/fma";
import { D2R, FT_TO_M, KT_TO_MS, MS_TO_KT, NM_TO_M, R2D } from "@/sim/units";
import { casToTas } from "@/sim/world/atmosphere";
import { GAME_ILS, GAME_RUNWAY_ID } from "@/sim/world/runways";
import { raSectors } from "@/sim/world/traffic";

import { craftAt, freshModes, RUNWAY_FT, type Shown } from "./craft";

const COURSE = GAME_ILS.runwayCourseRad;
const VAPP_KT = 137;
const V2_KT = 135, V1_KT = 121, VR_KT = 131;
// The scenery is drawn from no higher than this: from a cruise level the
// ground is haze.
export const SEEN_FT = 12000;
const TRAFFIC_S = 34; // from the TA to passing

// The surfaces on the profile's ladder (0, 1, 1+F, 2, 3, FULL) by the lever.
const LADDER = [0, 1, 3, 4, 5];
export function rungAt(lever: number): number {
  const i = Math.max(0, Math.min(LADDER.length - 2, Math.floor(lever)));
  return LADDER[i] + (LADDER[i + 1] - LADDER[i]) * Math.max(0, Math.min(1, lever - i));
}

const bases = new Map<GameAircraft, AircraftState>();
export function stateOf(aircraft: GameAircraft, flow: Flow, c: Shown): AircraftState {
  const p = gameProfile(aircraft);
  let base = bases.get(aircraft);
  if (!base) bases.set(aircraft, (base = trimState(p, { altFt: 1500, casKt: VAPP_KT, conf: "FULL", gearDown: true }).state));
  const altM = c.altFt * FT_TO_M;
  const v = Math.max(0.5, casToTas(Math.max(0.5, c.iasKt) * KT_TO_MS, altM));
  const gamma = Math.asin(Math.max(-0.5, Math.min(0.5, (c.vsFpm * FT_TO_M) / 60 / Math.max(v, 20))));
  // Along the runway's course from where the flow begins, then as it heads.
  const off = flow.start.hdgDeg * D2R;
  const start = -flow.start.outNm * NM_TO_M, on = c.along * NM_TO_M;
  const psi = COURSE + c.hdgDeg * D2R;
  const target = LADDER[Math.round(c.flaps)];
  return {
    ...base,
    x: GAME_ILS.thresholdX_m + start * Math.cos(COURSE) + on * Math.cos(COURSE + off),
    y: GAME_ILS.thresholdY_m + start * Math.sin(COURSE) + on * Math.sin(COURSE + off),
    z: -altM,
    vTAS: v,
    gamma: c.ground ? 0 : gamma,
    psi,
    phi: c.bankDeg * D2R,
    theta: c.pitchDeg * D2R,
    alpha: c.ground ? 0 : c.pitchDeg * D2R - gamma,
    thrustCmd: c.thrust,
    n1: c.n1Pct / 100,
    reverser: Math.max(0, -c.thrust - 0.1) / 0.9,
    onGround: c.ground,
    stickX: c.roll,
    stickY: c.pull,
    flapsLever: Math.round(c.flaps),
    confTarget: target,
    confPos: rungAt(c.conf),
    gearDown: c.gear > 0.5,
    gearPos: Math.max(0, Math.min(1, c.gearPos)),
    speedbrakeLever: c.speedbrake,
    speedbrakePos: c.speedbrake,
    spoilersArmed: false,
    autobrake: "OFF",
  };
}

function fmaOf(c: Shown): Fma {
  const active = c.thrust <= 25 / 45 + 0.01 && c.thrust > 0.01;
  return {
    thrust: [...c.mode],
    vertical: c.vertical,
    verticalArmed: c.vertical === "OP DES" || (c.vertical.startsWith("V/S") && c.alt > 0) ? ["ALT"] : [],
    lateral: c.lateral,
    lateralArmed: [],
    capability: c.vertical === "G/S" && c.ap ? ["CAT 3", "SINGLE"] : [],
    minimum: null,
    ap: c.ap ? "AP1" : "",
    fd: c.fd ? "1 FD 2" : "",
    athr: c.athr ? "A/THR" : "",
    athrActive: active,
  };
}

// The FCU's windows. Its heading is of the runway's course, as the rest.
function fcuOf(c: Shown): FcuView {
  return {
    spd: c.spd === null ? { mach: c.altFt > 28000, text: "---", dot: true } : { mach: false, text: spdText(c.spd, false), dot: false },
    hdg: c.hdg === null ? { text: "---", dot: true } : { text: hdgText(COURSE * R2D + c.hdg), dot: false },
    trkFpa: false,
    alt: { text: altText(c.alt), dot: false },
    vs: { text: c.vs === null ? "-----" : vsText(c.vs, false) },
    lights: {
      SPD_MACH: false, TRK_FPA: false, AP1: c.ap, AP2: false, ATHR: c.athr, EXPED: false, METRIC: false,
      LOC: c.lateral === "LOC" && c.vertical !== "G/S", APPR: c.vertical === "G/S",
    } as FcuView["lights"],
  };
}

export type Scene = { craft: Shown; live: PfdLive; glass: GlassData; gauges: Gauges; altFt: number; vsFpm: number; state: AircraftState };

// The pilot flying is in the right-hand seat, as the 3D cockpit opens.
export function sceneOf(aircraft: GameAircraft, flow: Flow, at: number, t: number, seconds: number, craft: Shown = craftAt(flow, at, t)): Scene {
  const c = craft;
  const p = gameProfile(aircraft);
  const s = stateOf(aircraft, flow, c);
  // Speeds that cannot be true: they swing, each in its own way.
  const wrong = c.wander * (Math.sin(seconds * 1.1) + 0.6 * Math.sin(seconds * 2.7 + 1));
  const iasKt = Math.max(0, c.iasKt + wrong);
  // The orders lead: where this step leaves the aircraft.
  const goal = craftAt(flow, at, 1e3);
  const bars = c.fd && c.vertical !== "";
  const headingDeg = s.psi * R2D;
  const live: PfdLive = {
    ...pfdLive(s, headingDeg, undefined, p),
    simSeconds: seconds,
    iasKt,
    stbyKt: c.iasKt,
    altFt: c.altFt,
    vsFpm: c.ground ? 0 : c.vsFpm,
    fdPitchDeg: bars ? goal.pitchDeg : 0,
    fdBankDeg: bars ? goal.bankDeg : 0,
  };
  const data = pfdData(p, s);
  const selected = c.spd ?? (c.altFt > 28000 ? 262 : flow.start.ground || c.vertical === "SRS" ? V2_KT + 10 : VAPP_KT);
  const fma = fmaOf(c);
  const pfd: PFDData = {
    ...data,
    // Too high for the radio altimeters: nothing written, not their failure.
    raFt: data.raFt ?? NO_RA,
    iasKt,
    altFt: c.altFt,
    vsFpm: live.vsFpm,
    headingDeg,
    stalled: c.stall,
    crashed: false,
    speedTrendKt: undefined,
    fma,
    fmaBoxes: freshModes(flow, at, t),
    flashOn: Math.floor(seconds * 2) % 2 === 0,
    fdPitchDeg: bars ? live.fdPitchDeg : undefined,
    fdBankDeg: bars ? live.fdBankDeg : undefined,
    fpdFpaDeg: undefined,
    fpdBankDeg: undefined,
    selTrackDeg: c.hdg === null ? COURSE * R2D : COURSE * R2D + c.hdg,
    selAltFt: c.alt,
    birdOn: false,
    speedTargetKt: selected,
    speedTargetManaged: c.spd === null,
    windshear: c.windshear,
    wsAhead: c.ahead,
    terrain: c.terrain,
    raSectors: c.traffic === "RA" ? raSectors("CLIMB") : null,
    ...(c.ground && { v1Kt: V1_KT, vrKt: VR_KT }),
  };
  const route = routeOf(aircraft, flow);
  // The traffic closes from ahead, a little right, and passes underneath.
  const gone = Math.min(1, (before(flow, at) + t) / TRAFFIC_S);
  const nd: NdData = {
    gsKt: s.vTAS * MS_TO_KT,
    tasKt: s.vTAS * MS_TO_KT,
    windFromDeg: headingDeg,
    windKt: 0,
    to: toWaypoint(route, s),
    locNorm: pfd.locNorm ?? 0,
    gsNorm: pfd.gsNorm ?? 0,
    locValid: pfd.locValid ?? false,
    gsValid: pfd.gsValid ?? false,
    dmeNm: pfd.ilsDmeNm ?? 0,
    selTrackDeg: pfd.selTrackDeg,
    ...(c.ahead && { pws: { brgDeg: headingDeg + (c.ahead === "AMBER" ? 14 : 2), distNm: 2.4, radiusNm: 0.7, level: c.ahead } }),
    ...(c.traffic && {
      traffic: { relBrgDeg: 14 + 40 * gone, distNm: 4.2 - 3 * gone, relAltHundreds: Math.round((flow.start.altFt - 300 - c.altFt) / 100), arrow: "UP" as const, level: c.traffic },
    }),
  };
  const panel = panelData(p, s);
  const fcu = fcuOf(c);
  const gauges = gaugesOf(fcu, nd, { ...panel, n1Pct: c.n1Pct }, c.thrust, c.lateral, c.vertical, {
    flaps: Math.round(c.flaps * 100) / 100,
    speedbrake: c.speedbrake,
    gearDown: c.gear > 0.5,
    stick: { side: 2, roll: c.roll, pitch: c.pull },
    a320: aircraft === "A320"
      ? {
          autobrake: "OFF", decel: false, slatIdx: panel.slatIdx, flapIdx: panel.flapIdx, confMoving: Math.abs(c.conf - c.flaps) > 0.02,
          gearNotDown: false, overspeed: null, ecam: c.ecam.map((text) => ({ text, kind: "title" as const })), armed: false,
          warn: c.chime, caut: c.wander > 0 && c.ecam.length > 0, fd: [c.fd, c.fd], ls: c.vertical === "G/S",
        }
      : undefined,
  });
  return {
    craft: c,
    live,
    glass: {
      pfd, ls: data.locValid === true && c.altFt < 6000 && c.lateral === "LOC", altLaw: c.stall, leverMct: p.leverMct, nd, route, mode: "ARC",
      rangeNm: c.traffic || c.ahead ? 10 : 20,
    },
    gauges: { ...gauges, gearLever: Math.round(c.gear * 100) / 100 },
    altFt: Math.round(c.altFt),
    vsFpm: Math.round(live.vsFpm / 10) * 10,
    state: s,
  };
}

const routes = new Map<string, ReturnType<typeof ndRoute>>();
function routeOf(aircraft: GameAircraft, flow: Flow) {
  let route = routes.get(flow.id);
  if (!route) {
    const s = stateOf(aircraft, flow, craftAt(flow, -1, 0));
    routes.set(flow.id, (route = ndRoute(s, undefined, s.vTAS * MS_TO_KT, GAME_RUNWAY_ID)));
  }
  return route;
}

const CUE = 5;
const before = (flow: Flow, at: number) => (at < 0 ? 0 : CUE + at * 6);

// Outside: the live values as the windshield has them.
export function poseIn(live: PfdLive) {
  const pose = poseOf(live);
  return live.altFt > SEEN_FT ? { ...pose, heightFt: SEEN_FT - RUNWAY_FT, eyeFt: SEEN_FT - RUNWAY_FT } : pose;
}
// By day, on the runway's own wind; in cloud where the flow is.
export const weatherOf = (flow: Flow): OutsideWeather => (flow.inCloud ? { cloudBaseFt: 700, visibilityM: 1500 } : { visibilityM: 60000 });
