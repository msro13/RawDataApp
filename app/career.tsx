// The Career (13 Dec 2026, the plan's "Fun and progression" row, Phase 2),
// a modal sheet from Home's Career card: a type rating's ladder of
// landings, chapter by chapter (data/career.ts), each level with its
// stars, the shut ones dimmed with what opens them. A tap on an open level
// shows its brief under its chapter, with Fly. Eighteen levels: the app's
// sheet, not a list that recycles.
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { levelConditions, levelRoute, starText, type ChapterState, type LevelState } from "@/components/progress/career";
import { MAX_STARS } from "@/data/feel";
import { useCareer } from "@/components/progress/useProgress";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import PageHead from "@/components/PageHead";
import { PillButton } from "@/components/ui/Ink";

function LevelBrief({ s, onFly }: { s: LevelState; onFly: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const l = s.level;
  return (
    <Card style={styles.brief}>
      <Text style={styles.briefTitle}>{l.title}</Text>
      <Text style={styles.briefConditions}>{levelConditions(l)}</Text>
      <Text style={styles.briefText}>{l.brief}</Text>
      <View style={styles.thresholds}>
        {l.stars.map((t, i) => (
          <View key={t} style={styles.threshold}>
            <MaterialIcons name="star" size={16} color={i < s.stars ? HOME.text : HOME.text3} />
            <Text style={styles.thresholdText}>{t}</Text>
          </View>
        ))}
        {s.best !== null ? <Text style={styles.best}>Best {s.best}</Text> : null}
      </View>
      {l.flareCue ? <Text style={styles.note}>FLARE and RETARD are cued for you. Career landings are not ranked.</Text> : null}
      <PillButton title="Fly" onPress={onFly} small />
    </Card>
  );
}

function Chapter({ c, selected, onSelect, onFly, prevTitle }: {
  c: ChapterState;
  selected: string | null;
  onSelect: (id: string) => void;
  onFly: (s: LevelState) => void;
  prevTitle: string | null;
}) {
  const { HOME } = useLook();
  const styles = useStyles();
  const chosen = c.levels.find((s) => s.level.id === selected) ?? null;
  return (
    <View style={styles.chapter}>
      <View style={styles.chapterHead}>
        <SectionLabel>{c.chapter.title}</SectionLabel>
        <Text style={styles.chapterStars}>
          {c.stars}/{c.max} ★
        </Text>
      </View>
      <Text style={styles.blurb}>
        {c.open || !prevTitle ? c.chapter.blurb : `Opens with ${c.chapter.gate} stars in ${prevTitle}.`}
      </Text>
      <Card style={!c.open && styles.shut}>
        {c.levels.map((s, i) => (
          <Row
            key={s.level.id}
            first={i === 0}
            icon={!s.open ? "lock" : s.level.drill ? "warning-amber" : s.stars === MAX_STARS ? "verified" : "flight-land"}
            tint={s.open && s.stars === 0 ? HOME.sky : HOME.text}
            title={s.level.title}
            detail={levelConditions(s.level)}
            value={s.open ? starText(s.stars) : undefined}
            onPress={s.open ? () => onSelect(s.level.id) : undefined}
          />
        ))}
      </Card>
      {chosen && chosen.open ? <LevelBrief s={chosen} onFly={() => onFly(chosen)} /> : null}
    </View>
  );
}

export default function CareerScreen() {
  const styles = useStyles();
  const router = useRouter();
  const career = useCareer();
  const [selected, setSelected] = useState<string | null>(career.next?.level.id ?? null);
  const fly = (s: LevelState) => router.push(levelRoute(s.level));
  return (
    <View style={styles.fill}>
      <PageHead title="Career" />
      <Sheet title="Career" modal onClose={() => router.back()}>
        <Text style={styles.lead}>
          From base training to the left seat. {career.stars} of {career.max} stars.
        </Text>
        {career.chapters.map((c, i) => (
          <Chapter
            key={c.chapter.id}
            c={c}
            selected={selected}
            onSelect={(id) => setSelected((was) => (was === id ? null : id))}
            onFly={fly}
            prevTitle={i > 0 ? career.chapters[i - 1].chapter.title : null}
          />
        ))}
      </Sheet>
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  lead: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 21,
  },
  chapter: {
    gap: SPACING.sm,
  },
  chapterHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  chapterStars: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  blurb: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    marginTop: -SPACING.xs,
  },
  shut: {
    opacity: 0.45,
  },
  brief: {
    padding: INK.margin,
    gap: SPACING.sm,
  },
  briefTitle: {
    color: HOME.text,
    fontSize: 20,
    fontWeight: "700",
  },
  briefConditions: {
    color: HOME.text2,
    fontSize: 14,
    fontWeight: "600",
  },
  briefText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 21,
  },
  thresholds: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  threshold: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  thresholdText: {
    color: HOME.text2,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
  best: {
    color: HOME.text2,
    fontSize: 14,
    marginLeft: "auto",
  },
  note: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
  },
}));
