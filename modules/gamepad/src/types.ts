// A controller's state at one frame. Sticks −1…1 with y positive down (the
// stick pulled back), triggers 0…1, buttons as bit masks numbered as in the
// W3C standard gamepad.
export type GamepadSnapshot = {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  l2: number;
  r2: number;
  held: number; // buttons down now
  pressed: number; // buttons pressed since the last read
};

// The DualShock 4's names for the standard buttons.
export const BUTTON = {
  CROSS: 0,
  CIRCLE: 1,
  SQUARE: 2,
  TRIANGLE: 3,
  L1: 4,
  R1: 5,
  L2: 6,
  R2: 7,
  SHARE: 8,
  OPTIONS: 9,
  L3: 10,
  R3: 11,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
  PS: 16,
} as const;

export const isDown = (p: GamepadSnapshot, button: number) => (p.held & (1 << button)) !== 0;
export const wasPressed = (p: GamepadSnapshot, button: number) => (p.pressed & (1 << button)) !== 0;
