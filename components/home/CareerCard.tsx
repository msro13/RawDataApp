// Home's Career card (13 Dec 2026, the plan's "Fun and progression" row,
// Phase 2), under the Challenge's: the next level of the type rating's
// ladder (data/career.ts), its conditions and its stars, flown in one tap by
// Continue; Levels opens the ladder (app/career.tsx). Under them the
// chapter's levels as steps, each with its stars, the next ringed in the
// app's blue, the shut ones locked. A plain card in the
// app's black and white: the sunset is the Challenge's alone (theme.ts's
// rule over INK). `fill`: beside the Challenge on an iPad (columns.ts), as
// tall as it, its button at its foot.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { chapterOf, levelConditions, starText, type CareerProgress, type LevelState } from "@/components/progress/career";
import { PillButton, TextLink } from "@/components/ui/Ink";

export default function CareerCard({
  career,
  onContinue,
  onLevels,
  fill = false,
}: {
  career: CareerProgress;
  onContinue: () => void;
  onLevels: () => void;
  fill?: boolean;
}) {
  const { INK } = useLook();
  const styles = useStyles();
  const next = career.next;
  const fresh = career.stars === 0;
  const chapter = next ? career.chapters.find((c) => c.chapter.id === next.level.chapter) : null;
  return (
    <View style={[styles.card, fill && styles.fill]}>
      <View style={styles.head}>
        <Text style={styles.kicker}>{next ? `Career · ${chapterOf(next.level).title}` : "Career"}</Text>
        <TextLink
          title={`${career.stars}/${career.max} ★`}
          accessibilityLabel={`Levels: ${career.stars} of ${career.max} stars`}
          icon="chevron-right"
          tint={INK.sky}
          text="subheadline"
          strong
          onPress={onLevels}
          style={styles.levels}
        />
      </View>
      {next ? (
        <>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {next.level.title}
          </Text>
          <Text style={styles.detail} numberOfLines={2}>
            {fresh ? "From cadet to captain: a type rating, one landing at a time." : levelConditions(next.level)}
          </Text>
          {chapter ? <Steps levels={chapter.levels} next={next.level.id} /> : null}
          {fill ? <Text style={styles.brief}>{next.level.brief}</Text> : null}
        </>
      ) : (
        <>
          <Text style={styles.title}>Signed off</Text>
          <Text style={styles.detail}>Every level, every star. Fly any again from Levels.</Text>
        </>
      )}
      <View style={[styles.buttons, fill && styles.foot]}>
        {next ? (
          <PillButton dark title={fresh ? "Start" : "Continue"} onPress={onContinue} />
        ) : (
          <PillButton dark title="Levels" onPress={onLevels} />
        )}
      </View>
    </View>
  );
}

// The chapter's levels in a row: stars won, the next ringed, shut ones locked.
function Steps({ levels, next }: { levels: LevelState[]; next: string }) {
  const { INK } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.steps} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {levels.map((l) => {
        const here = l.level.id === next;
        return (
          <View key={l.level.id} style={[styles.step, here && styles.stepHere, !l.open && styles.stepShut]}>
            {l.open ? (
              <Text style={[styles.stepStars, l.stars === 0 && styles.stepNone]}>{starText(l.stars)}</Text>
            ) : (
              <MaterialIcons name="lock" size={14} color={INK.text3} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = lookStyles(({ HOME_SHEET, INK }) => StyleSheet.create({
  // As tall as its words on the card's first line; touched beyond them.
  levels: {
    minHeight: 44,
    marginVertical: -12,
  },
  card: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    padding: SPACING.lg + 4,
    gap: 4,
    backgroundColor: HOME_SHEET.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: HOME_SHEET.cardEdge,
  },
  fill: {
    flex: 1,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
  },
  kicker: {
    flexShrink: 1,
    color: INK.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  title: {
    color: INK.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  detail: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  // Beside the Challenge, in the height its card leaves: the captain's brief.
  brief: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 21,
    marginTop: SPACING.md,
  },
  steps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  step: {
    flexGrow: 1,
    minWidth: 52,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: INK.raised,
  },
  stepHere: {
    borderColor: INK.sky,
  },
  stepShut: {
    backgroundColor: INK.card,
    borderColor: INK.edge,
  },
  stepStars: {
    color: INK.text,
    fontSize: 12,
    letterSpacing: 1,
  },
  stepNone: {
    color: INK.text3,
  },
  buttons: {
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  foot: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
}));
