// The Feedback tab's form: a few quick taps (stars, chips) and two short
// texts, then Send, which opens Mail with everything filled in (the share
// sheet where there is no Mail). What was sent is kept on the device for
// the database to come. The quiz questions the tester flagged as possibly
// incorrect (components/tasksharing/flags.ts) are listed above Send and go
// with it, then are cleared; with some waiting, Send needs no answers.
import React, { useState } from "react";
import { Linking, Platform, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import Constants from "expo-constants";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, INK, SPACING } from "@/components/flightgame/theme";
import { createStore } from "@/components/storage/store";
import { flagsStore } from "@/components/tasksharing/stores";
import { Card, FieldLabel, SectionLabel } from "@/components/tester/Cards";
import { seatLine } from "@/components/tester/profile";
import { useTesterProfile } from "@/components/tester/store";
import { PillButton, TextLink } from "@/components/ui/Ink";

import {
  AREAS,
  EMPTY_FEEDBACK,
  FEATURES,
  FEEDBACK_EMAIL,
  feedbackEmail,
  hasAnswers,
  mailtoUrl,
  parseSent,
  RECOMMEND,
  serializeSent,
  USAGE,
  type Feedback,
  type Option,
  type SentFeedback,
} from "./questions";

const sentStore = createStore<SentFeedback[]>("feedback-sent.json", parseSent, [], serializeSent);

// The web's switch has a teal thumb of its own.
const WEB_THUMB = Platform.OS === "web" ? { activeThumbColor: HOME.text, thumbColor: HOME.text } : null;

