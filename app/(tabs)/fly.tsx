import React from "react";
import { useRouter } from "expo-router";

import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The flight game's tab: the approach setup and the game open over the
// tabs, full screen.
export default function FlyTab() {
  const router = useRouter();
  return (
    <Sheet title="Fly">
      <ActionCard
        icon="flight-land"
        title="Set up an approach"
        detail="Distance, intercept, wind, turbulence and visibility; your last choices are kept"
        onPress={() => router.push("/flightgame")}
      />
      <SectionLabel>In the cockpit</SectionLabel>
      <Card>
        <Row first icon="swipe-left" title="Navigation display" detail="Swipe left on the PFD; swipe right to come back" />
        <Row icon="gamepad" title="Sidestick" detail="Bottom right; its sensitivity is on the setup screen" />
        <Row icon="tune" title="Thrust, flaps, gear, speedbrake" detail="The levers on the pedestal, as on the A320" />
      </Card>
    </Sheet>
  );
}
