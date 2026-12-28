// How the thumb moves the pedals in the engine failure exercise, and only
// there (28 Dec 2026, the user: "Don't break the controls for normal
// flight"). A reversible, continuous two-slope mapping: fine resolution
// around the one-engine hold, with the stops reachable under either thumb.
export function pedalPosition(x: number) {
  "worklet";
  const d = Math.min(1, Math.abs(x));
  return Math.sign(x) * (d < 0.3 ? d * 1.25 : d < 0.8 ? 0.375 + (d - 0.3) * 0.75 : 0.75 + (d - 0.8) * 1.25);
}

export function pedalTravel(v: number) {
  "worklet";
  const d = Math.abs(v);
  return Math.sign(v) * (d < 0.375 ? d / 1.25 : d < 0.75 ? 0.3 + (d - 0.375) / 0.75 : 0.8 + (d - 0.75) / 1.25);
}

// A released thumb unloads to trim in both phases. Never seek the rudder
// needed to cancel the asymmetry. This is input travel, not a yaw damper.
export function releasedPedal(v: number | null, trim: number, dt: number) {
  if (v === null || Math.abs(v - trim) <= 3 * dt) return null;
  return v + Math.sign(trim - v) * 3 * dt;
}
