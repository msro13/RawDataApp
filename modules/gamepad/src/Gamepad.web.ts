import type { GamepadSnapshot } from "./types";

// The browser's Gamepad API, in the standard mapping (a DualShock 4 in
// Chrome or Firefox). A browser shows a controller only after one of its
// buttons is pressed on the page.
let last = 0;

function pad(): Gamepad | null {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
  for (const p of navigator.getGamepads()) if (p?.connected) return p;
  return null;
}

export function setGamepadActive(_on: boolean): void {
  last = 0;
}

export function readGamepad(): GamepadSnapshot | null {
  const p = pad();
  if (!p) return null;
  const axis = (i: number) => p.axes[i] ?? 0;
  const value = (i: number) => p.buttons[i]?.value ?? 0;
  let held = 0;
  p.buttons.forEach((b, i) => {
    if (b.pressed) held |= 1 << i;
  });
  const pressed = held & ~last;
  last = held;
  return { lx: axis(0), ly: axis(1), rx: axis(2), ry: axis(3), l2: value(6), r2: value(7), held, pressed };
}

export function gamepadName(): string | null {
  // "Wireless Controller (STANDARD GAMEPAD Vendor: 054c …)": the name only.
  return pad()?.id.replace(/\s*\(.*$/, "") ?? null;
}
