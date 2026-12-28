import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { DEFAULT_GAME_LIVERY, GAME_AIRCRAFT, savedLivery, type GameAircraft } from "@/components/aircraft/choice";
import { gameLiveryStore, setGameLivery, useGameAircraft } from "@/components/aircraft/store";
import { paramsOf, SETUP_DEFAULT, SKIES, SKY_LABEL, WHAT_LABEL, WHAT_NOTE, WHATS, WHEN_LABEL, WHEN_NOTE, type EfatoSetup } from "@/components/efato/choices";
import { recordOf } from "@/components/efato/history";
import { efatoHistoryStore, efatoSetupStore } from "@/components/efato/store";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { Card, FieldLabel, Row, SectionLabel } from "@/components/tester/Cards";
import { Segmented } from "@/components/tester/Segmented";
import Sheet from "@/components/tester/Sheet";
import { Footer, PillButton } from "@/components/ui/Ink";
import { efatoNotes, efatoSteps, type EfatoStep } from "@/data/efato";
import { TAKEOFF } from "@/sim/efato/technique";
import { WHEN } from "@/sim/efato/plan";

const COACH = ["COACHED", "CHECK"] as const;

// The engine failure after take-off, a modal sheet from Train (23 Dec 2026,
// the user: "an interactive and dynamic Hands on Game to practice EFATO"):
// what to practise, Take off (app/efatoflight, the flight itself), the
// record so far, and under it the procedure step by step with the pages it
// comes from (data/efato.ts), for the aircraft chosen, and the controls.
export default function EfatoPage() {
  const styles = useStyles();
  const router = useRouter();
  // Home's aircraft: changed here and back, it keeps the livery it came with.
  const aircraft = useGameAircraft() ?? "A320";
  const [livery] = useState(() => gameLiveryStore.get());
  const fly = (a: GameAircraft) => setGameLivery(savedLivery(a, livery) ?? DEFAULT_GAME_LIVERY);
  const kept = efatoSetupStore.use();
  const [changed, setChanged] = useState<EfatoSetup | null>(null);
  const setup = changed ?? kept ?? SETUP_DEFAULT;
  const choose = (part: Partial<EfatoSetup>) => {
    const next = { ...setup, ...part };
    setChanged(next);
    efatoSetupStore.set(next);
  };
  const record = recordOf(efatoHistoryStore.use() ?? []);
  return (
    <View style={styles.fill}>
      <Sheet title="Engine failure" modal onClose={() => router.back()}>
        <Text style={styles.intro}>
          Fly the failure from the take-off roll through clean-up and the after take-off checklist. Then brief the diversion.
        </Text>
        {record.flown > 0 && (
          <Card>
            <Row
              first
              icon="insights"
              title={record.best === null ? `${record.flown} flown, none on your own yet` : `Best on your own: ${record.best}`}
              detail={record.last ? `Last: ${record.last.total}, ${record.last.heading.toLowerCase()} · ${record.flown} flown` : undefined}
            />
            {record.weak && <Row icon="track-changes" title={`Work on: ${record.weak}`} detail="It fell short more than once in your last flights." />}
          </Card>
        )}

        <FieldLabel>Aircraft</FieldLabel>
        <Segmented value={aircraft} options={GAME_AIRCRAFT} labelOf={(a) => a} label="Aircraft" onChange={fly} />
        <FieldLabel>The engine fails</FieldLabel>
        <Segmented value={setup.when} options={WHEN} labelOf={(w) => WHEN_LABEL[w]} label="When the engine fails" onChange={(when) => choose({ when })} />
        <Text style={styles.note}>{WHEN_NOTE[setup.when]}</Text>
        <FieldLabel>What happens to it</FieldLabel>
        <Segmented
          value={setup.what}
          options={WHATS}
          labelOf={(w) => WHAT_LABEL[w]}
          label="What happens to it"
          onChange={(what) => choose({ what })}
        />
        <Text style={styles.note}>
          {aircraft === "A350" && setup.what === "FLAMEOUT"
            ? "The engine runs down. Assess damage and consider relight at STATUS if undamaged."
            : WHAT_NOTE[setup.what]}
        </Text>
        <FieldLabel>Weather</FieldLabel>
        <Segmented value={setup.sky} options={SKIES} labelOf={(s) => SKY_LABEL[s]} label="Weather" onChange={(sky) => choose({ sky })} />
        <FieldLabel>Coach</FieldLabel>
        <Segmented
          value={setup.coached ? "COACHED" : "CHECK"}
          options={COACH}
          labelOf={(c) => (c === "COACHED" ? "Coached" : "On your own")}
          label="Coach"
          onChange={(c) => choose({ coached: c === "COACHED" })}
        />
        <Text style={styles.note}>
          {setup.coached
            ? "Fly in real time. The coach highlights the next control and explains why. Only quiet waits with AP engaged can run faster."
            : "No hints, and time never slows down. The best of these is your score."}
        </Text>

        <SectionLabel>Departure and emergency briefing</SectionLabel>
        <Card>
          <Row
            first
            icon="flight-takeoff"
            title={`CONF 2 · FLEX ${TAKEOFF.flexTempC}°C`}
            detail={`V1 ${TAKEOFF.v1Kt} · VR ${TAKEOFF.vrKt} · V2 ${TAKEOFF.v2Kt} kt. At or after V1 continue. Consider TOGA and anticipate more yaw.`}
          />
          <Row
            icon="navigation"
            title="Straight ahead on runway track"
            detail="Standard engine-out departure. Managed speed, cleared to 5,000 ft. Brief the decision point, MSA and any special turn from the actual chart. This exercise assigns no turn or holding fix."
          />
          <Row
            icon="height"
            title="EO acceleration at 1,000 ft AGL"
            detail="Climb until the engine is secured and the acceleration height is reached. Finish clean-up and establish MCT within ten minutes of brake release."
          />
        </Card>
        <SectionLabel>Step by step</SectionLabel>
        <Steps steps={efatoSteps(aircraft)} numbered />
        <SectionLabel>Worth knowing</SectionLabel>
        <Steps steps={efatoNotes(aircraft)} />
        <SectionLabel>The controls</SectionLabel>
        <Card>
          <Row
            first
            icon="swap-horiz"
            title="Rudder"
            detail="For your left thumb. Slide left or right and hold. Lift your thumb to unload toward trim. At positive climb, slide up without lifting to order gear up. Slide back down to keep steering."
          />
          <Row
            icon="tune"
            title="Rudder trim"
            detail="Over the sidestick, for your right thumb. Once gear is selected up and β centred, hold L or R toward the held pedal. Or slide up again on the rudder and hold. Release at zero load and check β."
          />
          <Row
            icon="speed"
            title="Speed knob"
            detail="Tap to pull the speed, tap again to manage it. Pulled, slide across the knob to turn it."
          />
          <Row
            icon="flight-land"
            title="Gear and flaps"
            detail="Your orders move them. The pilot monitoring's hand is on them, so watch the levers and the lights."
          />
          <Row
            icon="height"
            title={aircraft === "A350" ? "ALT" : "V/S 0"}
            detail={`${aircraft === "A350" ? "Press ALT" : "Press V/S 0"} to level off at the acceleration altitude, once the engine is secured.`}
          />
          <Row
            icon="tune"
            title={aircraft === "A350" ? "AFS control panel" : "FCU"}
            detail="After AP engagement, verify track, managed speed and altitude. Slide across a window to turn, tap to push, drag down to pull. The top button reopens the panel."
          />
          <Row
            icon="control-camera"
            title="Sidestick"
            detail="Pull back smoothly at VR while holding rudder. Keep the wings level, then follow SRS. Use small bank corrections for track."
          />
          <Row
            icon="vertical-align-bottom"
            title="Thrust levers"
            detail="Move both together until ECAM asks for one. Confirm the engine number and drag only that lever to idle."
          />
          <Row
            icon="touch-app"
            title="The flight deck"
            detail="The view turns to the control being worked, with a hand on it: the pilot monitoring's, waiting for your word on a guarded one, or yours. What has a blue ring is yours to do, on the control itself: tap it, pull it down or drag the lever. The buttons do the same."
          />
          <Row
            icon="fast-forward"
            title="4×"
            detail="Speed up quiet waits with the autopilot on. Flight returns to real time before the next action."
          />
        </Card>
        {aircraft === "A350" && (
          <Text style={styles.note}>
            A350 technique uses the same training speeds and performance as the A320 with slower responses. The ECAM is simplified and
            shares A320 indications.
          </Text>
        )}
        <Text style={styles.note}>For practice only: the aircraft&apos;s own manuals and your airline&apos;s procedures come first.</Text>
      </Sheet>
      <Footer>
        <PillButton title="Take off" onPress={() => router.push({ pathname: "/efatoflight", params: { ...paramsOf(setup), aircraft } })} />
      </Footer>
    </View>
  );
}

function Steps({ steps, numbered }: { steps: readonly EfatoStep[]; numbered?: boolean }) {
  const styles = useStyles();
  return (
    <Card>
      {steps.map((s, i) => (
        <View key={s.title} style={[styles.step, i > 0 && styles.edge]} accessible>
          {numbered && <Text style={styles.number}>{i + 1}</Text>}
          <View style={styles.fill}>
            <Text style={styles.stepTitle}>{s.title}</Text>
            <Text style={styles.stepText}>{s.text}</Text>
            <Text style={styles.ref}>{s.ref}</Text>
          </View>
        </View>
      ))}
    </Card>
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
  },
  note: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    marginHorizontal: SPACING.xs,
  },
  step: {
    flexDirection: "row",
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  edge: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  number: {
    width: 22,
    color: HOME.sky,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  stepTitle: {
    color: HOME.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
  },
  stepText: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  ref: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
}));
