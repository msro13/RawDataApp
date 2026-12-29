import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { alpha } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { TOUCHDOWN_ZONE_M } from "@/sim/game/landing";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { levelRoute } from "./career";
import { markLabel, trends } from "./trends";
import { useCareer } from "./useProgress";

// The Challenge's last landings drawn (Profile), or the level that would win
// back what they lose (`practiceOnly`, Train's): each on its one page since 29
// Dec 2026.
export function Performance({ practiceOnly = false }: { practiceOnly?: boolean }) {
  const { HOME, INK } = useLook();
  const s = useStyles();
  const router = useRouter();
  const career = useCareer();
  const summary = trends(landingHistoryStore.use() ?? []);
  if (!summary || (practiceOnly && !summary.focus)) return null;
  const { scores, marks, average, offset, spread, focus } = summary;
  const level = career.chapters[0].levels.find(l => l.level.id === (focus?.lateral ? "base-2" : "base-1") && l.open) ?? career.chapters[0].levels[0];
  const length = Math.max(1000, ...marks.map(m => m.y));
  return <>
    {!practiceOnly && <>
      <SectionLabel>{scores.length === 1 ? "Your last Challenge" : `Your last ${scores.length} Challenges`}</SectionLabel>
      <Card style={s.card}>
        <Text style={s.title}>Average {average.toFixed(1)}/100</Text>
        <View style={s.bars} accessible accessibilityLabel={"Scores, oldest first. " + scores.join(", ")}>
          {scores.map((v, i) => <View key={i} style={s.column}>
            <Text style={s.number}>{v}</Text>
            <View style={[s.bar, { height: Math.max(3, v * 0.62), backgroundColor: i === scores.length - 1 ? INK.sky : HOME.text2 }]} />
          </View>)}
        </View>
        <Text style={s.detail}>Oldest to newest{scores.length > 1 ? " · Score standard deviation " + spread.toFixed(1) : ""}</Text>
        {offset !== null && <Text style={s.title}>Average offset {offset.toFixed(1)} m</Text>}
        {marks.length > 0 && <>
          <View style={s.runway} accessible accessibilityLabel={marks.map(markLabel).join(". ")}>
            <View style={s.axis} />
            <View style={[s.zone, { left: `${(100 * TOUCHDOWN_ZONE_M[0]) / length}%`, width: `${(100 * (TOUCHDOWN_ZONE_M[1] - TOUCHDOWN_ZONE_M[0])) / length}%` }]} />
            {marks.map((m, i) => <View key={i} style={[s.mark, {
              left: `${Math.max(0, Math.min(100, m.y * 100 / length))}%`,
              top: `${Math.max(0, Math.min(100, 50 + m.x * 100 / 90))}%`,
              backgroundColor: i === marks.length - 1 ? INK.sky : INK.text,
            }]} />)}
          </View>
          <Text style={s.detail}>Threshold → {length} m · Blue marks the latest plotted touchdown. Shading shows the game’s scoring zone.</Text>
        </>}
      </Card>
    </>}
    {practiceOnly && focus && level && <>
      <SectionLabel>Suggested practice</SectionLabel>
      <Card><Row first icon="track-changes" hue="teal" title={focus.lateral ? "Practise centreline control" : "Practise the touchdown"}
        detail={focus.issue + " cost " + focus.points + " points across " + focus.count + " of your last " + focus.total + " Challenges. Try " + level.level.title + "."}
        onPress={() => router.push(levelRoute(level.level))} /></Card>
    </>}
  </>;
}
const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  card: { gap: 12, padding: 18 },
  title: { color: HOME.text, fontSize: 18, fontWeight: "600" },
  detail: { color: HOME.text2, fontSize: 14, lineHeight: 19 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  column: { flex: 1, maxWidth: 44, alignItems: "center", gap: 4 },
  number: { color: HOME.text2, fontSize: 11, fontVariant: ["tabular-nums"] },
  bar: { borderRadius: 4, width: "86%" },
  runway: { height: 74, margin: 6, borderColor: HOME.plotLine, borderWidth: 1, borderLeftWidth: 5, backgroundColor: HOME.plot },
  axis: { position: "absolute", top: "50%", width: "100%", height: 1, backgroundColor: HOME.plotLine },
  zone: { position: "absolute", height: "100%", backgroundColor: alpha(HOME.sky, 0.15) },
  mark: { position: "absolute", width: 10, height: 10, marginLeft: -5, marginTop: -5, borderRadius: 5 },
}));
