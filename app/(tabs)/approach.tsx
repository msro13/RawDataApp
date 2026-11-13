import React, { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { startParams, type SetupChoices } from "@/components/flightgame/setup/choices";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { whereShort } from "@/components/flightgame/setup/describe";
import { ceilingText, TURBULENCE } from "@/components/flightgame/setup/weather";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { windText } from "@/sim/world/wind";

// The flight game's tab (renamed Approach, 13 Nov 2026): Setup opens as a
// modal sheet; the last approach can be flown again at once.
export default function ApproachTab() {
  const router = useRouter();
  const [saved, setSaved] = useState<SetupChoices | null>(null);
  // Setup may have changed the choices meanwhile.
  useFocusEffect(useCallback(() => setSaved(savedChoices()), []));

  return (
    <Sheet title="Approach">
      <ActionCard
        icon="tune"
        title="Setup"
        detail="Distance and intercept, wind, turbulence and ceiling, in three steps"
        onPress={() => router.push("/setup")}
      />
      {saved && (
        <>
          <SectionLabel>Last approach</SectionLabel>
          <Card>
            <Row
              first
              icon="replay"
              title="Fly it again"
              detail={`${whereShort(saved)}\n${saved.wind.speedKt > 0 ? windText(saved.wind) : "Calm"} · ${
                TURBULENCE.find((t) => t.value === saved.turbulence)?.label ?? ""
              } turbulence · ${ceilingText(saved.ceilingFt)}`}
              onPress={() => router.push({ pathname: "/flightgame/play", params: startParams(saved) })}
            />
          </Card>
        </>
      )}
      <SectionLabel>In the cockpit</SectionLabel>
      <Card>
        <Row first icon="swipe-left" title="Navigation display" detail="Swipe left on the PFD; swipe right to come back" />
        <Row icon="gamepad" title="Sidestick" detail="Bottom right; its sensitivity is in Profile" />
        <Row icon="tune" title="Thrust, flaps, gear, speedbrake" detail="The levers on the pedestal, as on the A320" />
      </Card>
    </Sheet>
  );
}
