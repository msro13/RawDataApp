// Home's approach card: "Customised approach", what Setup chooses, the last
// approach drawn from the side on an instrument (profileView.ts; before the
// first, Setup's defaults, 3 NM straight in), and one button, Setup (8 Dec
// 2026, the user, on a screenshot: the words, and Fly it again gone). Since
// 29 Dec 2026 the drawing runs to the card's edges and the words stand under
// it. `fill`: beside another card on an iPad (columns.ts), as tall as it,
// the drawing taking the height the card has over its words.
import React, { useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { alpha, COLORS, PFD_FONT, PFD_FONT_BOLD, SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { DEFAULT_CHOICES, type SetupChoices } from "@/components/flightgame/setup/choices";
import { labelOf } from "@/components/flightgame/setup/conditions";
import { RUNWAY_ID } from "@/components/flightgame/setup/describe";
import { ACTIVITIES } from "@/components/ui/activities";
import { PillButton } from "@/components/ui/Buttons";
import type { Tone } from "@/sim/game/approach";
import { windText } from "@/sim/world/wind";

import { profileView, type Pt } from "./profileView";

export default function ApproachCard({
  saved,
  last,
  onSetup,
  fill = false,
}: {
  saved: SetupChoices | null;
  last?: { text: string; tone: Tone } | null; // how this approach went the last time it was flown
  onSetup: () => void;
  fill?: boolean;
}) {
  const { VERDICT_TINT } = useLook();
  const styles = useStyles();
  const c = saved ?? DEFAULT_CHOICES;
  const detail = saved ? `${labelOf(c.timeOfDay)} · ${c.rain === "off" ? "Dry" : labelOf(c.rain) + " rain"} · ${c.dist} NM` : "Distance, intercept, wind, rain and time of day";
  return (
    <View style={[styles.card, fill && styles.fill]}>
      <Profile choices={c} fill={fill} />
      <View style={styles.foot}>
        <View style={styles.words}>
          <Text style={styles.title}>{ACTIVITIES.approach.title}</Text>
          <Text style={styles.detail}>{detail}</Text>
          {saved && last ? (
            <View style={styles.last} accessible accessibilityLabel={`Last time: ${last.text}`}>
              <View style={[styles.lastDot, { backgroundColor: VERDICT_TINT[last.tone] }]} />
              <Text style={styles.lastText} numberOfLines={2}>
                Last time: {last.text}
              </Text>
            </View>
          ) : null}
        </View>
        <PillButton dark small text="subheadline" title="Setup" accessibilityLabel="Set up the approach" onPress={onSetup} style={styles.setup} />
      </View>
    </View>
  );
}

// The side view. Decoration for a screen reader: the card's text says it.
// Its height follows its width; filling a card, it takes what the card
// leaves it, at least the least it has on a phone.
const PROFILE_MIN_H = 150;
function Profile({ choices, fill }: { choices: SetupChoices; fill: boolean }) {
  const styles = useStyles();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const w = size.w;
  const h = fill ? size.h : Math.round(Math.min(Math.max(w * 0.46, PROFILE_MIN_H), 220));
  const v = profileView(choices, w, h);
  return (
    <View
      style={[styles.instrument, fill ? styles.instrumentFill : { height: h }]}
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        const next = { w: Math.round(width), h: Math.round(height) };
        setSize((s) => (s.w === next.w && s.h === next.h ? s : next));
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {w > 0 && h > 0 && (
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
  const styles = useStyles();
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
  const styles = useStyles();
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

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME.edge,
  },
  // The instrument, black in either look: the card's rim closes it on the
  // dark page.
  instrument: {
    backgroundColor: COLORS.black,
    overflow: "hidden",
  },
  instrumentFill: {
    flexGrow: 1,
    minHeight: PROFILE_MIN_H,
  },
  fill: {
    flex: 1,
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
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
  },
  words: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 22,
  },
  detail: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  setup: {
    height: 34,
    borderRadius: 17,
    minWidth: 72,
  },
  last: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  lastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  lastText: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
  },
}));
