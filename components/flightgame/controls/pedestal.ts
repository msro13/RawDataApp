// The A320 pedestal look: blue-grey panels, brushed-metal plates, chrome
// lever handles, black knobs on ribbed slots, white markings. Shading uses
// CSS gradients (React Native draws them with experimental_backgroundImage,
// the web with background-image); each has a solid colour underneath for
// anything that cannot draw it.
import { Platform, type TextStyle, type ViewStyle } from "react-native";

export const PEDESTAL = {
  panel: "#7f8ea3",
  plate: "#aab5c3",
  plateEdge: "#5d6a7b",
  slot: "#1b1e23",
  lever: "#33373d",
  red: "#e53935",
  label: "#f6f8fa",
  knob: "#141518",
  display: "#12161b",
  placard: "#a9b7c9",
} as const;

export function gradient(css: string, fallback: string): ViewStyle {
  const key = Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage";
  return { backgroundColor: fallback, [key]: css } as ViewStyle;
}

// Blue-grey cockpit panel, lit from above.
export const PANEL = gradient(
  "linear-gradient(180deg, #92a1b5 0%, #8091a6 40%, #6c7b90 100%)",
  PEDESTAL.panel
);
// Brushed metal of the lever plates.
export const METAL = gradient(
  "linear-gradient(180deg, #d3dae3 0%, #bcc6d2 22%, #a7b2c0 60%, #919daf 100%)",
  PEDESTAL.plate
);
// A horizontal chrome cylinder: dark rim, bright highlight, darker belly.
export const CHROME = gradient(
  "linear-gradient(180deg, #474c53 0%, #c9ced4 14%, #ffffff 24%, #dfe3e7 34%, #8c939b 62%, #5d636a 82%, #a8aeb5 92%, #3a3e43 100%)",
  "#b7bec6"
);
// The darker chrome of the end caps.
export const CHROME_DARK = gradient(
  "linear-gradient(180deg, #2c3035 0%, #8d949c 22%, #c7ccd2 34%, #5a6067 70%, #26292d 100%)",
  "#6d737a"
);
// Darker strips down the sides of the thrust quadrant, which carry the
// detent markings.
export const STRIP = gradient(
  "linear-gradient(180deg, #b9c3cf 0%, #a3aebd 30%, #8e9aab 100%)",
  "#a0abba"
);
// Lever arm: dark grey, rounded across its width.
export const ARM = gradient(
  "linear-gradient(90deg, #1d2024 0%, #42474e 30%, #50565d 48%, #363a40 72%, #191b1e 100%)",
  PEDESTAL.lever
);
// The wider, darker lower part of a thrust lever arm.
export const ARM_LOWER = gradient(
  "linear-gradient(90deg, #0e0f11 0%, #272a2f 25%, #363a40 50%, #24272b 75%, #0c0d0f 100%)",
  "#24272b"
);
// A vertical chrome rod (gear lever shaft, knob stems).
export const ROD = gradient(
  "linear-gradient(90deg, #3d4248 0%, #9aa1a9 30%, #eef1f4 48%, #a9b0b8 66%, #4a4f55 100%)",
  "#9aa1a9"
);
// Black knob, lit from the top.
export const KNOB = gradient(
  "radial-gradient(ellipse at 50% 22%, #6a6e74 0%, #2b2d31 38%, #101113 72%, #050506 100%)",
  PEDESTAL.knob
);
// The A/THR disconnect pushbutton, seen edge-on at the end of a thrust lever
// grip.
export const RED_RIM = gradient(
  "linear-gradient(180deg, #5e0906 0%, #d42a21 22%, #ff8a80 38%, #e5372e 55%, #8f110c 85%, #4a0604 100%)",
  PEDESTAL.red
);
// Light blue-grey placard (landing gear lever).
export const PLACARD = gradient(
  "linear-gradient(180deg, #c3cfde 0%, #aebcce 45%, #97a7bc 100%)",
  PEDESTAL.placard
);
// Dark display glass (ECAM strip).
export const DISPLAY = gradient(
  "linear-gradient(180deg, #1b2027 0%, #12161b 55%, #0d1014 100%)",
  PEDESTAL.display
);

export const SHADOW: ViewStyle = { boxShadow: "0px 3px 5px rgba(0, 0, 0, 0.45)" } as ViewStyle;
export const SHADOW_SOFT: ViewStyle = { boxShadow: "0px 1px 3px rgba(0, 0, 0, 0.35)" } as ViewStyle;
export const INSET: ViewStyle = { boxShadow: "inset 0px 2px 3px rgba(0, 0, 0, 0.7)" } as ViewStyle;

// Engraved white markings on the plates.
export const MARKING: TextStyle = {
  color: PEDESTAL.label,
  fontWeight: "800",
  includeFontPadding: false,
  textShadowColor: "rgba(0, 0, 0, 0.45)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 1,
};
