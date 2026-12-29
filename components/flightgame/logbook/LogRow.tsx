// One flight in a list, the same on the Logbook, Home and Profile: an
// approach by how it ended and what its debrief said, a scored landing or a
// memory item by its score, the icon in the result's colour.
import React from "react";

import { debriefOfEntry, setupLine, whenFlown } from "@/components/flightgame/debrief/log";
import { lookStyles } from "@/components/ui/scheme";
import type { GlyphName } from "@/components/ui/Glyph";
import { Row } from "@/components/tester/Cards";
import type { Outcome, Tone } from "@/sim/game/approach";

import type { LogRow } from "./logbook";

const OUTCOME_ICON: Record<Outcome, GlyphName> = {
  landed: "flight-land",
  "go-around": "flight-takeoff",
  crash: "report",
};
const useTone = lookStyles<Record<Tone, string>>(({ HOME, VERDICT_TINT }) => ({ ...VERDICT_TINT, info: HOME.text2 }));

export default function FlightRow({ row, first, onPress }: { row: LogRow; first: boolean; onPress: () => void }) {
  const tone = useTone();
  const when = whenFlown(row.at);
  if (row.kind === "approach") {
    const d = debriefOfEntry(row.e);
    return (
      <Row
        first={first}
        icon={OUTCOME_ICON[row.e.facts.outcome]}
        tint={tone[d.tone]}
        title={d.headline}
        detail={`${setupLine(row.e.setup)}\n${when}`}
        value={row.e.facts.outcome === "landed" && d.landing ? String(d.landing.score) : undefined}
        onPress={onPress}
      />
    );
  }
  const r = row.e.report;
  const result: Tone = r.crashed || r.score < 40 ? "poor" : r.score >= 75 ? "good" : "fair";
  const memory = row.kind === "memory";
  const detail = memory
    ? row.e.mode === "drill" ? "Drill" : `Surprise, ${row.e.detail}`
    : [r.grade, row.e.rankingG ? `${row.e.rankingG.toFixed(2)} g` : ""].filter(Boolean).join(" · ");
  return (
    <Row
      first={first}
      icon={memory ? "warning" : "flight-land"}
      tint={tone[result]}
      title={memory ? row.e.report.title : row.e.title || "Challenge"}
      detail={`${detail}\n${when}`}
      value={String(r.score)}
      onPress={onPress}
    />
  );
}
