import { requireOptionalNativeModule } from "expo";

import type { GamepadSnapshot } from "./types";

type Native = {
  setActive(on: boolean): void;
  read(): number[];
  name(): string | null;
};

// Missing on iOS and in a build made before the module was added.
const native = requireOptionalNativeModule<Native>("Gamepad");

export function setGamepadActive(on: boolean): void {
  native?.setActive(on);
}

// The controller's state, or null when none is connected.
export function readGamepad(): GamepadSnapshot | null {
  if (!native) return null;
  const [connected, lx, ly, rx, ry, l2, r2, held, pressed] = native.read();
  if (!connected) return null;
  return { lx, ly, rx, ry, l2, r2, held, pressed };
}

export function gamepadName(): string | null {
  return native?.name() ?? null;
}
