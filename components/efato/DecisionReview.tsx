// The crew's decisions after the engine failure, one at a time at the foot of
// the debrief: what the flying leaves out (28 Dec 2026, the user: "Proceed
// with all the proposed improvements"). Apart from the flight's score, which
// is already kept when the debrief shows. The words are data/efato.ts's.
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";
import { lookStyles } from "@/components/ui/scheme";
import { DECISIONS_REF, efatoDecisions } from "@/data/efato";
import type { EfatoAircraft } from "@/sim/efato/technique";

export default function DecisionReview({ aircraft }: { aircraft: EfatoAircraft }) {
  const styles = useStyles();
  const decisions = useMemo(() => efatoDecisions(aircraft), [aircraft]);
  const [answers, setAnswers] = useState<readonly boolean[]>([]);
  const [at, setAt] = useState(0);
  const { title, options, right, brief } = decisions[at];
  const answered = answers.length > at;
  return (
    <>
      <Text style={styles.section}>{`Crew decisions, ${at + 1} of ${decisions.length}`}</Text>
      <View style={styles.panel}>
        <Text style={styles.title}>{title}</Text>
        {!answered &&
          options.map((o, i) => <PillButton key={o} small dark title={o} onPress={() => setAnswers([...answers, i === right])} />)}
        {answered && (
          <>
            <Text accessibilityLiveRegion="polite" style={styles.brief}>
              {`${answers[at] ? "Right" : `No: ${options[right].toLowerCase()}`}. ${brief}`}
            </Text>
            {at + 1 < decisions.length ? (
              <PillButton small dark title="Next decision" onPress={() => setAt(at + 1)} />
            ) : (
              <>
                <Text style={styles.title}>{`${answers.filter(Boolean).length} of ${decisions.length} right`}</Text>
                <Text style={styles.ref}>{DECISIONS_REF}</Text>
              </>
            )}
          </>
        )}
      </View>
    </>
  );
}

const useStyles = lookStyles(({ HOME, INK }) =>
  StyleSheet.create({
    section: {
      color: HOME.text,
      fontSize: 17,
      fontWeight: "600",
      marginTop: SPACING.xl,
      marginBottom: SPACING.sm,
    },
    panel: {
      gap: SPACING.sm,
      backgroundColor: HOME.card,
      borderRadius: INK.insetRadius,
      borderCurve: "continuous",
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
    },
    title: {
      color: HOME.text,
      fontSize: 16,
      fontWeight: "600",
    },
    brief: {
      color: HOME.text2,
      fontSize: 15,
      lineHeight: 21,
    },
    ref: {
      color: HOME.text3,
      fontSize: 13,
      lineHeight: 18,
    },
  })
);
