// The flashcards' look: each procedure's tint from the HOME palette (the
// Tropical lagoon's), its icon, and the glass of the cards. Values from
// components/flightgame/theme.ts; only the cards' own shapes are here.
import type { MaterialIcons } from "@expo/vector-icons";

import type { CardActor, CardTone } from "@/data/memoryitems";
import { alpha, HOME, VERDICT_TINT } from "@/components/flightgame/theme";
import type { Verdict } from "@/sim/game/score";

export type IconName = keyof typeof MaterialIcons.glyphMap;

export const TONE: Record<CardTone, { tint: string; icon: IconName }> = {
  terrain: { tint: HOME.red, icon: "terrain" },
  caution: { tint: HOME.orange, icon: "trending-down" },
  shear: { tint: HOME.accent, icon: "air" },
  traffic: { tint: HOME.indigo, icon: "flight" },
  speed: { tint: HOME.orange, icon: "speed" },
  stall: { tint: HOME.red, icon: "warning" },
  cabin: { tint: HOME.accent, icon: "masks" },
  brakes: { tint: HOME.green, icon: "do-not-disturb-on" },
  crew: { tint: HOME.indigo, icon: "person-off" },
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
  radius: 32,
  maxWidth: 440,
  maxHeight: 660,
  // How the cards behind the top one sit: lower and smaller, each one.
  stackDropY: 14,
  stackScale: 0.055,
} as const;

// The card's glass: the tint's light falling from the top left into the
// sheet's deep teal, over a blur of what is behind (the backdrop's light,
// the cards under it).
export const cardGlass = (tint: string) =>
  `linear-gradient(155deg, ${alpha(tint, 0.5)} 0%, ${alpha(tint, 0.16)} 40%, ${alpha(HOME.sheet, 0.9)} 100%)`;
// The sheen across its top edge.
export const cardSheen = "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0) 22%)";
// Its shadow, soft and deep.
export const cardShadow = "0px 28px 56px rgba(0, 0, 0, 0.5), 0px 2px 8px rgba(0, 0, 0, 0.3)";
// The icon's glow.
export const glow = (tint: string) => `0px 0px 36px ${alpha(tint, 0.65)}`;

// The page behind the deck: the lagoon's colours as soft light.
export const pageBackdrop = (tint: string) =>
  `radial-gradient(circle at 15% 8%, ${alpha(tint, 0.38)} 0%, ${alpha(tint, 0)} 52%), ` +
  `radial-gradient(circle at 92% 62%, ${alpha(HOME.indigo, 0.2)} 0%, ${alpha(HOME.indigo, 0)} 46%), ` +
  `radial-gradient(circle at 30% 100%, ${alpha(HOME.green, 0.16)} 0%, ${alpha(HOME.green, 0)} 50%), ` +
  `linear-gradient(180deg, #0E2A3B 0%, ${HOME.sheet} 55%, ${HOME.backdrop} 100%)`;
