// The devices connected now: on a computer what the browser sees (the
// Gamepad API), on an iPhone or iPad the controllers paired by Bluetooth or
// plugged in (25 Dec 2026, the user: a PS4 controller; modules/gamepads,
// absent from a build made before it). Both show a device only once
// something on it is pressed or moved while the app is in front: the browser
// by itself, the app through awakePads, so a controller lying paired in a
// drawer does not take the tilt control away.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { awakePads, numberPads, type Pad, surePads } from "./joystick";

type Paired = { name: string; category: string; axes: number[]; buttons: boolean[] };
const paired = Platform.OS === "ios"
  ? requireOptionalNativeModule<{ start(): Promise<void>; stop(): Promise<void>; read(): Paired[] }>("Gamepads")
  : null;

export const pairedHere = paired !== null;
export const gamepadsHere = pairedHere || (Platform.OS === "web" && typeof navigator !== "undefined" && typeof navigator.getGamepads === "function");

const NONE: Pad[] = [];
let awake: readonly string[] = [];

// Call while readPads is read, and what it returns when done.
export function startPads(): () => void {
  if (!paired) return () => {};
  paired.start().catch(() => {});
  return () => {
    paired.stop().catch(() => {});
  };
}

const listed = (from: NonNullable<typeof paired>): Pad[] => numberPads(from.read().map(padOf));

// Every controller iOS has paired and connected now, also one on which
// nothing has been pressed yet; in a browser, which does not tell, those it
// shows (27 Dec 2026, the user: "indicate when a controller is actually
// paired").
export function pairedPads(): Pad[] {
  if (!paired) return readPads();
  try {
    return surePads(awake, listed(paired));
  } catch {
    return NONE;
  }
}

export function readPads(): Pad[] {
  if (!gamepadsHere) return NONE;
  try {
    if (paired) {
      const connected = listed(paired);
      if (!connected.length) {
        if (awake.length) awake = [];
        return NONE;
      }
      const pads = awakePads(awake, connected);
      awake = pads.map((p) => p.id);
      return pads;
    }
    const devices = navigator.getGamepads();
    if (!devices.some(g => g?.connected)) return NONE;
    return devices.flatMap((g) =>
      g?.connected ? [{ id: g.id, standard: g.mapping === "standard", axes: [...g.axes], buttons: g.buttons.map((b) => b.pressed || b.value > 0.5) }] : []
    );
  } catch {
    return NONE; // refused by the page's permissions policy
  }
}

// iOS's kind of controller ("DualShock 4") names it best; its general kinds
// do not, so there the maker's name does.
const padOf = ({ name, category, axes, buttons }: Paired): Pad => ({
  id: /^(mfi|hid)$/i.test(category) && name ? name : category || name || "Controller", standard: true, axes, buttons,
});
