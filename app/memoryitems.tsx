import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { bestByFailure } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { DRILLS } from "@/sim/failures/catalog";
import { FAILURE_IDS, type FailureId } from "@/sim/failures/types";

// Each drill's icon.
const ICON: Record<FailureId, "air" | "radar" | "flight"> = { WINDSHEAR: "air", WS_AHEAD: "radar", TCAS_RA: "flight" };

// Memory items, a modal sheet from Home's tile (decided 18 Nov 2026, the
// user: the failures where the memory items must be used, flown in the
// game; the TCAS drill added 20 Nov 2026): the drills, each with what happens, its FCOM and QRH pages and the
// best score so far. One tapped starts it; the debrief at its end is kept
// in Statistics. The same failures can come unannounced on any approach
// (Setup's Surprise failure).
export default function MemoryItemsScreen() {
  const router = useRouter();
  const best = bestByFailure(failureHistoryStore.use() ?? []);
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  return (
    <View style={styles.fill}>
      <Sheet title="Memory items" modal right={done}>
        <Text style={styles.intro}>
          The warning comes on the approach: act from memory with the cockpit&apos;s controls and tap the callout. The
          debrief times each item against the QRH.
        </Text>
        <SectionLabel>Approach and landing</SectionLabel>
        <Card>
          {FAILURE_IDS.map((id, i) => {
            const d = DRILLS[id];
            const b = best[id];
            return (
              <Row
                key={id}
                first={i === 0}
                icon={ICON[id]}
                tint={HOME.orange}
                title={d.title}
                detail={`${d.situation} · ${d.ref}`}
                value={b === undefined ? undefined : `Best ${b}`}
                onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "drill", failure: id } })}
              />
            );
          })}
        </Card>
        <Text style={styles.note}>
          Unannounced: turn on Surprise failure in Setup, and one of these may come on any approach, or none.
        </Text>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  done: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  doneText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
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
