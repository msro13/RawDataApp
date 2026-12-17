export const TIMES = ["dawn", "morning", "day", "dusk", "night"] as const;
export const RAIN = ["off", "light", "steady", "heavy"] as const;
export type TimeOfDay = (typeof TIMES)[number];
export type Rain = (typeof RAIN)[number];
export type Conditions = { timeOfDay: TimeOfDay; rain: Rain };

export const DAYLIGHT: Conditions = { timeOfDay: "day", rain: "off" };
export const labelOf = (s: string) => s[0].toUpperCase() + s.slice(1);

export function conditionsOf(o: { timeOfDay?: unknown; rain?: unknown }): Conditions {
  return {
    timeOfDay: TIMES.find((t) => t === o.timeOfDay) ?? DAYLIGHT.timeOfDay,
    rain: RAIN.find((r) => r === o.rain) ?? DAYLIGHT.rain,
  };
}

// Keep older links and log entries in their original form.
export function customConditions(o: Partial<Conditions>): Partial<Conditions> {
  return {
    ...(o.timeOfDay && o.timeOfDay !== "day" ? { timeOfDay: o.timeOfDay } : {}),
    ...(o.rain && o.rain !== "off" ? { rain: o.rain } : {}),
  };
}

export function conditionsSuffix(o: Partial<Conditions>): string {
  const { timeOfDay, rain } = customConditions(o);
  return (timeOfDay ? " · " + labelOf(timeOfDay) : "") + (rain ? " · " + labelOf(rain) + " rain" : "");
}

// Visibility in showers is limited by both the precipitation and the ceiling.
// A shower alone doesn't set a hard cloud base or change the approach gate.
export const RAIN_VIS_M: Record<Rain, number> = { off: 10000, light: 8000, steady: 5000, heavy: 3000 };
