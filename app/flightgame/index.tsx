import { Redirect } from "expo-router";

export { default as ErrorBoundary } from "@/components/flightgame/GameError";

// The approach setup screen is gone (13 Nov 2026): Setup is a modal sheet
// from the Approach tab. Old links land on that tab.
export default function FlightGameIndex() {
  return <Redirect href="/approach" />;
}
