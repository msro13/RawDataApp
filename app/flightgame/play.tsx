import { useLocalSearchParams } from "expo-router";

import FlightGameScreen from "@/components/flightgame/FlightGameScreen";

export { default as ErrorBoundary } from "@/components/flightgame/GameError";

// Keyed by what is flown, so that a Career report's Next level (a replace
// to the same route) starts the game anew.
export default function FlightGameRoute() {
  const { mode, level, failure } = useLocalSearchParams<{ mode?: string; level?: string; failure?: string }>();
  return <FlightGameScreen key={`${mode ?? ""}|${level ?? ""}|${failure ?? ""}`} />;
}
