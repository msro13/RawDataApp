// The flight in the debrief (trace.ts works it out): the height flown
// against the time since the engine failed (a line down the picture), the
// ECAM's 400 ft and the acceleration altitude dashed across it, and what
// the crew did as dots on the line, in their verdict's colour. A finger along it reads any
// moment: what was done, the height, the speed. Plain views, as the landing
// report's picture.
import React, { memo, useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import { Stroke } from "@/components/flightgame/landing/RunwayPicture";
import { dashesOf, type Label } from "@/components/flightgame/landing/runwayTrace";
import { alpha, SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import type { Sample } from "@/sim/efato/game";

import { AXIS_H, PLOT_H, profileLabel, profileOf, readingAt, type FlightMoment, type Profile } from "./trace";

const LINE_W = 2.5;
const DOT_R = 4.5;
const RING = 2;
const DASH = { on: 6, off: 4, w: 1.2 };

export default function ProfileChart({ width, trace, moments }: { width: number; trace: readonly Sample[]; moments: readonly FlightMoment[] }) {
  const styles = useStyles();
  const profile = useMemo(() => profileOf(trace, moments, width), [trace, moments, width]);
  const [px, setPx] = useState<number | null>(null);
  const read = useCallback((e: { x: number }) => setPx(Math.max(0, Math.min(width, e.x))), [width]);
  // Along the picture only: up and down still scrolls the page.
  const pan = usePanGesture(
    useMemo(() => ({ runOnJS: true, activeOffsetX: [-4, 4] as [number, number], failOffsetY: [-14, 14] as [number, number], onBegin: read, onUpdate: read }), [read])
  );
  if (!profile) return null;
  const at = px === null ? null : readingAt(profile, trace, moments, px);
  return (
    <View>
      <View style={styles.reading}>
        <Text style={at ? styles.said : styles.hint} numberOfLines={1}>
          {at ? (at.said ?? at.clock) : "Drag along the flight"}
        </Text>
        {at && <Text style={styles.figures} numberOfLines={1}>{`${at.said ? `${at.clock}   ` : ""}${at.ft}   ${at.kt}`}</Text>}
      </View>
      <GestureDetector gesture={pan}>
        <View style={{ width, height: PLOT_H + AXIS_H }} accessible accessibilityRole="image" accessibilityLabel={profileLabel(moments)}>
          <Drawing profile={profile} width={width} />
          {at && (
            <>
              <View pointerEvents="none" style={[styles.hair, { left: at.x - 0.5 }]} />
              <View pointerEvents="none" style={[styles.here, { left: at.x - DOT_R - 2, top: at.y - DOT_R - 2 }]} />
            </>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

const Drawing = memo(function Drawing({ profile, width }: { profile: Profile; width: number }) {
  const { INK, VERDICT_TINT } = useLook();
  const styles = useStyles();
  const level = useLevel();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.ground} />
      {profile.minutes.map((m) => (
        <React.Fragment key={m.text}>
          <View style={[styles.tick, { left: m.x - 0.5 }]} />
          <Text style={[styles.minute, { left: m.x - 20 }]} allowFontScaling={false}>
            {m.text}
          </Text>
        </React.Fragment>
      ))}
      {profile.fail && (
        <>
          <View style={[styles.failure, { left: profile.fail.x - 0.5 }]} />
          <Words {...profile.fail} />
        </>
      )}
      {profile.levels.map((l) => (
        <React.Fragment key={l.key}>
          {dashesOf([{ x: 0, y: l.y }, { x: width, y: l.y }], DASH.on, DASH.off).map(([a, b], i) => (
            <Stroke key={i} a={a} b={b} w={DASH.w} color={level} />
          ))}
          <Words at={l.at} text={l.text} quiet />
        </React.Fragment>
      ))}
      {profile.line.slice(1).map((b, i) => (
        <Stroke key={i} a={profile.line[i]} b={b} w={LINE_W} color={INK.text} />
      ))}
      {profile.dots.map((d) => (
        <View
          key={d.key}
          style={[styles.dot, { left: d.x - DOT_R - RING, top: d.y - DOT_R - RING, backgroundColor: d.tone === "info" ? INK.text : VERDICT_TINT[d.tone] }]}
        />
      ))}
      {profile.labels.map((l) => (
        <Words key={l.key} at={l.at} text={l.text} />
      ))}
    </View>
  );
});

function Words({ at, text, quiet }: { at: Label; text: string; quiet?: boolean }) {
  const styles = useStyles();
  return (
    <Text
      numberOfLines={1}
      allowFontScaling={false}
      style={[styles.word, quiet && styles.quiet, { left: at.x, top: at.y, width: at.w, lineHeight: at.h, textAlign: at.align }]}
    >
      {text}
    </Text>
  );
}

const useLevel = lookStyles(({ INK }) => alpha(INK.text, 0.4));

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  reading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: SPACING.md,
    height: 24,
    marginBottom: SPACING.xs,
  },
  hint: {
    color: HOME.text3,
    fontSize: 14,
  },
  said: {
    flexShrink: 1,
    color: HOME.text,
    fontSize: 15,
    fontWeight: "600",
  },
  figures: {
    color: HOME.text2,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
  ground: {
    position: "absolute",
    left: 0,
    right: 0,
    top: PLOT_H,
    height: 1,
    backgroundColor: alpha(INK.text, 0.28),
  },
  failure: {
    position: "absolute",
    top: 0,
    width: 1,
    height: PLOT_H,
    backgroundColor: alpha(INK.text, 0.4),
  },
  tick: {
    position: "absolute",
    top: PLOT_H,
    width: 1,
    height: 4,
    backgroundColor: alpha(INK.text, 0.28),
  },
  minute: {
    position: "absolute",
    top: PLOT_H + 4,
    width: 40,
    color: HOME.text3,
    fontSize: 11,
    lineHeight: 14,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  word: {
    position: "absolute",
    color: HOME.text,
    fontSize: 12,
    fontWeight: "500",
  },
  quiet: {
    color: HOME.text2,
    fontWeight: "400",
  },
  // Its ring in the card's colour keeps it clear of the line.
  dot: {
    position: "absolute",
    width: 2 * (DOT_R + RING),
    height: 2 * (DOT_R + RING),
    borderRadius: DOT_R + RING,
    borderWidth: RING,
    borderColor: HOME.card,
  },
  hair: {
    position: "absolute",
    top: 0,
    width: 1,
    height: PLOT_H,
    backgroundColor: alpha(INK.text, 0.55),
  },
  here: {
    position: "absolute",
    width: 2 * (DOT_R + 2),
    height: 2 * (DOT_R + 2),
    borderRadius: DOT_R + 2,
    borderWidth: 2,
    borderColor: INK.text,
  },
}));
