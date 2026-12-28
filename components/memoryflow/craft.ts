// The aircraft through a memory item's flow: where it is at any moment of
// any step, worked out from the flow alone (data/memoryFlows.ts), so that
// a step taken back shows what it showed before. A demonstration of the
// actions and their order, not the flight model: that is flown in the
// drill. Pure, tested in components/__tests__/memoryFlow.test.ts.
import type { Craft, Flow, FlowStep } from "@/data/memoryFlows";
import { GAME_ILS } from "@/sim/world/runways";

import { DEED_S, stepS } from "./player";

const FT = 0.3048;
export const RUNWAY_FT = GAME_ILS.thresholdElevation_m / FT;

// The surfaces and the gear follow their levers.
export type Shown = Craft & { conf: number; gearPos: number; along: number };
type Num = { [K in keyof Shown]: Shown[K] extends number ? K : never }[keyof Shown];

// Moved by hand in a moment, whatever the aircraft takes to answer.
const HAND_S: Partial<Record<Num, number>> = {
  thrust: 0.9, flaps: 0.5, gear: 0.45, speedbrake: 0.9, roll: 0.4, pull: 0.5, signs: 0.2, askid: 0.2, park: 0.3, mask: 0.6, pedals: 0.5,
};
const CONF_S = 3.2;
const GEAR_S = 4;
const ENTER_S = 1;

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
// Its area from 0 to k: what a rate that eases adds up to.
const area = (k: number) => (k <= 0 ? 0 : k >= 1 ? k - 0.5 : k ** 3 - k ** 4 / 2);

export const NUMBERS = [
  "vsFpm", "iasKt", "hdgDeg", "pitchDeg", "bankDeg", "thrust", "n1Pct", "flaps", "gear", "speedbrake", "roll", "pull", "signs", "askid",
  "park", "mask", "pedals", "psi", "wander", "conf", "gearPos",
] as const satisfies readonly Num[];
const isNumber = (key: string): key is (typeof NUMBERS)[number] => (NUMBERS as readonly string[]).includes(key);

const startOf = (flow: Flow): Shown => ({ ...flow.start, altFt: flow.start.altFt || RUNWAY_FT, conf: flow.start.flaps, gearPos: flow.start.gear, along: 0 });

const whole = (o: Partial<Craft>): Partial<Shown> => ({
  ...o,
  ...(o.flaps !== undefined && { conf: o.flaps }),
  ...(o.gear !== undefined && { gearPos: o.gear }),
});

// The true airspeed is near enough 1.6% more a thousand feet.
export const tasOf = (c: Pick<Craft, "iasKt" | "altFt">) => c.iasKt * (1 + (0.016 * c.altFt) / 1000);

type Ramp = { from: number; to: number; t0: number; s: number };
const sum = (v: number, ramps: readonly Ramp[], t: number) => ramps.reduce((x, r) => x + (r.to - r.from) * ease((t - r.t0) / r.s), v);
const total = (v: number, ramps: readonly Ramp[], t: number) => ramps.reduce((x, r) => x + (r.to - r.from) * r.s * area((t - r.t0) / r.s), v * t);

function within(from: Shown, step: FlowStep | undefined, t: number): Shown {
  const enter = whole(step?.enter ?? {});
  const by = whole(step?.by ?? {});
  const over = step?.over ?? 2;
  const done = t >= DEED_S;
  const now: Shown = { ...from };
  const ramps = {} as Record<string, Ramp[]>;
  for (const key of NUMBERS) {
    const list: Ramp[] = [];
    const a = from[key], b = enter[key] ?? a, c = by[key] ?? b;
    if (b !== a) list.push({ from: a, to: b, t0: 0, s: HAND_S[key] ?? ENTER_S });
    if (c !== b) list.push({ from: b, to: c, t0: DEED_S, s: key === "conf" ? CONF_S : key === "gearPos" ? GEAR_S : (HAND_S[key] ?? over) });
    ramps[key] = list;
    now[key] = sum(a, list, t);
  }
  for (const o of [enter, ...(done ? [by] : [])]) {
    for (const [key, value] of Object.entries(o)) if (!isNumber(key)) Object.assign(now, { [key]: value });
  }
  // The stick there and back, the hand off it as the aircraft gets there.
  if (step?.nudge && t > DEED_S) {
    const held = Math.max(0.8, over * 0.75);
    const k = ease((t - DEED_S) / 0.35) - ease((t - DEED_S - held) / 0.5);
    now.roll += (step.nudge.roll ?? 0) * k;
    now.pull += (step.nudge.pull ?? 0) * k;
  }
  if (step?.pulses) {
    const beat = 1.25, u = (t - DEED_S) / beat;
    const n = Math.floor(u);
    const on = u >= 0 && n < step.pulses ? ease((u - n) / 0.2) - ease((u - n - 0.45) / 0.2) : 0;
    now.park += on;
    now.psi += 900 * on;
  }
  // The heights and the way flown add up what the rates were.
  const climbed = total(from.vsFpm, ramps.vsFpm, t) / 60;
  now.altFt = now.ground ? RUNWAY_FT : Math.max(RUNWAY_FT, from.altFt + climbed);
  now.along = from.along + (total(from.iasKt, ramps.iasKt, t) * (1 + (0.016 * from.altFt) / 1000)) / 3600;
  return now;
}

const ends = new WeakMap<Flow, Shown[]>();
// As step `at` begins (−1: how it all begins), the ones before it done.
function before(flow: Flow, at: number): Shown {
  let list = ends.get(flow);
  if (!list) ends.set(flow, (list = [startOf(flow)]));
  for (let i = list.length; i <= at + 1; i++) list.push(within(list[i - 1], flow.steps[i - 2], stepS(flow, i - 2)));
  return list[at + 1];
}

export const craftAt = (flow: Flow, at: number, t: number): Shown => within(before(flow, at), flow.steps[at], t);

// Which of the FMA's modes are new with this step: boxed.
export function freshModes(flow: Flow, at: number, t: number) {
  const now = craftAt(flow, at, t), was = before(flow, at);
  return {
    thrust: now.mode.join() !== was.mode.join() && now.mode.length > 0,
    vertical: now.vertical !== was.vertical && now.vertical !== "",
    lateral: now.lateral !== was.lateral && now.lateral !== "",
  };
}

// From one step to another before it is over nothing jumps: what is shown
// starts from what was, and the difference dies away.
export const EASE_OFF_S = 0.7;
export function eased(now: Shown, off: Partial<Record<Num, number>>, sinceS: number): Shown {
  const k = 1 - ease(sinceS / EASE_OFF_S);
  if (k <= 0) return now;
  const out = { ...now };
  for (const [key, d] of Object.entries(off) as [Num, number][]) out[key] += d * k;
  return out;
}
export function difference(was: Shown, now: Shown): Partial<Record<Num, number>> {
  const off: Partial<Record<Num, number>> = {};
  for (const key of [...NUMBERS, "altFt", "along"] as const) if (was[key] !== now[key]) off[key] = was[key] - now[key];
  return off;
}
