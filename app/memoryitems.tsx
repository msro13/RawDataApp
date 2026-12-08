import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { bestByFailure } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet, { DoneButton } from "@/components/tester/Sheet";
import { TONE } from "@/components/flashcards/look";
import { MEMORY_CARDS, stepCount } from "@/data/memoryitems";
import { DRILLS } from "@/sim/failures/catalog";
import { FAILURE_IDS, type FailureId } from "@/sim/failures/types";

// Each drill's icon.
const ICON: Record<FailureId, "air" | "radar" | "flight" | "stop-circle" | "terrain"> = {
  WINDSHEAR: "air",
  WS_AHEAD: "radar",
  TCAS_RA: "flight",
  EGPWS: "terrain",
  LOSS_OF_BRAKING: "stop-circle",
};

// Memory items, a modal sheet from Home's tile (decided 18 Nov 2026, the
// user: the failures where the memory items must be used, flown in the
// game; the TCAS drill added 20 Nov 2026, LOSS OF BRAKING and the EGPWS 8 Dec 2026): the drills, each with what happens, its FCOM and QRH pages and the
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
          The failure comes on the approach, in its descent or on the landing roll: act from memory with the cockpit&apos;s controls, in the
          QRH&apos;s order, and tap the callout. The debrief times each item against the QRH.
        </Text>
        {/* Review first, or after a drill (8 Dec 2026, the user): every
            memory item as a flashcard, the items in their order. */}
        <ActionCard
          icon="style"
          title="Flashcards"
          detail={`Every memory item, step by step · ${MEMORY_CARDS.length} cards`}
          onPress={() => router.push("/flashcards")}
        />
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
          Unannounced: turn on Surprise failure in Setup, and one of these (the EGPWS&apos;s terrain excepted) may come on any approach, or none.
        </Text>
        <SectionLabel>Review a procedure</SectionLabel>
        <Card>
          {MEMORY_CARDS.map((c, i) => (
            <Row
              key={c.id}
              first={i === 0}
              icon={TONE[c.tone].icon}
              tint={TONE[c.tone].tint}
              title={c.title}
              detail={`${stepCount(c)} items · ${c.phase}`}
              onPress={() => router.push({ pathname: "/flashcards", params: { card: c.id } })}
            />
          ))}
        </Card>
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
