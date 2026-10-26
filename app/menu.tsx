import React from "react";
import {
  View,
  Text,
  Platform,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
} from "react-native";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const router = useRouter();
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  // The menu is opened from the approach setup, so the game is back there.
  const openGame = () => (router.canGoBack() ? router.back() : router.replace("/flightgame"));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          A350 Procedures
        </Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Training & Flow Practice
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card }]}
        onPress={() => router.push("/tasksharing")}
        activeOpacity={0.7}
      >
        <View style={[styles.cardIcon, { backgroundColor: colors.accentBg }]}>
          <Text style={styles.cardEmoji}>👥</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Task Sharing
          </Text>
          <Text style={[styles.cardDesc, { color: colors.secondaryText }]}>
            FCOM crew duties by flight phase — Browse, Practice, Quiz
          </Text>
        </View>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card }]}
        onPress={openGame}
        activeOpacity={0.7}
      >
        <View style={[styles.cardIcon, { backgroundColor: colors.gameBg }]}>
          <Text style={styles.cardEmoji}>🕹️</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Flight Game
          </Text>
          <Text style={[styles.cardDesc, { color: colors.secondaryText }]}>
            Hand-fly the A320 ILS — thrust, flaps, gear, speedbrake, sidestick
          </Text>
        </View>
        <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
      </TouchableOpacity>

      {/* The A320 session is built for desktop browsers. */}
      {Platform.OS === "web" && (
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.card }]}
          onPress={() => router.push("/session")}
          activeOpacity={0.7}
        >
          <View style={[styles.cardIcon, { backgroundColor: colors.sessionBg }]}>
            <Text style={styles.cardEmoji}>🛫</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              A320 Sim Session
            </Text>
            <Text style={[styles.cardDesc, { color: colors.secondaryText }]}>
              Gatwick → Stansted training session (in development)
            </Text>
          </View>
          <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  accentBg: "#E3F0FF",
  gameBg: "#E8F5E9",
  sessionBg: "#FFF3E0",
};

const darkColors = {
  bg: "#000000",
  card: "#1c1c1e",
  text: "#ffffff",
  secondaryText: "#8e8e93",
  accentBg: "#1a2a3a",
  gameBg: "#1a3a20",
  sessionBg: "#3a2a10",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 80,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 17,
    marginTop: 4,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  cardEmoji: {
    fontSize: 24,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  cardDesc: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 22,
    fontWeight: "300",
    marginLeft: 8,
  },
});