export default function FeedbackForm() {
  const profile = useTesterProfile();
  const sent = sentStore.use() ?? [];
  const flags = flagsStore.use() ?? [];
  const [f, setF] = useState<Feedback>(EMPTY_FEEDBACK);
  const canSend = hasAnswers(f) || flags.length > 0;
  const [justSent, setJustSent] = useState(false);
  const set = (patch: Partial<Feedback>) => setF((x) => ({ ...x, ...patch }));
  const toggle = (key: "improve" | "features", id: string) =>
    setF((x) => ({ ...x, [key]: x[key].includes(id) ? x[key].filter((v) => v !== id) : [...x[key], id] }));

  const send = async () => {
    const { subject, body } = feedbackEmail(
      f,
      {
      username: profile?.username ?? "tester",
      seat: (profile && seatLine(profile)) ?? "–",
      appVersion: Constants.expoConfig?.version ?? "?",
      platform: `${Platform.OS} ${Platform.Version ?? ""}`.trim(),
      date: new Date(),
      },
      flags
    );
    try {
      await Linking.openURL(mailtoUrl(FEEDBACK_EMAIL, subject, body));
    } catch {
      // No Mail: the share sheet, with the address in the text.
      await Share.share({ title: subject, message: `To: ${FEEDBACK_EMAIL}\n${subject}\n\n${body}` }).catch(() => {});
    }
    sentStore.set([...sentStore.get(), { at: new Date().toISOString(), feedback: f, ...(flags.length > 0 ? { flags } : {}) }]);
    flagsStore.set([]);
    setF(EMPTY_FEEDBACK);
    setJustSent(true);
  };

  if (justSent) {
    return (
      <Card style={styles.thanks}>
        <MaterialIcons name="check-circle" size={48} color={HOME.green} />
        <Text style={styles.thanksTitle}>Thank you</Text>
        <Text style={styles.thanksText}>
          Your answers are in Mail, ready to send. Every one is read, and they decide what comes next.
        </Text>
        <TextLink title="Write another" onPress={() => setJustSent(false)} />
      </Card>
    );
  }

  return (
    <View style={styles.form}>
      <Text style={styles.intro}>
        You are flying an early version. Tell us what works, what does not, and what you want next: it shapes the app.
        {sent.length > 0 ? ` You have sent ${sent.length} so far, thank you.` : ""}
      </Text>

      <FieldLabel>How useful is it for your training?</FieldLabel>
      <Card style={styles.pad}>
        <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="How useful, 1 to 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => set({ rating: f.rating === n ? null : n })}
              hitSlop={6}
              accessibilityRole="radio"
              accessibilityLabel={`${n} of 5`}
              accessibilityState={{ checked: f.rating === n }}
            >
              <MaterialIcons name={f.rating !== null && n <= f.rating ? "star" : "star-border"} size={40} color={f.rating === null || n <= f.rating ? HOME.sky : HOME.text3} />
            </Pressable>
          ))}
        </View>
      </Card>

      <FieldLabel>What should we improve first?</FieldLabel>
      <Chips options={AREAS} selected={f.improve} onToggle={(id) => toggle("improve", id)} />

      <FieldLabel>What should we add next?</FieldLabel>
      <Chips options={FEATURES} selected={f.features} onToggle={(id) => toggle("features", id)} />

      <FieldLabel>What would you change in the screens?</FieldLabel>
      <TextInput
        value={f.screens}
        onChangeText={(screens) => set({ screens })}
        placeholder="A button you missed, something hard to read, a layout…"
        placeholderTextColor={HOME.text3}
        multiline
        maxLength={2000}
        style={styles.text}
        accessibilityLabel="What would you change in the screens"
      />

      <FieldLabel>How do you use it?</FieldLabel>
      <Chips options={USAGE} selected={f.usage ? [f.usage] : []} onToggle={(id) => set({ usage: f.usage === id ? null : id })} />

      <FieldLabel>Would you recommend it to a colleague?</FieldLabel>
      <Chips options={RECOMMEND} selected={f.recommend ? [f.recommend] : []} onToggle={(id) => set({ recommend: f.recommend === id ? null : id })} />

      <FieldLabel>What would you share with a colleague?</FieldLabel>
      <TextInput value={f.share ?? ""} onChangeText={(share) => set({ share })} style={styles.text}
        placeholder="A challenge, a replay, a particular exercise…" placeholderTextColor={HOME.text3}
        accessibilityLabel="What would you share with a colleague?" multiline maxLength={1000} />
      <FieldLabel>Anything else?</FieldLabel>
      <TextInput
        value={f.other}
        onChangeText={(other) => set({ other })}
        placeholder="Bugs, ideas, what you liked…"
        placeholderTextColor={HOME.text3}
        multiline
        maxLength={4000}
        style={styles.text}
        accessibilityLabel="Anything else"
      />

      {flags.length > 0 ? (
        <>
          <SectionLabel>Quiz questions you flagged</SectionLabel>
          <Card>
            {flags.map((fl, i) => (
              <View key={fl.id} style={[styles.flag, i > 0 && styles.flagSeparator]}>
                <View style={styles.flagText}>
                  <Text style={styles.flagAction}>
                    {fl.action}
                    {fl.value ? <Text style={styles.flagValue}>{`  ${fl.value}`}</Text> : null}
                  </Text>
                  <Text style={styles.flagMeta}>
                    {fl.phase} · the app says {fl.answer}
                  </Text>
                  {fl.note ? <Text style={styles.flagNote}>{`“${fl.note}”`}</Text> : null}
                </View>
                <Pressable
                  onPress={() => flagsStore.set(flags.filter((x) => x.id !== fl.id))}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove the flag on ${fl.action}`}
                  style={styles.flagRemove}
                >
                  <MaterialIcons name="close" size={18} color={HOME.text2} />
                </Pressable>
              </View>
            ))}
          </Card>
          <Text style={styles.small}>They go with this feedback, with your notes.</Text>
        </>
      ) : null}

      <Card style={[styles.pad, styles.contact]}>
        <Text style={styles.contactText}>You may write back to me about this</Text>
        <Switch value={f.contact} onValueChange={(contact) => set({ contact })} trackColor={{ true: HOME.green }} {...WEB_THUMB} />
      </Card>

      <PillButton title="Send feedback" onPress={send} disabled={!canSend} style={styles.send} />
      <Text style={styles.small}>Opens Mail with your answers, your username and the app version; nothing is sent until you tap Send there.</Text>
    </View>
  );
}

function Chips({ options, selected, onToggle }: { options: Option[]; selected: string[]; onToggle: (id: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <Pressable
            key={o.id}
            onPress={() => onToggle(o.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && !on && styles.chipPressed]}
          >
            {on ? <MaterialIcons name="check" size={16} color={HOME.onAccent} /> : null}
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: SPACING.md,
  },
  intro: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginTop: -SPACING.sm,
  },
  pad: {
    padding: 20,
  },
  stars: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 40,
    paddingHorizontal: SPACING.lg,
    borderRadius: 20,
    backgroundColor: HOME.field,
  },
  chipOn: {
    backgroundColor: HOME.accent,
  },
  chipPressed: {
    backgroundColor: INK.raisedPressed,
  },
  chipText: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "500",
  },
  chipTextOn: {
    color: HOME.onAccent,
    fontWeight: "600",
  },
  text: {
    minHeight: 96,
    padding: 20,
    paddingTop: SPACING.lg,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
    color: HOME.text,
    fontSize: 17,
    lineHeight: 22,
    textAlignVertical: "top",
  },
  flag: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  flagSeparator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
  },
  flagText: {
    flex: 1,
    gap: 2,
  },
  flagAction: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  flagValue: {
    color: HOME.text2,
    fontWeight: "500",
  },
  flagMeta: {
    color: HOME.text2,
    fontSize: 15,
  },
  flagNote: {
    color: HOME.text2,
    fontSize: 15,
    fontStyle: "italic",
  },
  flagRemove: {
    minWidth: 28,
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  contact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  contactText: {
    flex: 1,
    color: HOME.text,
    fontSize: 17,
  },
  send: {
    marginTop: SPACING.sm,
  },
  small: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  thanks: {
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.xl,
  },
  thanksTitle: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  thanksText: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    textAlign: "center",
  },
});
