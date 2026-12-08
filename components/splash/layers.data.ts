// Made by scripts/icon/splash.py: where each of the splash's layers
// sits, in the icon's 1024 units (left, top, right, bottom). Do not
// edit: run the script.

export const ICON_UNITS = 1024;
export const PIVOT = { x: 512, y: 396 };
export const MAX_BANK_DEG = 18;
export const MAX_PITCH = 0.08;
export const WORLD = [-203, -225, 1227, 1238] as const;

export const RECTS = {
  sphere: [-203, -225, 1227, 1238],
  bar: [-203, 474, 1227, 558],
  glass: [0, 0, 1024, 1024],
  wingL: [-48, 352, 150, 624],
  wingR: [885, 352, 1072, 624],
  square: [436, 318, 608, 476],
  track: [656, 222, 766, 476],
  bird: [516, 558, 910, 812],
} as const;

export const GLOW_RECTS = {
  bar: [-48, 426, 1072, 606],
  wingL: [-96, 304, 198, 672],
  wingR: [837, 304, 1119, 672],
  square: [388, 270, 656, 524],
  track: [608, 174, 814, 524],
  bird: [468, 510, 958, 860],
} as const;

export const HALO_RECT = [-666, -666, 1690, 1690] as const;
