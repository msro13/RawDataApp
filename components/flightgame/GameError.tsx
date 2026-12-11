// What the flight game shows when its setup screen or the game itself throws:
// the error and the code version (as in the game's corner), so it can be
// reported, instead of the app closing. Rendered by expo-router as the
// flightgame routes' ErrorBoundary.
import React from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { router, type ErrorBoundaryProps } from "expo-router";

import { PillButton } from "@/components/ui/Ink";

import { INK, MONO } from "./theme";

const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const STACK_LINES = 12;

export default function GameError({ error, retry }: ErrorBoundaryProps) {
  const stack = (error.stack ?? "").split("\n").slice(0, STACK_LINES).join("\n");
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <Text style={styles.title}>The approach stopped</Text>
        <Text style={styles.hint}>Take a screenshot of this screen to report it.</Text>
        <ScrollView style={styles.card} contentContainerStyle={styles.cardContent}>
          <Text style={styles.message}>{error.message || String(error)}</Text>
          {stack.length > 0 && <Text style={styles.stack}>{stack}</Text>}
          <Text style={styles.code}>code {CODE_VERSION}</Text>
        </ScrollView>
        <View style={styles.buttons}>
          <PillButton dark title="Back to Approach" onPress={() => router.replace("/approach")} style={styles.button} />
          <PillButton title="Try again" onPress={retry} style={styles.button} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: INK.bg,
  },
  body: {
    flex: 1,
    padding: INK.margin,
    gap: 12,
  },
  title: {
    color: INK.text,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  hint: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 24,
  },
  card: {
    flex: 1,
    borderRadius: INK.cardRadius,
    backgroundColor: INK.card,
  },
  cardContent: {
    padding: 20,
    gap: 12,
  },
  message: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
  },
  stack: {
    color: INK.text2,
    fontSize: 12,
    fontFamily: MONO,
  },
  code: {
    color: INK.text2,
    fontSize: 13,
  },
  buttons: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    flex: 1,
  },
});
