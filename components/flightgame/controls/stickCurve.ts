// Touch-to-sidestick mapping of the flight game, kept free of React so the
// headless tools can use it. The knob's travel to its stop is about 67 dp on
// a phone, so a linear pitch axis gave about four times the nz per dp of the
// old 170 dp travel. Near neutral the curve's slope (PITCH_LINEAR) brings
// back the old feel; full deflection is still at the stop. Roll stays linear
// for its rate.
export const PITCH_LINEAR = 0.35;

export const pitchCurve = (y: number) =>
  PITCH_LINEAR * y + (1 - PITCH_LINEAR) * y * y * y;
