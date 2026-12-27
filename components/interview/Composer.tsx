// The interview's reply bar (13 Dec 2026, the user's screenshot of a chat
// app's composer): one dark pill over the keyboard, + on the left (hear the
// question again, clear the answer), the field, the microphone, and a round
// button on the right: blue with a waveform to speak the answer while the
// field is empty, white with an arrow to send once it has words. Speaking
// (useDictation.ts) puts the words in the field as they are said; the
// microphone, now a stop button ringed by the voice's level, stops it, and
// the arrow sends what was heard. Where the phone cannot listen on the
// device (the web, Android, a build before it), the bar has no microphone
// and the right button is the arrow alone.
import React, { useState } from "react";
import { Animated, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { alpha, SPACING } from "@/components/flightgame/theme";
import { lookStyles, useColorScheme, useLook } from "@/components/ui/scheme";
import { RoundButton } from "@/components/ui/Ink";

import MoreMenu from "./MoreMenu";
import type { Dictation } from "./useDictation";

// The web's text area starts two rows high and keeps its height; the app's
// field starts at one row and grows with the words by itself.
const WEB = Platform.OS === "web";
const WEB_ONE_ROW = WEB ? ({ rows: 1 } as object) : {};
const BUTTON = 40;

export type ComposerProps = {
  draft: string;
  onChangeDraft: (text: string) => void;
  // Not the pilot's turn: the fleet manager is speaking.
  waiting: boolean;
  waitingLabel: string;
  maxLength: number;
  canSend: boolean;
  busy: boolean;
  onSend: () => void;
  dictation: Dictation;
  // The fleet manager's last message read aloud again, where it can be.
  onHear?: () => void;
  // Under the bar: the characters left, the answers left today.
  hint?: React.ReactNode;
};

export default function Composer({ draft, onChangeDraft, waiting, waitingLabel, maxLength, canSend, busy, onSend, dictation, onHear, hint }: ComposerProps) {
  const { INK } = useLook();
  const scheme = useColorScheme();
  const styles = useStyles();
  const [menu, setMenu] = useState(false);
  const [webHeight, setWebHeight] = useState<number | null>(null);
  const listening = dictation.phase !== "off";
  const empty = draft.trim().length === 0;
  const speakFirst = dictation.available && empty && !listening && !busy;
  const toggleMic = () => {
    setMenu(false);
    if (listening) return void dictation.finish();
    // Speaking, not typing: the keyboard goes, the conversation shows.
    Keyboard.dismiss();
    dictation.start(draft);
  };
  const ring = dictation.level.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] });

  return (
    <View style={styles.composer}>
      {dictation.problem ? (
        <Pressable onPress={dictation.dismissProblem} accessibilityRole="button" accessibilityHint="Hides this message" style={styles.problem}>
          <Text style={styles.problemText} accessibilityLiveRegion="polite">
            {dictation.problem}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.bar}>
        <MoreMenu
          size={BUTTON}
          open={menu}
          onOpen={setMenu}
          items={[
            ...(onHear ? [{ icon: "speaker.wave.2" as const, label: "Hear the question again", onPress: onHear }] : []),
            { icon: "trash", label: "Clear my answer", disabled: empty || listening, onPress: () => onChangeDraft("") },
          ]}
        />

        <TextInput
          value={draft}
          onChangeText={onChangeDraft}
          editable={!listening}
          multiline
          placeholder={waiting ? waitingLabel : listening ? "Listening…" : "Your answer"}
          placeholderTextColor={INK.text3}
          selectionColor={INK.sky}
          cursorColor={INK.sky}
          keyboardAppearance={scheme}
          style={[styles.field, WEB && webHeight !== null && { height: Math.min(160, Math.max(BUTTON, webHeight)) }]}
          onContentSizeChange={WEB ? (e) => setWebHeight(e.nativeEvent.contentSize.height) : undefined}
          autoCapitalize="sentences"
          autoCorrect
          spellCheck
          maxLength={maxLength}
          accessibilityLabel="Your answer"
          textAlignVertical="center"
          onFocus={() => setMenu(false)}
          {...WEB_ONE_ROW}
        />

        {dictation.available ? (
          <View style={styles.icon}>
            {listening ? <Animated.View style={[styles.ring, { transform: [{ scale: ring }] }]} /> : null}
            {listening ? (
              <RoundButton icon="stop" label="Stop listening" onPress={toggleMic} size={BUTTON - 6} iconSize={14} fill={INK.button} tint={INK.onButton} busy={dictation.phase === "starting"} />
            ) : (
              <RoundButton icon="mic-none" label="Speak your answer" onPress={toggleMic} size={BUTTON} iconSize={22} bare />
            )}
          </View>
        ) : null}

        {speakFirst ? (
          <RoundButton icon="graphic-eq" label="Speak your answer" onPress={toggleMic} size={BUTTON} iconSize={20} fill={INK.voice} tint={INK.onVoice} style={styles.round} />
        ) : (
          <RoundButton icon="arrow-upward" label="Send the answer" onPress={onSend} disabled={!canSend} size={BUTTON} iconSize={20} fill={INK.button} tint={INK.onButton} busy={busy} style={styles.round} />
        )}
      </View>
      {hint}
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  composer: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
    backgroundColor: INK.bg,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    minHeight: 56,
    padding: 8,
    borderRadius: 28,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.glassEdge,
    backgroundColor: INK.card,
  },
  icon: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  field: {
    flex: 1,
    minHeight: BUTTON,
    maxHeight: 160,
    paddingHorizontal: SPACING.xs,
    paddingTop: 9,
    paddingBottom: 9,
    color: INK.text,
    fontSize: 17,
    lineHeight: 22,
  },
  round: {
    marginLeft: SPACING.xs,
  },
  ring: {
    position: "absolute",
    width: BUTTON - 6,
    height: BUTTON - 6,
    borderRadius: (BUTTON - 6) / 2,
    backgroundColor: alpha(INK.text, 0.22),
  },
  problem: {
    paddingHorizontal: SPACING.lg,
  },
  problemText: {
    color: INK.text2,
    fontSize: 14,
    lineHeight: 19,
  },
}));
