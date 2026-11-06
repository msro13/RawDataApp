// What the flight game shows when its setup screen or the game itself throws:
// the error and the code version (as in the game's corner), so it can be
// reported, instead of the app closing. Rendered by expo-router as the
// flightgame routes' ErrorBoundary.
import React from "react";
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Constants from "expo-constants";
import { router, type ErrorBoundaryProps } from "expo-router";

const CODE_VERSION = (Constants.expoConfig?.extra?.gitCommit as string | undefined) ?? "dev";
const STACK_LINES = 12;

const C = {
  bg: "#0b0f14",
  card: "#121821",
  edge: "#1f2833",
  label: "#8b98a8",
  text: "#e8edf2",
  accent: "#22b8f0",
  amber: "#ffb000",
};

export default function GameError({ error, retry }: ErrorBoundaryProps) {
  const stack = (error.stack ?? "").split("\n").slice(0, STACK_LINES).join("\n");
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.body}>
        <Text style={styles.title}>The flight game stopped</Text>
        <Text style={styles.hint}>Take a screenshot of this screen to report it.</Text>
        <ScrollView style={styles.card} contentContainerStyle={styles.cardContent}>
          <Text style={styles.message}>{error.message || String(error)}</Text>
          {stack.length > 0 && <Text style={styles.stack}>{stack}</Text>}
          <Text style={styles.code}>code {CODE_VERSION}</Text>
        </ScrollView>
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.secondary]} onPress={() => router.replace("/flightgame")}>
            <Text style={[styles.buttonText, styles.secondaryText]}>Approach setup</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={retry}>
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  body: {
    flex: 1,
    padding: 16,
    gap: 10,
  },
  title: {
    color: C.amber,
    fontSize: 20,
    fontWeight: "700",
  },
  hint: {
    color: C.label,
    fontSize: 14,
  },
  card: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: C.card,
  },
  cardContent: {
    padding: 14,
    gap: 10,
  },
  message: {
    color: C.text,
    fontSize: 15,
    fontWeight: "600",
  },
  stack: {
    color: C.label,
    fontSize: 11,
    fontFamily: "monospace",
  },
  code: {
    color: C.label,
    fontSize: 12,
  },
  buttons: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 13,
    backgroundColor: C.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: C.edge,
  },
  buttonText: {
    color: "#06121a",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryText: {
    color: C.text,
  },
});
