import React, { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { countInvite } from "@/components/community/countInvite";
import { decodeInvite, describe, senderName } from "@/components/community/invite";
import { HOME, LIGHT } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";
import PageHead from "@/components/PageHead";
import { useHydrated } from "@/components/ui/useHydrated";

export default function Duel() {
  const router = useRouter();
  const { flight, pass, from: sender } = useLocalSearchParams<{ flight: string; pass?: string; from?: string }>();
  const i = decodeInvite(flight);
  const from = senderName(sender);
  const ready = useHydrated();
  // Opened from a link, not handed over on the sender's own device.
  const opened = i && !pass ? flight : null;
  useEffect(() => { if (opened) countInvite("opened", opened); }, [opened]);
  return <SafeAreaView style={s.fill}>
    <PageHead title="Your controls · Runway 35" description="Can you beat this A320 landing? Open the challenge and fly in your browser." />
    <ScrollView contentContainerStyle={s.wrap}>
      {ready && <View style={[s.card, gradient(LIGHT.sunset)]}>
        <Text style={s.brand}>RUNWAY 35   /   A320</Text>
        <Text style={s.title}>{i ? "Your controls" : "Challenge unavailable"}</Text>
        {i ? <>
          <Text style={s.detail}>{describe(i)}</Text>
          <Text style={s.score}>{i.target.score}/100</Text>
          <Text style={s.detail}>{from ? from + "’s landing" : "Score"} to beat · {i.target.g.toFixed(2)} g</Text>
          <Text style={s.detail}>Highest landing score wins. Hand-flown touchdowns only. Unlimited retries.</Text>
          <PillButton title="Fly this challenge" onPress={() => router.replace({ pathname: "/flightgame/play", params: { mode: "match", flight, ...(from ? { from } : {}), ...(pass ? { pass } : {}) } })} />
          <Text style={s.small}>{pass ? "Hand over the device. This flight won’t change your profile." : "Friendly match · No sign-in or public ranking"}</Text>
        </> : <Text style={s.detail}>This link is incomplete or has expired. Ask for a new one or fly the Challenge.</Text>}
        <PillButton dark small title={router.canGoBack() ? "Back" : "Explore Runway 35"} onPress={() => router.canGoBack() ? router.back() : router.replace("/")} />
      </View>}
    </ScrollView>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: HOME.backdrop },
  wrap: { flexGrow: 1, justifyContent: "center", padding: 18 },
  card: { borderRadius: HOME.cardRadius, backgroundColor: HOME.card, alignSelf: "center", maxWidth: 440, width: "100%", padding: 22, gap: 18 },
  brand: { color: HOME.sunlit, textAlign: "center", fontWeight: "700", letterSpacing: 1.4 },
  title: { color: HOME.text, fontSize: 32, fontWeight: "700", textAlign: "center" },
  score: { color: HOME.text, fontSize: 60, fontWeight: "800", letterSpacing: -2, textAlign: "center" },
  detail: { color: HOME.text2, fontSize: 17, lineHeight: 23, textAlign: "center" },
  small: { color: HOME.text2, textAlign: "center" },
});
