import React, { useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { AI_PROVIDERS, CONSENT_COPY, voiceAllowed } from "@/components/interview/consent";
import { consentStore, setInterviewConsent, setVoiceConsent } from "@/components/interview/consentStore";
import { interviewById } from "@/components/interview/historyStore";
import { isLive } from "@/components/interview/interview";
import Glyph from "@/components/ui/Glyph";
import { Footer, InkScreen, PillButton, RoundButton, TextLink } from "@/components/ui/Ink";
import Toggle from "@/components/ui/Toggle";
import { useHydrated } from "@/components/ui/useHydrated";

// The pilot's permission before the interview sends anything to an outside
// AI (13 Dec 2026, App Store guideline 5.1.2(i); consent.ts): who gets what,
// what is not shared, the voice as a choice of its own, where to change it.
// From the interview's Start or Carry on (`id`: the interview to open once
// agreed) and from Settings (no id: back to Settings). Not now sends nothing.
export default function InterviewConsent() {
  const { INK } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const hydrated = useHydrated(); // the list has icons: see useHydrated
  const { id, demo } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const [live] = useState(() => {
    const entry = interviewById(id);
    return entry !== null && isLive(entry);
  });
  const [voice, setVoice] = useState(() => voiceAllowed(consentStore.get()));

  const agree = () => {
    setInterviewConsent(true);
    setVoiceConsent(voice);
    if (id) router.replace({ pathname: live ? "/interview/live" : "/interview/chat", params: { id, ...(demo ? { demo } : {}) } });
    else router.back();
  };

  return (
    <InkScreen right={<RoundButton glass icon="close" label={CONSENT_COPY.decline} size={44} onPress={() => router.back()} />}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <Text style={styles.headline} accessibilityRole="header">
          {CONSENT_COPY.title}
        </Text>
        <Text style={styles.lead}>{CONSENT_COPY.lead}</Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>{`Shared with ${AI_PROVIDERS.interview.name} (${AI_PROVIDERS.interview.product})`}</Text>
          {CONSENT_COPY.shared.map((line) => (
            <View key={line} style={styles.item}>
              {hydrated ? <Glyph name="check" size={18} color={INK.button} /> : <View style={styles.icon} />}
              <Text style={styles.itemText}>{line}</Text>
            </View>
          ))}
          <View style={styles.item}>
            {hydrated ? <Glyph name="block" size={18} color={INK.text2} /> : <View style={styles.icon} />}
            <Text style={[styles.itemText, styles.dim]}>{CONSENT_COPY.notShared}</Text>
          </View>
          <View style={styles.rule} />
          <Text style={styles.detail}>{CONSENT_COPY.where}</Text>
          <TextLink title={`${AI_PROVIDERS.interview.name}'s privacy policy`} onPress={() => void Linking.openURL(AI_PROVIDERS.interview.policy)} />
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <Text style={[styles.fieldLabel, styles.flex]}>{CONSENT_COPY.voiceTitle}</Text>
            <Toggle value={voice} onChange={setVoice} label={`${CONSENT_COPY.voiceTitle}, with ${AI_PROVIDERS.voice.name}`} />
          </View>
          <Text style={styles.detail}>{CONSENT_COPY.voiceDetail}</Text>
          {live ? <Text style={styles.detail}>{CONSENT_COPY.voiceLive}</Text> : null}
          <TextLink title={`${AI_PROVIDERS.voice.name}'s privacy policy`} onPress={() => void Linking.openURL(AI_PROVIDERS.voice.policy)} />
        </View>

        <Text style={styles.note}>{`The AI can be wrong: check what matters against your OM-A and FCOM. ${CONSENT_COPY.revoke}`}</Text>
      </ScrollView>

      <Footer>
        <PillButton title={CONSENT_COPY.agree} onPress={agree} />
        <TextLink title={CONSENT_COPY.decline} onPress={() => router.back()} />
      </Footer>
    </InkScreen>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: INK.margin,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    gap: SPACING.lg,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  headline: {
    color: INK.text,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  lead: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 23,
  },
  card: {
    padding: SPACING.lg,
    gap: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  fieldLabel: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
  },
  icon: {
    width: 18,
  },
  itemText: {
    flex: 1,
    color: INK.text,
    fontSize: 15,
    lineHeight: 20,
  },
  dim: {
    color: INK.text2,
  },
  detail: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK.edge,
    marginVertical: SPACING.xs,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  note: {
    color: INK.text2,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.lg,
  },
}));
