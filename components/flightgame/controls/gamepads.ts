// The joysticks a browser sees (the Gamepad API): none on a phone's app. A
// browser shows a device only once something on it is pressed or moved
// while the page is in front.
import { Platform } from "react-native";

import type { Pad } from "./joystick";

export const gamepadsHere = Platform.OS === "web" && typeof navigator !== "undefined" && typeof navigator.getGamepads === "function";

const NONE: Pad[] = [];
export function readPads(): Pad[] {
  if (!gamepadsHere) return NONE;
  try {
    return Array.from(navigator.getGamepads()).flatMap((g) =>
      g?.connected ? [{ id: g.id, standard: g.mapping === "standard", axes: [...g.axes], buttons: g.buttons.map((b) => b.pressed || b.value > 0.5) }] : []
    );
  } catch {
    return NONE; // refused by the page's permissions policy
  }
}
