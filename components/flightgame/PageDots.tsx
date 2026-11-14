// Which of the two displays shows, the PFD or the ND, as two page dots: a
// swipe across the display turns the page; a tap on a dot does too (for
// VoiceOver, which cannot swipe the display). In the top bar (`hit`, its
// capsule's height) each dot is the middle of a box that tall, so a thumb
// finds it: the left half shows the PFD, the right half the ND, as on a
// page control.
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { UI } from "@/components/flightgame/theme";

export type DisplayPage = "PFD" | "ND";
const PAGES: DisplayPage[] = ["PFD", "ND"];
const BOX_W = 20; // a dot's box in the bar
const SLOP = 8;

export default function PageDots({
  page,
  onPick,
  size = 7,
  hit,
}: {
  page: DisplayPage;
  onPick: (p: DisplayPage) => void;
  size?: number;
  hit?: number;
}) {
  const dot = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.row, hit === undefined && { gap: size }]}>
      {PAGES.map((p, i) => {
        const on = p === page;
        const a11y = {
          accessibilityRole: "button" as const,
          accessibilityLabel: `Show the ${p}`,
          accessibilityState: { selected: on },
        };
        return hit === undefined ? (
          <Pressable key={p} onPress={() => onPick(p)} hitSlop={SLOP} {...a11y} style={[styles.dot, dot, on && styles.on]} />
        ) : (
          <Pressable
            key={p}
            onPress={() => onPick(p)}
            hitSlop={{ top: SLOP, bottom: SLOP, left: i === 0 ? SLOP : 0, right: i === PAGES.length - 1 ? SLOP : 0 }}
            {...a11y}
            style={[styles.box, { height: hit }]}
          >
            <View style={[styles.dotOff, dot, on && styles.on]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  box: {
    width: BOX_W,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    backgroundColor: UI.glassEdge,
  },
  dotOff: {
    backgroundColor: UI.dotOff,
  },
  on: {
    backgroundColor: UI.text,
  },
});
