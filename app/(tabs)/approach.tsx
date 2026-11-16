import React, { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { landingBestStore } from "@/components/flightgame/landing/best";
import { tallyText, totalOf } from "@/components/flightgame/lowvis/results";
import { lowVisResultsStore } from "@/components/flightgame/lowvis/resultsStore";
import { startParams, type SetupChoices } from "@/components/flightgame/setup/choices";
import { savedSummary } from "@/components/flightgame/setup/describe";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { HOME } from "@/components/flightgame/theme";
import { DEFAULT_SETTINGS, difficultyLabel } from "@/components/settings/settings";
import { useSettings } from "@/components/settings/store";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The flight game's tab (renamed Approach, 13 Nov 2026): every way to fly
// (Customize approach, which opens Setup as a modal sheet; the last
// approach again; the low visibility training; the landing challenge), the
// difficulty they are flown at, and how the cockpit is worked.
export default function ApproachTab() {
  const router = useRouter();
  const settings = useSettings() ?? DEFAULT_SETTINGS;
  const landingBest = landingBestStore.use();
  const lowVis = tallyText(totalOf(lowVisResultsStore.use() ?? {}));
  const [saved, setSaved] = useState<SetupChoices | null>(null);
  // Setup may have changed the choices meanwhile.
  useFocusEffect(useCallback(() => setSaved(savedChoices()), []));

  return (
    <Sheet title="Approach">
      <ActionCard
        icon="tune"
        title="Customize approach"
        detail="Three short steps: where you join the ILS, the wind, the weather. Then you fly it."
        onPress={() => router.push("/setup")}
      />
      {saved && (
        <Card>
          <Row
            first
            icon="replay"
            title="Fly the last approach again"
            detail={savedSummary(saved)}
            onPress={() => router.push({ pathname: "/flightgame/play", params: startParams(saved) })}
          />
        </Card>
      )}

      <SectionLabel>More ways to fly</SectionLabel>
      <Card>
        <Row
          first
          icon="foggy"
          tint="#5E5CE6"
          title="Low visibility"
          detail={`An ILS in fog to the minimum: land or go around${lowVis ? `\n${lowVis}` : ""}`}
          onPress={() => router.push("/lowvis")}
        />
        <Row
          icon="emoji-events"
          tint="#8E8E93"
          title="Landing challenge"
          detail={`2 NM final, calm and clear: land it for a score${landingBest ? `\nBest ${landingBest.score} · ${landingBest.grade}` : ""}`}
          onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "landing" } })}
        />
        <Row
          icon="speed"
          title="Difficulty"
          detail="For every flight. Easy helps you stay on the ILS."
          value={difficultyLabel(settings.difficulty)}
          onPress={() => router.navigate("/settings")}
        />
      </Card>

      <SectionLabel>How to fly</SectionLabel>
      <Card>
        <Row
          first
          icon="gamepad"
          title="Sidestick"
          detail="Bottom right. Drag it to pitch and roll; let go and the aircraft holds its path. Its sensitivity is in Settings."
        />
        <Row
          icon="tune"
          title="Thrust levers"
          detail="On the left. Drag up for more thrust, down to idle. Fully forward is TOGA: that starts a go-around."
        />
        <Row
          icon="linear-scale"
          title="Flaps, gear and speedbrake"
          detail="Drag each lever, as on the A320. The label under it shows where it is."
        />
        <Row icon="swipe-left" title="Navigation display" detail="Swipe left on the PFD; swipe right to come back." />
        <Row icon="screen-rotation" title="Tilt to fly" detail="Turn the phone sideways and fly by tilting it. A button there brings the sidestick back." />
        <Row
          icon="close"
          tint={HOME.red}
          title="Restart or leave"
          detail="The buttons at the top right: sound, restart, close. In flight, restart and close ask for a second tap."
        />
      </Card>
    </Sheet>
  );
}
