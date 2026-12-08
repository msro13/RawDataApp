import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { bestByFailure } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet, { DoneButton } from "@/components/tester/Sheet";
import { DRILLS, GPWS_CAUTION_ROW } from "@/sim/failures/catalog";
import { GPWS_CAUTION_IDS, type FailureId } from "@/sim/failures/types";

type Icon = "air" | "radar" | "flight" | "terrain" | "trending-down";
// Each drill's icon.
const ICON: Record<FailureId, Icon> = {
  WINDSHEAR: "air",
  WS_AHEAD: "radar",
  TCAS_RA: "flight",
  EGPWS_TERRAIN: "terrain",
  GPWS_SINK_RATE: "trending-down",
  GPWS_GLIDE_SLOPE: "trending-down",
  GPWS_TOO_LOW_GEAR: "trending-down",
};

// The rows, by section. The GPWS cautions are one row: each tap draws one
// of the three (decided 8 Dec 2026, the user: the terrain drills, the
// warning and the cautions).
type DrillRow = { key: string; ids: readonly FailureId[]; title: string; detail: string };
const one = (id: FailureId): DrillRow => ({ key: id, ids: [id], title: DRILLS[id].title, detail: `${DRILLS[id].situation} · ${DRILLS[id].ref}` });
const SECTIONS: readonly { label: string; rows: readonly DrillRow[] }[] = [
  { label: "Approach and landing", rows: [one("WINDSHEAR"), one("WS_AHEAD"), one("TCAS_RA")] },
  {
    label: "Terrain (EGPWS)",
    rows: [
      one("EGPWS_TERRAIN"),
      {
        key: "GPWS_CAUTION",
        ids: GPWS_CAUTION_IDS,
        title: GPWS_CAUTION_ROW.title,
        detail: `${GPWS_CAUTION_ROW.situation} · ${GPWS_CAUTION_ROW.ref}`,
      },
    ],
  },
];

// Memory items, a modal sheet from Home's tile (decided 18 Nov 2026, the
// user: the failures where the memory items must be used, flown in the
// game; the TCAS drill added 20 Nov 2026; the terrain drills 8 Dec 2026): the drills, each with what happens, its FCOM and QRH pages and the
// best score so far. One tapped starts it; the debrief at its end is kept
// in Statistics. The same failures can come unannounced on any approach
// (Setup's Surprise failure).
export default function MemoryItemsScreen() {
  const router = useRouter();
  const best = bestByFailure(failureHistoryStore.use() ?? []);
  const done = <DoneButton onPress={() => router.back()} />;
  return (
    <View style={styles.fill}>
      <Sheet title="Memory items" modal right={done}>
        <Text style={styles.intro}>
          The warning comes on the approach: act from memory with the cockpit&apos;s controls and tap the callout. The
          debrief times each item against the QRH.
        </Text>
        {SECTIONS.map((sec) => (
          <React.Fragment key={sec.label}>
            <SectionLabel>{sec.label}</SectionLabel>
            <Card>
              {sec.rows.map((row, i) => {
                const scores = row.ids.map((id) => best[id]).filter((b): b is number => b !== undefined);
                const b = scores.length ? Math.max(...scores) : undefined;
                return (
                  <Row
                    key={row.key}
                    first={i === 0}
                    icon={ICON[row.ids[0]]}
                    tint={HOME.orange}
                    title={row.title}
                    detail={row.detail}
                    value={b === undefined ? undefined : `Best ${b}`}
                    onPress={() => {
                      const id = row.ids[Math.floor(Math.random() * row.ids.length)];
                      router.push({ pathname: "/flightgame/play", params: { mode: "drill", failure: id } });
                    }}
                  />
                );
              })}
            </Card>
          </React.Fragment>
        ))}
        <Text style={styles.note}>
          Unannounced: turn on Surprise failure in Setup, and one of the approach and landing failures may come on any approach, or none.
        </Text>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  intro: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginHorizontal: SPACING.xs,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginHorizontal: SPACING.xs,
    marginTop: SPACING.sm,
  },
});
