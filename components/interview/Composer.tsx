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
import { ActivityIndicator, Animated, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { INK, SPACING } from "@/components/flightgame/theme";
import { IconSymbol } from "@/components/ui/IconSymbol";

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
      {menu ? (
        <View style={styles.menu} accessibilityRole="menu">
          {onHear ? (
            <MenuItem
              icon="speaker.wave.2"
              label="Hear the question again"
              onPress={() => {
                setMenu(false);
                onHear();
              }}
            />
          ) : null}
          <MenuItem
            icon="trash"
            label="Clear my answer"
            disabled={empty || listening}
            onPress={() => {
              setMenu(false);
              onChangeDraft("");
            }}
          />
        </View>
      ) : null}
      {dictation.problem ? (
        <Pressable onPress={dictation.dismissProblem} accessibilityRole="button" accessibilityHint="Hides this message" style={styles.problem}>
          <Text style={styles.problemText} accessibilityLiveRegion="polite">
            {dictation.problem}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.bar}>
        <Pressable
          onPress={() => setMenu((m) => !m)}
          accessibilityRole="button"
          accessibilityLabel={menu ? "Close the menu" : "More"}
          accessibilityState={{ expanded: menu }}
          hitSlop={6}
          style={({ pressed }) => [styles.icon, pressed && styles.iconPressed]}>
          <IconSymbol name={menu ? "xmark" : "plus"} size={24} color={INK.text} weight="regular" />
        </Pressable>

        <TextInput
          value={draft}
          onChangeText={onChangeDraft}
          editable={!listening}
          multiline
          placeholder={waiting ? waitingLabel : listening ? "Listening…" : "Your answer"}
          placeholderTextColor={INK.text3}
          selectionColor={INK.sky}
          cursorColor={INK.sky}
          keyboardAppearance="dark"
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
          <Pressable
            onPress={toggleMic}
            accessibilityRole="button"
            accessibilityLabel={listening ? "Stop listening" : "Speak your answer"}
            accessibilityHint={listening ? undefined : "Your words go into the answer as you speak, on this iPhone"}
            hitSlop={6}
            style={({ pressed }) => [styles.icon, pressed && !listening && styles.iconPressed]}>
            {listening ? (
              <>
                <Animated.View style={[styles.ring, { transform: [{ scale: ring }] }]} />
                <View style={styles.stop}>
                  {dictation.phase === "starting" ? (
                    <ActivityIndicator size="small" color={INK.onButton} />
                  ) : (
                    <IconSymbol name="stop.fill" size={14} color={INK.onButton} weight="bold" />
                  )}
                </View>
              </>
            ) : (
              <IconSymbol name="mic" size={24} color={INK.text} weight="regular" />
            )}
          </Pressable>
        ) : null}

        {speakFirst ? (
          <Pressable
            onPress={toggleMic}
            accessibilityRole="button"
            accessibilityLabel="Speak your answer"
            hitSlop={6}
            style={({ pressed }) => [styles.round, styles.voice, pressed && styles.voicePressed]}>
            <IconSymbol name="waveform" size={22} color={INK.text} weight="semibold" />
          </Pressable>
        ) : (
          <Pressable
            onPress={onSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Send the answer"
            accessibilityState={{ disabled: !canSend }}
            hitSlop={6}
            style={({ pressed }) => [styles.round, styles.send, !canSend && styles.sendOff, pressed && { backgroundColor: INK.buttonPressed }]}>
            {busy ? <ActivityIndicator color={INK.onButton} /> : <IconSymbol name="arrow.up" size={20} color={INK.onButton} weight="bold" />}
          </Pressable>
        )}
      </View>
      {hint}
    </View>
  );
}

function MenuItem({ icon, label, onPress, disabled }: { icon: "speaker.wave.2" | "trash"; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="menuitem"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: INK.raised }, disabled && styles.itemOff]}>
      <IconSymbol name={icon} size={20} color={INK.text} />
      <Text style={styles.itemText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  iconPressed: {
    backgroundColor: INK.raised,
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
  ring: {
    position: "absolute",
    width: BUTTON - 6,
    height: BUTTON - 6,
    borderRadius: (BUTTON - 6) / 2,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  stop: {
    width: BUTTON - 6,
    height: BUTTON - 6,
    borderRadius: (BUTTON - 6) / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.button,
  },
  round: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    marginLeft: SPACING.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  voice: {
    backgroundColor: INK.voice,
  },
  voicePressed: {
    backgroundColor: INK.voicePressed,
  },
  send: {
    backgroundColor: INK.button,
  },
  sendOff: {
    opacity: 0.3,
  },
  menu: {
    alignSelf: "flex-start",
    minWidth: 240,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.glassEdge,
    backgroundColor: INK.card,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 44,
    paddingHorizontal: SPACING.lg,
  },
  itemOff: {
    opacity: 0.35,
  },
  itemText: {
    color: INK.text,
    fontSize: 17,
  },
  problem: {
    paddingHorizontal: SPACING.lg,
  },
  problemText: {
    color: INK.text2,
    fontSize: 14,
    lineHeight: 19,
  },
});
