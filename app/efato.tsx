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
          Fly the take-off, lose an engine, and take it to green dot: rudder, trim, thrust levers, crew and ECAM, scored against the FCOM and the FCTM.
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
        <Segmented value={setup.what} options={WHATS} labelOf={(w) => WHAT_LABEL[w]} label="What happens to it" onChange={(what) => choose({ what })} />
        <Text style={styles.note}>{WHAT_NOTE[setup.what]}</Text>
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
            ? "The view goes to the next thing to press or move, and the coach says why. Time slows down while you read."
            : "No hints, and time never slows down. The best of these is your score."}
        </Text>

        <SectionLabel>Step by step</SectionLabel>
        <Steps steps={efatoSteps(aircraft)} numbered />
        <SectionLabel>Worth knowing</SectionLabel>
        <Steps steps={efatoNotes(aircraft)} />
        <SectionLabel>The controls</SectionLabel>
        <Card>
          <Row first icon="swap-horiz" title="Rudder" detail="Your left thumb, on the slide along the foot of the screen. In the air it stays where you leave it." />
          <Row icon="tune" title="Rudder trim" detail="Hold L or R until the blue mark is under the rudder: from there your feet carry nothing." />
          <Row icon="control-camera" title="Sidestick" detail="Your right thumb. Let go and the aircraft holds what it has." />
          <Row icon="vertical-align-bottom" title="Thrust levers" detail="They move together, until the ECAM asks for one: then each moves on its own, and the right one is up to you." />
          <Row
            icon="touch-app"
            title="The flight deck"
            detail="The view turns to the control being worked, with a hand on it: the pilot monitoring's, waiting for your word on a guarded one, or yours. What has a blue ring is yours to do, on the control itself: tap it, pull it down or drag the lever. The buttons do the same."
          />
          <Row icon="fast-forward" title="4×" detail="The waits run four times as fast: the 30 seconds for a relight, the climb, the acceleration. They stop short of the next thing to do." />
        </Card>
        {aircraft === "A350" && (
          <Text style={styles.note}>
            The A350 is flown with its own technique and words, on the A320&apos;s flight model and with the A320&apos;s ECAM lines.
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
