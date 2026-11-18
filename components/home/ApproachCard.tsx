// Home's main card, in the look of Flighty's Passport (theme.ts
// HOME_CARD.approach; decided 18 Nov 2026, the user): what the next
// approach is in words, drawn from the side on an inset instrument
// (profileView.ts), and the buttons that fly it. With a setup saved it is
// the last approach, flown again in one tap; before the first, Setup's
// defaults and the way into Setup.
import React, { useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { alpha, COLORS, HOME_CARD, PFD_FONT, PFD_FONT_BOLD, SPACING } from "@/components/flightgame/theme";
import { DEFAULT_CHOICES, type SetupChoices } from "@/components/flightgame/setup/choices";
import { RUNWAY_ID, whereShort } from "@/components/flightgame/setup/describe";
import { ceilingText, TURBULENCE } from "@/components/flightgame/setup/weather";
import { TONE_COLOUR } from "@/components/flightgame/debrief/DebriefCard";
import { CardButton, gradientOf } from "@/components/tester/Cards";
import type { Tone } from "@/sim/game/approach";
import { windText } from "@/sim/world/wind";

import { profileView, type Pt } from "./profileView";

// The line wraps only between its parts: "RVR 550 m" broke before "550"
// or before "m" on an iPhone.
const unbroken = (text: string) => text.replace(/ /g, "\u00A0");

export default function ApproachCard({
  saved,
  last,
  onFly,
  onSetup,
}: {
  saved: SetupChoices | null;
  last?: { text: string; tone: Tone } | null; // how this approach went the last time it was flown
  onFly: () => void; // the saved approach, again
  onSetup: () => void;
}) {
  const c = saved ?? DEFAULT_CHOICES;
  const turbulence = TURBULENCE.find((t) => t.value === c.turbulence)?.label ?? "No";
  return (
    <View style={[styles.card, gradientOf(HOME_CARD.approach)]}>
      <Text style={styles.kicker}>{saved ? "LAST APPROACH" : `A320 · ILS ${RUNWAY_ID} · FLOWN BY HAND`}</Text>
      <Text style={styles.title}>{saved ? whereShort(c) : "Fly"}</Text>
      <Text style={styles.detail}>
        {saved
          ? [`${turbulence} turbulence`, ...ceilingText(c.ceilingFt).split(", ")].map(unbroken).join(" · ")
          : "Choose the distance, the wind and the ceiling in three steps."}
      </Text>
      {saved && last ? (
        <View style={styles.last} accessible accessibilityLabel={`Last time: ${last.text}`}>
          <View style={[styles.lastDot, { backgroundColor: TONE_COLOUR[last.tone] }]} />
          <Text style={styles.lastText} numberOfLines={1}>
            Last time: {last.text}
          </Text>
        </View>
      ) : null}
      <Profile choices={c} />
      <View style={styles.buttons}>
        {saved ? (
          <>
            <CardButton strong icon="flight-land" label="Fly it again" onPress={onFly} />
            <CardButton icon="tune" label="Setup" onPress={onSetup} />
          </>
        ) : (
          <CardButton strong icon="tune" label="Set up an approach" onPress={onSetup} />
        )}
      </View>
    </View>
  );
}

// The side view. Decoration for a screen reader: the card's text says it.
function Profile({ choices }: { choices: SetupChoices }) {
  const [w, setW] = useState(0);
  const h = Math.round(Math.min(Math.max(w * 0.46, 150), 220));
  const v = profileView(choices, w, h);
  return (
    <View
      style={[styles.instrument, { height: h }]}
      onLayout={(e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width))}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {w > 0 && (
        <>
          {v.cloudY !== null && (
            <>
              <View style={[styles.cloud, { height: v.cloudY }]} />
              <Text style={[styles.legend, styles.cloudLabel, { top: v.cloudY + (choices.ceilingFt! >= 2000 ? 4 : -18) }]}>
                CLOUD {choices.ceilingFt} FT
              </Text>
            </>
          )}
          {v.levels.map((l) => (
            <React.Fragment key={l.ft}>
              <Dashes top={l.y} />
              <Text style={[styles.legend, styles.levelLabel, { top: l.y - 16 }]}>{l.ft}</Text>
            </React.Fragment>
          ))}
          <View style={[styles.ground, { top: v.groundY }]} />
          {v.ticks.map((t) => (
            <React.Fragment key={t.nm}>
              <View style={[styles.tick, { left: t.x, top: v.groundY - 4 }]} />
              <Text style={[styles.legend, styles.tickLabel, { left: t.x - 30, top: v.groundY + 6 }]}>{t.nm} NM</Text>
            </React.Fragment>
          ))}
          <View style={[styles.runway, { left: v.thresholdX, top: v.groundY - 2 }]} />
          <Text style={[styles.legend, styles.runwayLabel, { left: v.thresholdX - 6, top: v.groundY + 6 }]}>RWY {RUNWAY_ID}</Text>
          {v.path.slice(1).map((b, i) => (
            <Line key={i} a={v.path[i]} b={b} />
          ))}
          <View style={[styles.aircraft, { left: v.aircraft.x - 11, top: v.aircraft.y - 11 }]}>
            <MaterialIcons name="flight" size={22} color={COLORS.yellow} />
          </View>
          <View style={styles.header}>
            <Text style={styles.ils}>ILS {RUNWAY_ID}</Text>
            <Text style={styles.legend}>
              WIND <Text style={styles.wind}>{windText(choices.wind)}</Text>
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const LINE = 2;
const DASH = 5;
const GAP = 4;

// A dashed line across the instrument, drawn dash by dash: React Native's
// dashed borders differ from one platform to the next, and iOS draws none
// on one side alone.
function Dashes({ top }: { top: number }) {
  return (
    <View style={[styles.dashes, { top }]}>
      {Array.from({ length: 120 }, (_, i) => (
        <View key={i} style={styles.dash} />
      ))}
    </View>
  );
}

// A straight line between two points: a thin view turned about its middle.
function Line({ a, b }: { a: Pt; b: Pt }) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return (
    <View
      style={[
        styles.line,
        {
          width: length,
          left: (a.x + b.x) / 2 - length / 2,
          top: (a.y + b.y) / 2 - LINE / 2,
          transform: [{ rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: SPACING.lg + 4,
    gap: 4,
  },
  instrument: {
    backgroundColor: HOME_CARD.instrument,
    borderRadius: 16,
    borderCurve: "continuous",
    overflow: "hidden",
    marginTop: SPACING.md,
  },
  header: {
    position: "absolute",
    top: 14,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  ils: {
    color: COLORS.white,
    fontFamily: PFD_FONT_BOLD,
    fontSize: 14,
  },
  legend: {
    color: COLORS.grey,
    fontFamily: PFD_FONT,
    fontSize: 11,
  },
  wind: {
    color: COLORS.green,
    fontSize: 13,
  },
  cloud: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: alpha(COLORS.grey, 0.2),
    borderBottomWidth: 1,
    borderBottomColor: alpha(COLORS.grey, 0.7),
  },
  cloudLabel: {
    position: "absolute",
    left: 16,
  },
  dashes: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    flexDirection: "row",
    gap: GAP,
    overflow: "hidden",
  },
  dash: {
    width: DASH,
    height: 1,
    backgroundColor: alpha(COLORS.grey, 0.45),
  },
  levelLabel: {
    position: "absolute",
    right: 10,
  },
  ground: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.tape,
  },
  tick: {
    position: "absolute",
    width: 1,
    height: 8,
    backgroundColor: COLORS.grey,
  },
  tickLabel: {
    position: "absolute",
    width: 60,
    textAlign: "center",
  },
  runway: {
    position: "absolute",
    width: 30,
    height: 4,
    borderRadius: 1,
    backgroundColor: COLORS.white,
  },
  runwayLabel: {
    position: "absolute",
    color: COLORS.white,
  },
  line: {
    position: "absolute",
    height: LINE,
    borderRadius: LINE / 2,
    backgroundColor: COLORS.green,
  },
  aircraft: {
    position: "absolute",
    width: 22,
    height: 22,
    transform: [{ rotate: "90deg" }], // the glyph points up: towards the runway
  },
  kicker: {
    color: HOME_CARD.approach.text,
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: 1.2,
  },
  title: {
    color: HOME_CARD.approach.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 2,
  },
  detail: {
    color: HOME_CARD.approach.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  buttons: {
    gap: SPACING.sm + 2,
    marginTop: SPACING.lg,
  },
  last: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  lastDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  lastText: {
    flexShrink: 1,
    color: HOME_CARD.approach.text,
    fontSize: 15,
    fontWeight: "600",
  },
});
