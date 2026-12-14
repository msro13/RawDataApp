// Made by scripts/icon/splash.mjs from assets/icon/AppIconMinimal.icon:
// where each of the splash's layers sits, in the icon's 1024 units (left,
// top, right, bottom). Do not edit: run the script.

export const ICON_UNITS = 1024;
// The bird's ring's middle, which it banks about.
export const BIRD_PIVOT = { x: 694, y: 306 };

export const RECTS = {
  field: [0, 0, 1024, 1024],
  wingL: [29, 498, 430, 812],
  wingR: [591, 498, 992, 812],
  square: [429, 496, 591, 657],
  bird: [421, 109, 967, 433],
} as const;

export const GLOW_RECTS = {
  wingL: [16, 472, 444, 814],
  wingR: [576, 472, 1006, 814],
  square: [416, 470, 606, 660],
  bird: [408, 84, 982, 436],
} as const;

export const HALO_RECT = [-666, -666, 1690, 1690] as const;
