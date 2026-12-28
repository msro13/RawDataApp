// Sidestick sensitivity, chosen on the setup screen: how much thumb the
// stick takes to reach its stop. Normal is the default since 28 Dec 2026 (the
// user: "at the moment it defaults to Low, make it default to Normal or as
// realistic as possible"; a tester had found the roll "way too sluggish").
// It scales the travel only: full stick is the aircraft's 15°/s of roll at
// every setting (FCTM OP-020 p.34), and the flight law does the shaping.
export type StickSensitivity = "low" | "normal" | "high";

export const STICK_SENSITIVITIES: { value: StickSensitivity; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
];

export const DEFAULT_SENSITIVITY: StickSensitivity = "normal";

// Thumb travel to the stop, as a multiple of the normal travel (64 dp).
export const TRAVEL_SCALE: Record<StickSensitivity, number> = {
  low: 1.5,
  normal: 1,
  high: 0.75,
};

export const parseSensitivity = (v: string | undefined): StickSensitivity =>
  STICK_SENSITIVITIES.find((s) => s.value === v)?.value ?? DEFAULT_SENSITIVITY;

// Kept beside the setting since Normal became the default. Until then every
// save wrote the default "low", chosen or not, so a Low without this mark is the old
// default and becomes the new one; a Low chosen since is kept.
export const SENSITIVITY_MARK = 2;
export const savedSensitivity = (v: unknown, mark: unknown): StickSensitivity =>
  v === "low" && mark !== SENSITIVITY_MARK ? DEFAULT_SENSITIVITY : parseSensitivity(typeof v === "string" ? v : undefined);
