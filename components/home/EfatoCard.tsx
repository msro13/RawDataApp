// Home's second card (28 Dec 2026, the user: "Engine failure should be second
// on the main menu"): the engine failure after take-off, how the pilot's own
// are going (efatoLine, as in Train), and Fly to its page (app/efato.tsx),
// where the failure is chosen and the take-off begins.
import React from "react";

import { efatoLine, type EfatoRecord } from "@/components/efato/history";

import LineCard from "./LineCard";

const TITLE = "Engine failure after take-off";

export default function EfatoCard({ record, onFly }: { record: EfatoRecord; onFly: () => void }) {
  const line = efatoLine(record);
  return <LineCard title={TITLE} line={line} label={`${TITLE}. ${line}.`} action="Fly" actionLabel="Fly an engine failure after take-off" onPress={onFly} />;
}
