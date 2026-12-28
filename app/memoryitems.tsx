import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { bestByFailure } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { TONE } from "@/components/flashcards/look";
import { MEMORY_CARDS, stepCount } from "@/data/memoryitems";
import { DRILLS, GPWS_CAUTION_ROW } from "@/sim/failures/catalog";
import { FAILURE_IDS, GPWS_CAUTION_IDS, isGpwsCautionId, type FailureId } from "@/sim/failures/types";

// Each drill's icon.
const ICON: Record<FailureId, "air" | "radar" | "flight" | "stop-circle" | "terrain" | "trending-down" | "speed"> = {
  WINDSHEAR: "air",
  WS_AHEAD: "radar",
  TCAS_RA: "flight",
  EGPWS: "terrain",
  STALL: "trending-down",
  UNRELIABLE_SPEED: "speed",
  LOSS_OF_BRAKING: "stop-circle",
  GPWS_SINK_RATE: "terrain",
  GPWS_GLIDE_SLOPE: "terrain",
  GPWS_TOO_LOW_GEAR: "terrain",
};

// The rows: one per drill, the GPWS cautions sharing one that draws one of
// them at random (decided 8 Dec 2026, the user), its best the best of the
// three.
type DrillRow = { key: string; ids: readonly FailureId[]; title: string; detail: string };
const ROWS: readonly DrillRow[] = [
  ...FAILURE_IDS.filter((id) => !isGpwsCautionId(id)).map((id) => ({
    key: id,
    ids: [id],
    title: DRILLS[id].title,
    detail: `${DRILLS[id].situation} · ${DRILLS[id].ref}`,
  })),
  {
    key: "GPWS_CAUTION",
    ids: GPWS_CAUTION_IDS,
    title: GPWS_CAUTION_ROW.title,
    detail: `${GPWS_CAUTION_ROW.situation} · ${GPWS_CAUTION_ROW.ref}`,
  },
];

// Memory items, a modal sheet from Home's tile. First every memory item's
// actions, one after the other in the 3D cockpit (28 Dec 2026, the user: "I
// want to show the flow of the required actions during each memory in the 3d
// cockpit. As an option, the user can practice the memory item flying the
// plane": components/memoryflow, which offers the drill), then the drills
// (decided 18 Nov 2026, the
// user: the failures where the memory items must be used, flown in the
// game; the TCAS drill added 20 Nov 2026, LOSS OF BRAKING, the EGPWS, the GPWS cautions, STALL RECOVERY and UNRELIABLE SPEED 8 Dec 2026): the drills, each with what happens, its FCOM and QRH pages and the
// best score so far. One tapped starts it; the debrief at its end is kept
// in Statistics. The same failures can come unannounced on any approach
// (Setup's Surprise failure).
export default function MemoryItemsScreen() {
  const styles = useStyles();
  const router = useRouter();
  const best = bestByFailure(failureHistoryStore.use() ?? []);
  return (
    <View style={styles.fill}>
      <Sheet title="A320 memory items" modal onClose={() => router.canGoBack() ? router.back() : router.replace("/train")}>
        <Text style={styles.intro}>
          See each memory item worked in the 3D cockpit, control by control in the QRH&apos;s order, or recall the actions on a card. Then, if you like, fly it and review your timing. These practice items use A320ceo material from 2013–14; check your operator’s current procedures.
        </Text>
        <SectionLabel>Step by step in the 3D cockpit</SectionLabel>
        <Card>
          {MEMORY_CARDS.map((c, i) => (
            <Row
              key={c.id}
              first={i === 0}
              icon={TONE[c.tone].icon}
              title={c.title}
              detail={`${stepCount(c)} items · ${c.phase}`}
              onPress={() => router.push({ pathname: "/memoryflow", params: { card: c.id } })}
            />
          ))}
        </Card>
        {/* Review first, or after a drill (8 Dec 2026, the user): every
            memory item as a flashcard, the items in their order. */}
        <ActionCard
          icon="style"
          title="Flashcards"
          detail={`Every memory item, to learn or to test yourself · ${MEMORY_CARDS.length} cards`}
          onPress={() => router.push("/flashcards")}
        />
        <SectionLabel>Fly it</SectionLabel>
        <Text style={styles.note}>
          The failure comes on the approach, in its descent or on the landing roll: act from memory with the cockpit&apos;s controls, in the
          QRH&apos;s order, and tap the callout. The debrief times each item against the QRH.
        </Text>
        <Card>
          {ROWS.map((row, i) => {
            const scores = row.ids.map((id) => best[id]).filter((b): b is number => b !== undefined);
            const b = scores.length ? Math.max(...scores) : undefined;
            return (
              <Row
                key={row.key}
                first={i === 0}
                icon={ICON[row.ids[0]]}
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
        <Text style={styles.note}>
          Unannounced: turn on Surprise failure in Setup, and one of these (the EGPWS&apos;s terrain and the GPWS cautions excepted) may come on any approach, or none.
        </Text>
      </Sheet>
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  intro: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginBottom: SPACING.xs,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginHorizontal: SPACING.xs,
    marginTop: SPACING.sm,
  },
}));
