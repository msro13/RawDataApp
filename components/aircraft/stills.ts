// Each livery's picture, as Home's 3D view first shows it
// (scripts/aircraft/stills.mjs): while that loads, with Reduce Motion, and
// on the cockpit's loading screen.
import type { ImageSourcePropType } from "react-native";

import type { GameLivery } from "./choice";

export const LIVERY_STILLS: Record<GameLivery, ImageSourcePropType> = {
  lufthansa: require("@/assets/images/home-a320.webp"),
  vueling: require("@/assets/images/home-vueling.webp"),
  delta: require("@/assets/images/home-a350.webp"),
  iberia: require("@/assets/images/home-iberia.webp"),
};
