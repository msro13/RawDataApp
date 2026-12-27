// The flare cue (13 Dec 2026, the plan's "Fun and progression" row): the
// Career's Base training only, the one help the game gives a beginner, a
// word over the windshield and never on the PFD. FLARE from 30 ft RA (the
// FCTM's flare, NO-170; from 45 ft in the A350, the profile's beginFt) down to the wheels, RETARD in its place from 20 ft
// while the levers are above idle (as the aural RETARD); nothing once on
// the wheels. Pure: tested in
// components/__tests__/progress.test.ts.
export type FlareCue = "FLARE" | "RETARD" | null;

export const CUE_FLARE_FT = 30;
export const CUE_RETARD_FT = 20;

export function flareCue(raFt: number | null | undefined, onGround: boolean, leversIdle: boolean, flareFt = CUE_FLARE_FT): FlareCue {
  if (onGround || raFt === undefined || raFt === null || raFt > flareFt) return null;
  return raFt <= CUE_RETARD_FT && !leversIdle ? "RETARD" : "FLARE";
}
