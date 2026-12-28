// What the pilot chose on the practice's page (app/efato.tsx), kept on the
// device and handed to the flight through its address. Pure, tested in
// components/__tests__/efato.test.ts.
import { DAYLIGHT, type Conditions } from "@/components/flightgame/setup/conditions";
import { approachWeather } from "@/components/flightgame/setup/weather";
import { CHOICES_DEFAULT, WHEN, type EfatoChoices, type What, type When } from "@/sim/efato/plan";
import { EFATO_KINDS, KIND_LABEL } from "@/sim/efato/technique";

export const SKIES = ["DAY", "CLOUD", "NIGHT"] as const;
export type Sky = (typeof SKIES)[number];
export type EfatoSetup = EfatoChoices & { sky: Sky };
export const SETUP_DEFAULT: EfatoSetup = { ...CHOICES_DEFAULT, sky: "DAY" };

export const WHATS: readonly What[] = [...EFATO_KINDS, "SURPRISE"];
export const WHEN_LABEL: Record<When, string> = { V1: "At V1", AIR: "Airborne", SURPRISE: "Surprise" };
export const WHAT_LABEL: Record<What, string> = { ...KIND_LABEL, DAMAGE: "Damage", FIRE: "Fire", SURPRISE: "Surprise" };
// What each choice brings, under it.
export const WHEN_NOTE: Record<When, string> = {
  V1: "At V1 on the runway. Hold the centreline through rotation.",
  AIR: "Somewhere in the first 800 ft of the climb, with both engines pulling until then.",
  SURPRISE: "On the runway or in the climb-out. You find out when it goes.",
};
export const WHAT_NOTE: Record<What, string> = {
  FLAMEOUT: "It runs down and stops. No damage, so 30 seconds are given to a relight.",
  DAMAGE: "It seizes, shakes and overheats. Read the engine display before you call it.",
  FIRE: "The fire warning, with the engine still pulling at first. One agent or two.",
  SURPRISE: "Any of the three.",
};
export const SKY_LABEL: Record<Sky, string> = { DAY: "Day", CLOUD: "Into cloud", NIGHT: "Night" };

// Into cloud at 300 ft: the windshield is gone before the ECAM starts.
const CLOUD_FT = 300;
export function weatherOf(sky: Sky) {
  const conditions: Conditions = sky === "NIGHT" ? { ...DAYLIGHT, timeOfDay: "night" } : DAYLIGHT;
  return approachWeather(sky === "CLOUD" ? CLOUD_FT : null, conditions);
}

type Loose = Record<string, unknown>;
const pick = <T extends string>(v: unknown, of: readonly T[], or: T): T => of.find((x) => x === v) ?? or;

export function setupOf(o: Loose): EfatoSetup {
  const d = SETUP_DEFAULT;
  return {
    when: pick(o.when, WHEN, d.when),
    what: pick(o.what, WHATS, d.what),
    sky: pick(o.sky, SKIES, d.sky),
    coached: o.coached === undefined ? d.coached : o.coached === true || o.coached === "1",
  };
}
export const paramsOf = (s: EfatoSetup) => ({ when: s.when, what: s.what, sky: s.sky, coached: s.coached ? "1" : "0" });

export function parseSetup(text: string | null): EfatoSetup | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as Loose | null;
    return o && typeof o === "object" ? setupOf(o) : null;
  } catch {
    return null;
  }
}
