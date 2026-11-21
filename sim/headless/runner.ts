// Flies a scenario without any display: in tests, to build chapter snapshots,
// and from the command line (npm run sim:run). Uses the same clock and step
// as the app, so a headless run is the session the viewer would watch.
import { SEA_LEVEL, step, type Env, type Inputs } from "../aircraft/integrator";
import { groundSpeed, groundTrack, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { SimClock } from "../core/clock";
import { EventLog, type SimEvent } from "../core/events";
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { windAt, windInit, type WindSetting } from "../world/wind";

export type ScenarioEvent = SimEvent & { data?: Record<string, number | string | boolean> };
export type Emit = (type: string, data?: ScenarioEvent["data"]) => void;

export interface Scenario {
  id: string;
  title: string;
  profile: AircraftProfile;
  initial: () => AircraftState;
  pilot: (t: number, s: AircraftState) => Inputs;
  durationS: number;
  // The weather, and the seed of its gusts and turbulence; still air if absent.
  wind?: WindSetting;
  seed?: number;
  // The ground's height under a point north and east (the runway's
  // terrain: runways.ts); at sea level if absent.
  ground?: (northM: number, eastM: number) => number;
  // Called after every step; emits the scenario's events.
  observe?: (t: number, s: AircraftState, emit: Emit) => void;
}

export type TraceRow = {
  t: number;
  northM: number;
  eastM: number;
  altFt: number;
  casKt: number;
  vsFpm: number;
  pitchDeg: number;
  bankDeg: number;
  headingDeg: number;
  trackDeg: number;
  gsKt: number;
  n1Pct: number;
  lever: number;
  onGround: boolean;
};

export type RunResult = {
  trace: TraceRow[];
  events: readonly ScenarioEvent[];
  final: AircraftState;
};

const row = (t: number, s: AircraftState): TraceRow => ({
  t,
  northM: s.x,
  eastM: s.y,
  altFt: -s.z * M_TO_FT,
  casKt: tasToCas(s.vTAS, -s.z) * MS_TO_KT,
  vsFpm: verticalSpeed(s) * MS_TO_FPM,
  pitchDeg: s.theta * R2D,
  bankDeg: s.phi * R2D,
  headingDeg: ((s.psi * R2D) % 360 + 360) % 360,
  trackDeg: ((groundTrack(s) * R2D) % 360 + 360) % 360,
  gsKt: groundSpeed(s) * MS_TO_KT,
  n1Pct: s.n1 * 100,
  lever: s.thrustCmd,
  onGround: s.onGround,
});

export function runScenario(sc: Scenario, { sampleEveryS = 0.5 } = {}): RunResult {
  const clock = new SimClock();
  const log = new EventLog<ScenarioEvent>();
  let s = sc.initial();
  const trace: TraceRow[] = [row(0, s)];
  const every = Math.max(1, Math.round(sampleEveryS / clock.dt));
  const steps = Math.round(sc.durationS / clock.dt);

  let weather = windInit(sc.seed ?? 1);
  clock.run(steps, (dt, t) => {
    const inputs = sc.pilot(t, s);
    const groundElevM = sc.ground ? sc.ground(s.x, s.y) : 0;
    let env: Env = groundElevM === 0 ? SEA_LEVEL : { groundElevM };
    if (sc.wind) {
      const w = windAt(sc.wind, weather, s, dt, groundElevM);
      weather = w.state;
      env = { groundElevM, wind: w.air };
    }
    s = step(sc.profile, s, inputs, dt, env);
    const now = t + dt;
    sc.observe?.(now, s, (type, data) => log.emit({ t: now, type, ...(data ? { data } : {}) }));
    if (clock.steps % every === every - 1) trace.push(row(now, s));
  });
  return { trace, events: log.events, final: s };
}

const COLUMNS: (keyof TraceRow)[] = [
  "t",
  "northM",
  "eastM",
  "altFt",
  "casKt",
  "vsFpm",
  "pitchDeg",
  "bankDeg",
  "headingDeg",
  "trackDeg",
  "gsKt",
  "n1Pct",
  "lever",
  "onGround",
];

export function traceToCsv(trace: TraceRow[]): string {
  const fmt = (v: number | boolean) => (typeof v === "boolean" ? (v ? "1" : "0") : String(Math.round(v * 1000) / 1000));
  return [COLUMNS.join(","), ...trace.map((r) => COLUMNS.map((c) => fmt(r[c])).join(","))].join("\n") + "\n";
}
