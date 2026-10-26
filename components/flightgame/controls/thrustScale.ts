// The thrust lever's travel and the model's lever value, shared by the
// drawn lever and the game controller. The lever's position runs 0..1
// forward (IDLE … TOGA, the model's value) and −1..0 through the reverse
// travel to MAX REV.
export const REV_IDLE = 0.3; // fraction of the reverse travel
// The model's lever value at REV IDLE: reverse selected, idle reverse thrust.
export const MODEL_REV_IDLE = 0.02;

// The lever's position: 0..1 forward (the model's value), −1..0 the reverse
// travel. Behind REV IDLE the model's reverse value rises linearly to MAX REV.
export function toModel(pos: number): number {
  "worklet";
  if (pos >= 0) return pos;
  const r = -pos;
  return r <= REV_IDLE
    ? -MODEL_REV_IDLE * (r / REV_IDLE)
    : -(MODEL_REV_IDLE + ((1 - MODEL_REV_IDLE) * (r - REV_IDLE)) / (1 - REV_IDLE));
}

export function fromModel(t: number): number {
  if (t >= 0) return Math.min(1, t);
  const m = Math.min(1, -t);
  return m <= MODEL_REV_IDLE
    ? -(m / MODEL_REV_IDLE) * REV_IDLE
    : -(REV_IDLE + ((m - MODEL_REV_IDLE) / (1 - MODEL_REV_IDLE)) * (1 - REV_IDLE));
}
