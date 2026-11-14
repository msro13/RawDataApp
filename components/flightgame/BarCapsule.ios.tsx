// A capsule in the game's top bar on iOS: dark Liquid Glass, as the game's
// buttons beside it, tinted darker so the text on it reads over a bright
// sky. Same layout as BarCapsule.tsx.
import React from "react";

import { UI } from "@/components/flightgame/theme";
import { Glass } from "@/components/ios/Glass";

import type { BarCapsuleProps } from "./BarCapsule.types";

export default function BarCapsule({ height, style, children }: BarCapsuleProps) {
  return (
    <Glass scheme="dark" tint={UI.barGlass} radius={height / 2} style={[{ height, flexDirection: "row", alignItems: "center" }, style]}>
      {children}
    </Glass>
  );
}
