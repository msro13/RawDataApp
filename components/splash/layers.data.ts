// Made by scripts/icon/splash.mjs from assets/icon/AppIconHorizon.icon:
// where each of the splash's layers sits, in the icon's 1024 units (left,
// top, right, bottom). Do not edit: run the script.

export const ICON_UNITS = 1024;
// The bird's ring's middle, which it banks about.
export const BIRD_PIVOT = { x: 512, y: 518 };

export const RECTS = {
  field: [0, 0, 1024, 1024],
  marksL: [176, 128, 423, 328],
  marksR: [601, 128, 848, 328],
  pointer: [457, 110, 567, 214],
  bird: [67, 240, 957, 733],
} as const;

export const GLOW_RECTS = {
  marksL: [148, 90, 454, 350],
  marksR: [570, 90, 876, 350],
  pointer: [428, 72, 596, 236],
  bird: [60, 218, 964, 718],
} as const;

export const HALO_RECT = [-666, -666, 1690, 1690] as const;
