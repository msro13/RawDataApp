// What the PFD writes for the radio altimeter (no React here, so the tests
// load it in plain Node).

// The radio height as the PFD writes it, after the A32NX: below 2,500 ft
// only; to the foot under 5 ft, in 5 ft steps to 50 ft, in 10 ft steps
// above; green, amber at or below 400 ft (or DH + 100 with a DH), larger
// below 400 ft. "RA" in red with no reading.
export function raReadout(raFt: number | null, dhFt?: number): { text: string; color: "green" | "amber" | "red"; large: boolean } | null {
  if (raFt === null) return { text: "RA", color: "red", large: false };
  if (raFt >= 2500) return null;
  const text =
    raFt < 5 ? String(Math.round(raFt)) : raFt <= 50 ? String(Math.round(raFt / 5) * 5) : String(Math.round(raFt / 10) * 10);
  const green = raFt > 400 || (dhFt !== undefined && raFt > dhFt + 100);
  return { text, color: green ? "green" : "amber", large: raFt < 400 };
}

// The amber DH flag: at or below the DH, flashing (1 Hz) for its first 9 s,
// then steady. since: when the radio height went below the DH (s), or null.
export function dhFlag(
  raFt: number | null | undefined,
  dhFt: number | undefined,
  since: number | null,
  t: number
): { show: boolean; since: number | null } {
  if (raFt === null || raFt === undefined || dhFt === undefined || raFt > dhFt) return { show: false, since: null };
  const from = since ?? t;
  const flashing = t - from < 9;
  return { show: !flashing || (t - from) % 1 < 0.5, since: from };
}
