// The rudder knob's travel (RudderKnob.tsx): the thumb's slide from where it
// landed, KNOB_TRAVEL pt to full pedal either way, right +. Past full the
// neutral point follows the thumb, so moving back comes off the stop at
// once, as the sidestick's does. Tested in cockpitFoot.test.ts.
export const KNOB_TRAVEL = 56;
export const KNOB_TURN_DEG = 60; // the grip's turn at full pedal

export function rudderOrigin(origin: number, at: number) {
  "worklet";
  return Math.max(at - KNOB_TRAVEL, Math.min(at + KNOB_TRAVEL, origin));
}

export function rudderAt(origin: number, at: number) {
  "worklet";
  return Math.max(-1, Math.min(1, (at - origin) / KNOB_TRAVEL));
}
