// Which of the two displays shows, the PFD or the ND, as two page dots: a
// swipe across the display turns the page; a tap on a dot does too (for
// VoiceOver, which cannot swipe the display).
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { UI } from "@/components/flightgame/theme";

export type DisplayPage = "PFD" | "ND";
const PAGES: DisplayPage[] = ["PFD", "ND"];

export default function PageDots({ page, onPick, size = 7 }: { page: DisplayPage; onPick: (p: DisplayPage) => void; size?: number }) {
  return (
    <View style={[styles.row, { gap: size }]}>
      {PAGES.map((p) => (
        <Pressable
          key={p}
          onPress={() => onPick(p)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Show the ${p}`}
          accessibilityState={{ selected: p === page }}
          style={[styles.dot, { width: size, height: size, borderRadius: size / 2 }, p === page && styles.on]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    backgroundColor: UI.glassEdge,
  },
  on: {
    backgroundColor: UI.text,
  },
});
