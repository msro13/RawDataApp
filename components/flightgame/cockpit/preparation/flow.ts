// The normal POWERUP_CONFIG_ON path with external power available. Source:
// https://github.com/flybywiresim/aircraft/blob/02965600e2cffa71dbed3aa9b166b5077a3881b7/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/config/a32nx/a320-251n/aircraft_preset_procedures.xml
// A local example, never an override of the FlyByWire config. The preset's
// conditions skip the early battery-only APU sequence on a powered AC bus.
// One action here includes its automatic release, or both strobe commands.

type Step = {
  id: string;
  section: string;
  title: string;
  setting: string;
  hint: string;
  delay: number; // ms after selection (after release for a momentary test)
  hold?: number;
  wait?: boolean;
};

const electric = "Electrical power", left = "Oxygen & recorder", ir = "ADIRS";
const lights = "Exterior lights", signs = "Cabin signs", fire = "Fire protection", apu = "APU";

const STEPS = [
  { id: "bat1", section: electric, title: "BAT 1", setting: "AUTO", delay: 1000,
    hint: "Select the left battery. The white OFF light goes out." },
  { id: "bat2", section: electric, title: "BAT 2", setting: "AUTO", delay: 3000,
    hint: "Select the second battery beside BAT 1." },
  { id: "ext", section: electric, title: "EXT PWR", setting: "ON", delay: 3000,
    hint: "Ground power is available. Select it and look for the blue ON light." },
  { id: "ac", section: electric, title: "AC bus", setting: "Powered", delay: 2000, wait: true,
    hint: "External power supplies the AC bus. The battery-only APU start is skipped." },
  { id: "oxygen", section: left, title: "CREW SUPPLY", setting: "ON", delay: 1000,
    hint: "Find the oxygen panel. Select the crew supply to clear its OFF light." },
  { id: "ground", section: left, title: "GND CTL", setting: "ON", delay: 1000,
    hint: "On the recorder panel, enable recording on the ground." },
  { id: "cvr", section: left, title: "CVR", setting: "Test", hold: 5000, delay: 2000,
    hint: "Use TEST on the right. The preset holds it for five seconds and releases it." },
  { id: "ir1", section: ir, title: "IR 1", setting: "NAV", delay: 500,
    hint: "Turn the left mode selector from OFF to NAV." },
  { id: "ir2", section: ir, title: "IR 2", setting: "NAV", delay: 500,
    hint: "IR 2 is on the right. The centre selector belongs to IR 3." },
  { id: "ir3", section: ir, title: "IR 3", setting: "NAV", delay: 1500,
    hint: "Set the centre selector. All three should now point to NAV." },
  { id: "strobe", section: lights, title: "STROBE", setting: "AUTO", delay: 1050,
    hint: "Move the strobe switch to the centre position." },
  { id: "nav", section: lights, title: "NAV & LOGO", setting: "1", delay: 1000,
    hint: "Select system 1 for the navigation and logo lights." },
  { id: "belts", section: signs, title: "SEAT BELTS", setting: "ON", delay: 1000,
    hint: "Move to the signs panel and switch on the seat belt signs." },
  { id: "smoking", section: signs, title: "NO SMOKING", setting: "AUTO", delay: 1000,
    hint: "Select the middle position next to SEAT BELTS." },
  { id: "exit", section: signs, title: "EMER EXIT LT", setting: "ARM", delay: 1000,
    hint: "Arm the emergency exit lights. The adjacent OFF light goes out." },
  { id: "fwc", section: fire, title: "Flight warning computers", setting: "Ready", wait: true, delay: 6000,
    hint: "The preset waits for initialisation and a further six seconds before testing." },
  { id: "apuTest", section: fire, title: "APU fire", setting: "Test", hold: 2000, delay: 2000,
    hint: "Use the small TEST button below the APU guard. The preset releases it automatically." },
  { id: "master", section: apu, title: "APU MASTER SW", setting: "ON", delay: 3000,
    hint: "Select the upper pushbutton on the APU panel." },
  { id: "start", section: apu, title: "APU START", setting: "ON", delay: 1000,
    hint: "Start the APU. The engine fire tests run while it spools up." },
  { id: "eng1", section: fire, title: "Engine 1 fire", setting: "Test", hold: 2000, delay: 2000,
    hint: "Use TEST at the far left. Watch the engine 1 fire indications." },
  { id: "eng2", section: fire, title: "Engine 2 fire", setting: "Test", hold: 2000, delay: 2000,
    hint: "Use TEST at the far right. Watch the engine 2 fire indications." },
  { id: "avail", section: apu, title: "APU availability", setting: "AVAIL", wait: true, delay: 2000,
    hint: "Wait for green AVAIL on START before selecting bleed air." },
  { id: "bleed", section: apu, title: "APU BLEED", setting: "ON", delay: 1000,
    hint: "On the air conditioning panel, select bleed air from the APU." },
] as const satisfies readonly Step[];

