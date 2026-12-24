import { Redirect, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { decodeInvite, senderName, weeklyScenario, type Round } from "@/components/community/invite";
import FlightGameScreen from "@/components/flightgame/FlightGameScreen";
import { weekOf } from "@/sim/game/events";

export { default as ErrorBoundary } from "@/components/flightgame/GameError";

function RoundScreen({ mode, flight, from, pass, crew, week }: { mode?: string; flight?: string; from?: string; pass?: string; crew?: string; week?: string }) {
  // Freeze the scenario across midnight, a change of week and all same-flight retries.
  const [round] = useState<Round | null | undefined>(() => {
    if (mode === "match") {
      const invite = decodeInvite(flight);
      return invite ? { scenario: invite, invite, from: senderName(from), passed: !!pass } : null;
    }
    if (mode !== "event") return undefined;
    if (!week || week !== weekOf() || (crew && !/^[a-f0-9]{32}$/.test(crew))) return null;
    if (flight) {
      const invite = decodeInvite(flight);
      return invite && crew ? { scenario: invite, invite, week, board: crew, challenge: flight } : null;
    }
    return { scenario: weeklyScenario(week), week, board: crew || "public" };
  });
  if (round === null) return <Redirect href={mode === "match" ? "/duel" : "/community"} />;
  return <FlightGameScreen round={round} />;
}

export default function FlightGameRoute() {
  const params = useLocalSearchParams<{ mode?: string; level?: string; failure?: string; flight?: string; from?: string; pass?: string; crew?: string; week?: string }>();
  const { mode, level, failure, flight, crew, week } = params;
  return <RoundScreen key={JSON.stringify([mode, level, failure, flight, crew, week])} {...params} />;
}
