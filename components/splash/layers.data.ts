// Made by scripts/icon/splash.py: where each of the splash's layers
// sits, in the icon's 1024 units (left, top, right, bottom). Do not
// edit: run the script.

export const ICON_UNITS = 1024;
export const PIVOT = { x: 512, y: 514 };
export const MAX_BANK_DEG = 18;
export const MAX_PITCH = 0.08;
export const WORLD = [-168, -219, 1192, 1244] as const;

export const RECTS = {
  sphere: [-168, -219, 1192, 1244],
  bar: [-168, 486, 1192, 590],
  glass: [0, 0, 1024, 1024],
  wingL: [24, 472, 350, 700],
  wingR: [730, 472, 1010, 700],
  square: [452, 454, 612, 632],
  track: [676, 234, 800, 488],
  bird: [528, 546, 930, 830],
} as const;

export const GLOW_RECTS = {
  bar: [-48, 438, 1072, 638],
  wingL: [-24, 424, 398, 748],
  wingR: [682, 424, 1058, 748],
  square: [404, 406, 660, 680],
  track: [628, 186, 848, 536],
  bird: [480, 498, 978, 878],
} as const;

export const HALO_RECT = [-666, -666, 1690, 1690] as const;
