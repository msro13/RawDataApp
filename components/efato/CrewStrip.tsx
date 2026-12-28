// The crew's strip of the engine failure practice: what was last said in
// the cockpit, and, coached, the one thing to do now and why. When the
// pilot monitoring asks to confirm a guarded control, the picture of which
// one their hand is on: that is what is being confirmed.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";

import { STRIP } from "@/components/efato/layout";
import { sameProps } from "@/components/flightgame/pfd/prims";
import { COLORS, GPWS_PB, INK, PFD_FONT_BOLD, RADIUS, SPACING, UI } from "@/components/flightgame/theme";
import type { Line } from "@/sim/efato/game";
import type { Side } from "@/sim/efato/technique";

export type Guarded = { control: "MASTER" | "FIRE_PB"; hand: Side; fire: Side | null };
type Props = {
  width: number;
  height: number;
  lines: readonly Line[];
  notice: string | null;
  cue: { text: string; why: string; wait: boolean } | null; // the coach's, when it is on
  guarded: Guarded | null;
};

function CrewStrip({ width, height, lines, cue, guarded, notice }: Props) {
  const roomy = height >= 86;
  // The PM call and PF readback can arrive on the same frame.
  const last = lines[lines.length - 1];
  const before = lines[lines.length - 2];
  const pair = cue && before?.who === "PM" && last.who === "PF" && last.t === before.t;
  const rows = cue ? (pair ? [before] : lines.slice(-1)) : lines.slice(-(roomy ? 4 : 3) + (notice ? 1 : 0));
  return (
    <View style={[styles.strip, { width, height }]}>
      <View style={styles.words} accessibilityLiveRegion="polite">
        {rows.map((l, i) => (
          <Animated.View key={l.id} entering={FadeIn.duration(160)} style={styles.said}>
            <Text style={[styles.who, l.who === "PF" && styles.whoPf]} numberOfLines={1}>
              {l.who}
            </Text>
            <Text style={[styles.text, i < rows.length - 1 && styles.old]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {l.text}
            </Text>
            {pair && (
              <Text style={styles.text} numberOfLines={1} adjustsFontSizeToFit>
                PF {last.text}
              </Text>
            )}
          </Animated.View>
        ))}
        {notice && (
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.notice}>
            {notice}
          </Text>
        )}
        {cue && (
          <View style={styles.cue}>
            <Text style={[styles.cueText, cue.wait && styles.cueWait]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {cue.text}
            </Text>
            {!notice && (
              <Text style={styles.why} numberOfLines={guarded ? 2 : roomy ? 3 : 2}>
                {cue.why}
              </Text>
            )}
          </View>
        )}
      </View>
      {guarded && <Hands size={Math.min(60, height - 14)} {...guarded} />}
    </View>
  );
}

// The two guarded controls side by side, the pilot monitoring's hand on one.
function Hands({ size, control, hand, fire }: Guarded & { size: number }) {
  return (
    <View style={styles.hands} accessible accessibilityLabel={`The hand is on ${control === "MASTER" ? "engine master" : "the fire pushbutton of engine"} ${hand === "L" ? 1 : 2}`}>
      {(["L", "R"] as const).map((side) => (
        <View key={side} style={[styles.control, { width: size * 0.92, height: size }]}>
          {control === "MASTER" ? (
            <>
              <Text style={styles.controlText}>{`ENG ${side === "L" ? 1 : 2}`}</Text>
              <View style={[styles.slot, { height: size * 0.5 }]}>
                <View style={styles.master} />
              </View>
            </>
          ) : (
            <View style={[styles.firePb, fire === side && styles.firePbLit]}>
              <Text style={[styles.controlText, styles.fireText, fire !== side && styles.fireTextOff]}>{`ENG ${side === "L" ? 1 : 2}\nFIRE`}</Text>
            </View>
          )}
          {hand === side && (
            <Animated.View key={`${control}${hand}`} entering={FadeIn.duration(220)} style={styles.hand}>
              <MaterialIcons name="touch-app" size={size * 0.56} color={COLORS.white} />
            </Animated.View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: STRIP.pad,
    borderRadius: RADIUS.md,
    backgroundColor: UI.hint,
    borderWidth: STRIP.edge,
    borderColor: UI.glassEdge,
    overflow: "hidden",
  },
  words: {
    flex: 1,
    justifyContent: "center",
    gap: STRIP.gap,
  },
  said: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: STRIP.said,
  },
  who: {
    width: 26, // A/C and ATC on one line
    color: UI.label,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 11,
  },
  whoPf: {
    color: UI.text,
  },
  text: {
    flex: 1,
    color: UI.text,
    fontSize: 14,
    fontWeight: "600",
  },
  notice: { color: COLORS.amber, fontWeight: "600", fontSize: 13 },
  old: {
    opacity: 0.55,
  },
  cue: {
    borderLeftWidth: 3,
    borderLeftColor: UI.coach,
    paddingLeft: SPACING.sm,
  },
  cueText: {
    color: UI.text,
    fontSize: 16,
    lineHeight: STRIP.cue,
    fontWeight: "700",
  },
  cueWait: {
    color: INK.text2,
  },
  why: {
    color: INK.text2,
    fontSize: 12.5,
    lineHeight: STRIP.why,
  },
  hands: {
    flexDirection: "row",
    gap: SPACING.xs,
  },
  control: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: 6,
    backgroundColor: UI.knob,
    borderWidth: 1,
    borderColor: UI.knobEdge,
  },
  controlText: {
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 9,
    textAlign: "center",
  },
  slot: {
    width: 16,
    alignItems: "center",
    borderRadius: 4,
    backgroundColor: COLORS.black,
  },
  // ON: up.
  master: {
    width: 20,
    height: "52%",
    borderRadius: 4,
    backgroundColor: COLORS.grey,
    borderWidth: 1,
    borderColor: COLORS.white,
  },
  firePb: {
    paddingHorizontal: 5,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: UI.takeover,
    backgroundColor: COLORS.black,
  },
  firePbLit: {
    backgroundColor: GPWS_PB.red,
  },
  fireText: {
    lineHeight: 12,
  },
  fireTextOff: {
    color: COLORS.grey,
  },
  hand: {
    position: "absolute",
    right: -2,
    bottom: -4,
  },
});

export default React.memo(CrewStrip, sameProps);