export type StepId = (typeof STEPS)[number]["id"];
export type Action = Exclude<StepId, "ac" | "fwc" | "avail">;
export const steps: readonly (Step & { id: StepId })[] = STEPS;
const order = new Map(steps.map((s, i) => [s.id, i]));
export const selected = (d: Indications, id: StepId) => d.count > order.get(id)!;
export type Mode = "watch" | "practice";
export type Flow = {
  mode: Mode;
  index: number;
  age: number;
  applied: number | null; // elapsed ms since the selection, or waiting for it
  powered: number; // ms on external power, -1 before selection
  starting: number; // ms since APU start, -1 before selection
};

export function begin(mode: Mode): Flow {
  return { mode, index: 0, age: 0, applied: null, powered: -1, starting: -1 };
}

// These are illustrative, compressed readiness times. The XML checks
// simulator variables here. Its own delays and test durations stay in ms.
const FWC_MS = 30000, APU_MS = 16000;
const LOOK_MS = 1800; // let the viewer find the switch before it moves
export const available = (f: Flow) => f.starting >= APU_MS;
export const current = (f: Flow): (typeof steps)[number] | undefined => steps[f.index];
export const holding = (f: Flow) => f.applied !== null && f.applied < (current(f)?.hold ?? 0);

function waitRemaining(f: Flow) {
  switch (current(f)?.id) {
    case "ac": return f.powered < 0 ? Infinity : 0;
    case "fwc": return Math.max(0, FWC_MS - f.powered);
    case "avail": return Math.max(0, APU_MS - f.starting);
    default: return 0;
  }
}

export function statusLine(f: Flow) {
  const step = current(f);
  if (!step) return "Complete";
  if (f.applied === null) {
    if (!step.wait) return f.mode === "watch" ? "Watch" : "Tap the ring";
    const remaining = waitRemaining(f);
    return remaining ? `Waiting · ${Math.ceil(remaining / 1000)} s` : "Checking";
  }
  if (holding(f)) return `Testing · ${Math.ceil((step.hold! - f.applied) / 1000)} s`;
  if (step.wait) return `${step.setting} · ${Math.ceil((step.delay - f.applied) / 1000)} s`;
  return step.hold ? "Released" : step.setting;
}

export function select(f: Flow, id: StepId): Flow {
  const step = current(f);
  if (!step || step.wait || step.id !== id || f.applied !== null) return f;
  return { ...f, applied: 0, powered: id === "ext" ? 0 : f.powered, starting: id === "start" ? 0 : f.starting };
}

export function tick(f: Flow, ms: number): Flow {
  const step = current(f);
  if (!step || ms <= 0) return f;
  const next = {
    ...f, age: f.age + ms,
    powered: f.powered < 0 ? -1 : f.powered + ms,
    starting: f.starting < 0 ? -1 : f.starting + ms,
  };
  if (f.applied === null) {
    if (!step.wait) return f.mode === "watch" && next.age >= LOOK_MS ? select(next, step.id) : next;
    return waitRemaining(next) === 0 ? { ...next, applied: 0 } : next;
  }
  const applied = f.applied + ms;
  return applied < (step.hold ?? 0) + step.delay
    ? { ...next, applied }
    : { ...next, index: f.index + 1, applied: null, age: 0 };
}

// Only send changes that the deck can show across the web view bridge.
export function indications(f: Flow) {
  const step = current(f);
  const count = f.index + Number(f.applied !== null);
  return {
    count, test: step && holding(f) ? step.id : null, available: available(f),
    // The strobe preset first resets the switch for 50 ms.
    strobe: count > order.get("strobe")! && !(step?.id === "strobe" && (f.applied ?? 0) < 50),
  };
}
export type Indications = ReturnType<typeof indications>;
