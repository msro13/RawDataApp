import React from "react";
import { useRouter } from "expo-router";

import { bestByFailure } from "@/components/flightgame/failures/history";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { TONE } from "@/components/flashcards/look";
import { Card, Footnote, Row, SectionLabel, TintCard } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { ACTIVITIES } from "@/components/ui/activities";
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

// The A320's memory items, a modal sheet from Train and Home. The flashcards
// first, then every memory item's actions, one after the other in the 3D
// cockpit (28 Dec 2026, the user: "I want to show the flow of the required
// actions during each memory in the 3d cockpit. As an option, the user can
// practice the memory item flying the plane": components/memoryflow, which
// offers the drill), then the drills (decided 18 Nov 2026, the user: the
// failures where the memory items must be used, flown in the game; the TCAS
// drill added 20 Nov 2026, LOSS OF BRAKING, the EGPWS, the GPWS cautions,
// STALL RECOVERY and UNRELIABLE SPEED 8 Dec 2026), each with what happens,
// its FCOM and QRH pages and the best score so far. One tapped starts it; the
// debrief at its end is kept in the Logbook. The same failures can come
// unannounced on any approach (Setup's Surprise failure).
export default function MemoryItemsScreen() {
  const router = useRouter();
  const best = bestByFailure(failureHistoryStore.use() ?? []);
  return (
    <Sheet
      title="A320 memory items"
      intro="See each one worked in the 3D cockpit, recall it on a card, then fly it."
      modal
      onClose={() => router.canGoBack() ? router.back() : router.replace("/train")}
    >
      {/* Review first, or after a drill (8 Dec 2026, the user): every
          memory item as a flashcard, the items in their order. */}
      <TintCard icon="style" hue={ACTIVITIES.memory.hue} title="Flashcards" detail={`${MEMORY_CARDS.length} cards, to learn or to test yourself`} onPress={() => router.push("/flashcards")} />

      <SectionLabel detail="Control by control, in the QRH’s order">Step by step in 3D</SectionLabel>
      <Card>
        {MEMORY_CARDS.map((c, i) => (
          <Row
            key={c.id}
            first={i === 0}
            icon={TONE[c.tone].icon}
            hue={ACTIVITIES.memory.hue}
            title={c.title}
            detail={`${stepCount(c)} items · ${c.phase}`}
            onPress={() => router.push({ pathname: "/memoryflow", params: { card: c.id } })}
          />
        ))}
      </Card>

      <SectionLabel detail="Act from memory and tap the callout. The debrief times each item against the QRH.">Fly it</SectionLabel>
      <Card>
        {ROWS.map((row, i) => {
          const scores = row.ids.map((id) => best[id]).filter((b): b is number => b !== undefined);
          const b = scores.length ? Math.max(...scores) : undefined;
          return (
            <Row
              key={row.key}
              first={i === 0}
              icon={ICON[row.ids[0]]}
              hue={ACTIVITIES.memory.hue}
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
      <Footnote>
        To meet one unannounced, turn on Surprise failure in Setup: one of these may come on any approach, or none (never the EGPWS’s terrain or the GPWS cautions).
      </Footnote>
      <Footnote>These practice items use A320ceo material from 2013–14. Check your operator’s current procedures.</Footnote>
    </Sheet>
  );
}
