// Port the offline A320 prototype's tactile landmarks without using its flight model.
export const DETENT_NOTICE_MS = 2000;
export const REV_IDLE_TRAVEL = 0.3;

export function thrustDetent(pos: number, cl: number, mct: number) {
  "worklet";
  if (pos === 0) return "IDLE";
  if (pos === cl) return "CLB";
  if (pos === mct) return "MCT";
  if (pos === 1) return "TOGA";
  if (pos === -REV_IDLE_TRAVEL) return "REV IDLE";
  if (pos === -1) return "MAX REV";
  return null;
}

export function stickLandmark(previous: number, next: number) {
  "worklet";
  return (Math.abs(next) === 1 && Math.abs(previous) !== 1)
    || (Math.abs(previous) > 0.06 && (Math.abs(next) <= 0.06 || previous * next < 0));
}

export function a320PedestalLayout(width: number, height: number, stickWidth: number) {
  const gap = 6;
  const rudderWidth = Math.floor(width / 2);
  const rudderHeight = 38;
  const thrust = Math.min(96, Math.floor(width * 0.27));
  const stick = Math.min(stickWidth, Math.floor(width * 0.43));
  const lever = Math.max(0, Math.min(64, Math.floor((width - thrust - stick - 3 * gap) / 2)));
  return { gap, rudderWidth, rudderHeight, thrust, stick, lever, controlHeight: height - rudderHeight };
}
