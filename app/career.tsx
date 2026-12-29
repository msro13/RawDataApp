// The Career (13 Dec 2026, the plan's "Fun and progression" row, Phase 2),
// a modal sheet from Home's Career card: a type rating's ladder of
// landings, chapter by chapter (data/career.ts), each level with its
// stars, the shut ones dimmed with what opens them. A tap on an open level
// opens its brief under it, in the same card, with Fly. Eighteen levels: the
// app's sheet, not a list that recycles.
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { levelConditions, levelRoute, starText, type ChapterState, type LevelState } from "@/components/progress/career";
import { MAX_STARS } from "@/data/feel";
import { useCareer } from "@/components/progress/useProgress";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import PageHead from "@/components/PageHead";
import { ACTIVITIES } from "@/components/ui/activities";
import Glyph from "@/components/ui/Glyph";
import { PillButton } from "@/components/ui/Ink";

function LevelBrief({ s, onFly }: { s: LevelState; onFly: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const l = s.level;
  return (
    <View style={styles.brief}>
      <Text style={styles.briefText}>{l.brief}</Text>
      <View style={styles.thresholds} accessible accessibilityLabel={`Stars at ${l.stars.join(", ")} points${s.best !== null ? `. Your best ${s.best}` : ""}`}>
        {l.stars.map((t, i) => (
          <View key={t} style={styles.threshold}>
            <Glyph name="star" size={15} color={i < s.stars ? HOME.gold : HOME.text3} />
            <Text style={styles.thresholdText}>{t}</Text>
          </View>
        ))}
        {s.best !== null ? <Text style={styles.best}>Best {s.best}</Text> : null}
      </View>
      {l.flareCue ? <Text style={styles.note}>FLARE and RETARD are cued for you. Career landings are not ranked.</Text> : null}
      <PillButton title="Fly" onPress={onFly} small />
    </View>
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
  const hue = ACTIVITIES.career.hue;
  return (
    <View style={styles.chapter}>
      <SectionLabel
        detail={c.open || !prevTitle ? c.chapter.blurb : `Opens with ${c.chapter.gate} stars in ${prevTitle}.`}
        right={
          <View style={styles.chapterStars} accessible accessibilityLabel={`${c.stars} of ${c.max} stars`}>
            <Glyph name="star" size={15} color={c.stars > 0 ? HOME.gold : HOME.text3} />
            <Text style={styles.chapterCount}>
              {c.stars}/{c.max}
            </Text>
          </View>
        }
      >
        {c.chapter.title}
      </SectionLabel>
      <Card style={!c.open && styles.shut}>
        {c.levels.map((s, i) => {
          const on = s.open && s.level.id === selected;
          return (
            <View key={s.level.id}>
              <Row
                first={i === 0}
                icon={!s.open ? "lock" : s.level.drill ? "warning-amber" : s.stars === MAX_STARS ? "verified" : "flight-land"}
                hue={!s.open ? undefined : s.level.drill ? "red" : hue}
                title={s.level.title}
                detail={levelConditions(s.level)}
                value={s.open ? starText(s.stars) : undefined}
                right={s.open ? <Glyph name={on ? "expand-less" : "expand-more"} size={22} color={HOME.text3} /> : undefined}
                onPress={s.open ? () => onSelect(s.level.id) : undefined}
              />
              {on ? <LevelBrief s={s} onFly={() => onFly(s)} /> : null}
            </View>
          );
        })}
      </Card>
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
      <Sheet
        title={ACTIVITIES.career.title}
        intro={`From base training to the left seat. ${career.stars} of ${career.max} stars.`}
        modal
        onClose={() => router.back()}
      >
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

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  chapter: {
    gap: SPACING.md,
  },
  chapterStars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingBottom: 2,
  },
  chapterCount: {
    color: HOME.text2,
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  shut: {
    opacity: 0.45,
  },
  // Under the level's words, past its icon.
  brief: {
    paddingLeft: SPACING.lg + 32 + SPACING.md + 2,
    paddingRight: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  briefText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 21,
  },
  thresholds: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: SPACING.sm,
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
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
  },
}));
