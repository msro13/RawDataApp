// Sidestick sensitivity, chosen on the setup screen: how much thumb the
// stick takes to reach its stop. Low is the default, as a phone gives the
// thumb about a centimetre of travel and no force cue. It scales the
// travel only; the stick stays linear and the flight law does the shaping.
export type StickSensitivity = "low" | "normal" | "high";

export const STICK_SENSITIVITIES: { value: StickSensitivity; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
];

export const DEFAULT_SENSITIVITY: StickSensitivity = "low";

// Thumb travel to the stop, as a multiple of the normal travel (64 dp).
export const TRAVEL_SCALE: Record<StickSensitivity, number> = {
  low: 1.5,
  normal: 1,
  high: 0.75,
};

export const parseSensitivity = (v: string | undefined): StickSensitivity =>
  STICK_SENSITIVITIES.find((s) => s.value === v)?.value ?? DEFAULT_SENSITIVITY;
