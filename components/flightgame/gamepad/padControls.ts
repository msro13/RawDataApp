// A game controller (PS4 DualShock 4, or any standard gamepad) flying the
// game. Pure: it maps one frame of the controller to the cockpit controls.
//
//   left stick        sidestick (pitch and roll)
//   R2 / L2           thrust levers forward / back, faster the harder the
//                     trigger is pressed; they stop at each detent (CL,
//                     FLX/MCT, TOGA, IDLE, REV IDLE): release the trigger
//                     and press again to go on. Reverse: at IDLE, L2 again.
//   triangle          thrust levers to TOGA (go-around)
//   R1 / L1           flaps lever one position down (extend) / up (retract)
//   D-pad up / down   landing gear lever up / down
//   D-pad right/left  speedbrake lever one step aft / forward:
//                     ARM ↔ RET ↔ 1/2 ↔ FULL
//   options           restart the approach
//   share             sound on / off
// The controller types only: the module itself needs the app.
import { BUTTON, wasPressed, type GamepadSnapshot } from "@/modules/gamepad/src/types";
import { REV_IDLE } from "@/components/flightgame/controls/thrustScale";

export type PadControls = {
  stickX: number;
  stickY: number;
  thrustPos: number; // the thrust lever's position (thrustScale): −1 MAX REV … 0 IDLE … 1 TOGA
  flaps: number; // 0, 1, 2, 3, 4 = FULL
  speedbrake: number; // SPEEDBRAKE_ARM, or 0 RET … 1 FULL
  gearDown: boolean;
};

// The thrust levers held at a detent until the trigger is let go.
export type PadMemory = { held: boolean; dir: number };
export const PAD_MEMORY: PadMemory = { held: false, dir: 0 };

export type PadResult = {
  controls: PadControls;
  memory: PadMemory;
  stick: boolean; // the stick is out of its dead zone: it flies, not the touch stick
  reset: boolean;
  toggleSound: boolean;
};

export const SPEEDBRAKE_ARM = -1;
const SPEEDBRAKE_STOPS = [SPEEDBRAKE_ARM, 0, 0.5, 1];
const LAST_FLAPS = 4;

// Sticks: a DualShock 4 rests a few per cent off centre.
const STICK_DEAD = 0.08;
// Triggers: a light touch does nothing; the rate grows with the square of
// the pressure, so a light press sets approach thrust finely.
const TRIGGER_DEAD = 0.05;
// Lever travel per second, trigger fully pressed: IDLE to TOGA in 2 s.
const THRUST_RATE = 0.5;

function dead(v: number, zone: number): number {
  const a = Math.abs(v);
  return a <= zone ? 0 : Math.sign(v) * Math.min(1, (a - zone) / (1 - zone));
}

const press = (v: number) => {
  const d = dead(v, TRIGGER_DEAD);
  return d * d;
};

// The thrust lever, moved by `drive` (−1…1) for dt; it stops at the first
// detent it reaches, until the trigger is let go (or pressed the other way).
function thrust(pos: number, drive: number, memory: PadMemory, stops: number[], dt: number) {
  const dir = Math.sign(drive);
  if (dir === 0 || dir !== memory.dir) memory = { held: false, dir };
  if (dir === 0 || memory.held) return { pos, memory };
  let next = Math.max(-1, Math.min(1, pos + drive * THRUST_RATE * dt));
  for (const s of dir > 0 ? stops : [...stops].reverse()) {
    if (dir > 0 ? s > pos && s <= next : s < pos && s >= next) {
      next = s;
      memory = { held: true, dir };
      break;
    }
  }
  return { pos: next, memory };
}

export function padStep(
  pad: GamepadSnapshot,
  prev: PadControls,
  memory: PadMemory,
  dt: number,
  leverCl: number,
  leverMct: number
): PadResult {
  const stickX = dead(pad.lx, STICK_DEAD);
  const stickY = dead(pad.ly, STICK_DEAD);
  const stick = stickX !== 0 || stickY !== 0;

  let { pos: thrustPos, memory: m } = thrust(
    prev.thrustPos,
    press(pad.r2) - press(pad.l2),
    memory,
    [-1, -REV_IDLE, 0, leverCl, leverMct, 1],
    dt
  );
  if (wasPressed(pad, BUTTON.TRIANGLE)) {
    thrustPos = 1;
    m = { held: true, dir: m.dir };
  }

  let flaps = prev.flaps;
  if (wasPressed(pad, BUTTON.R1)) flaps = Math.min(LAST_FLAPS, flaps + 1);
  if (wasPressed(pad, BUTTON.L1)) flaps = Math.max(0, flaps - 1);

  let gearDown = prev.gearDown;
  if (wasPressed(pad, BUTTON.UP)) gearDown = false;
  if (wasPressed(pad, BUTTON.DOWN)) gearDown = true;

  let speedbrake = prev.speedbrake;
  if (wasPressed(pad, BUTTON.RIGHT)) speedbrake = SPEEDBRAKE_STOPS.find((s) => s > speedbrake) ?? speedbrake;
  if (wasPressed(pad, BUTTON.LEFT)) speedbrake = [...SPEEDBRAKE_STOPS].reverse().find((s) => s < speedbrake) ?? speedbrake;

  return {
    controls: { stickX, stickY, thrustPos, flaps, speedbrake, gearDown },
    memory: m,
    stick,
    reset: wasPressed(pad, BUTTON.OPTIONS),
    toggleSound: wasPressed(pad, BUTTON.SHARE),
  };
}
