// The flashcards' look, the app's black and white (INK, theme.ts; 11 Dec
// 2026, the user; the lagoon's colours in glass before): each procedure's
// icon, the cards' shapes and their shadow. Colour only for a verdict and a
// caution, and the app's blue on the procedure's icon and the deck's place
// (INK.sky). The cards are black and white by turns (face.ts; 23 Dec 2026,
// the user).
import type { MaterialIcons } from "@expo/vector-icons";

import type { CardActor, CardTone } from "@/data/memoryitems";
import { INK, VERDICT_TINT } from "@/components/flightgame/theme";
import type { Verdict } from "@/sim/game/score";

export type IconName = keyof typeof MaterialIcons.glyphMap;

export const TONE: Record<CardTone, { icon: IconName }> = {
  terrain: { icon: "terrain" },
  caution: { icon: "trending-down" },
  shear: { icon: "air" },
  traffic: { icon: "flight" },
  speed: { icon: "speed" },
  stall: { icon: "warning" },
  cabin: { icon: "masks" },
  brakes: { icon: "do-not-disturb-on" },
  crew: { icon: "person-off" },
};

export const VERDICT_ICON: Record<Verdict, IconName> = {
  good: "check-circle",
  fair: "schedule",
  poor: "cancel",
  info: "info",
};
export { VERDICT_TINT };

export const ACTOR_LABEL: Record<CardActor, string> = { PF: "PF", PM: "PM", CAPT: "CAPT", CABIN: "CABIN CREW" };

export const CARD = {
  radius: INK.cardRadius + 6,
  maxWidth: 440,
  maxHeight: 660,
  // How the cards behind the top one sit: lower and smaller, each one.
  stackDropY: 14,
  stackScale: 0.055,
} as const;

// Its shadow, soft and deep, over the card behind.
export const cardShadow = {
  dark: "0px 28px 56px rgba(0, 0, 0, 0.5), 0px 2px 8px rgba(0, 0, 0, 0.3)",
  light: "0px 24px 48px rgba(0, 0, 0, 0.16), 0px 2px 8px rgba(0, 0, 0, 0.1)",
};
