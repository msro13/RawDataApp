import React, { useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAccount } from "@/components/account/useAccount";
import { useRouter } from "expo-router";
import { HOME, LIGHT } from "@/components/flightgame/theme";
import { PillButton, RoundButton } from "@/components/ui/Ink";
import { gradient } from "@/components/ui/gradient";
import { describe, encodeInvite, inviteUrl, outcome, shareText, type Invite, type Result } from "./invite";
import { shareMessage } from "./share";
import { shareCard } from "./files";

export function Comparison({ target, current, why }: { target: Result; current?: Result; why?: string | null }) {
  const lines: [string, (r: Result) => string][] = [
    ["Landing score", r => r.score + "/100"], ["Touchdown", r => r.g.toFixed(2) + " g"],
    ["Centreline", r => (Math.abs(r.centre) / 100).toFixed(2) + " m"], ["Distance", r => r.distance + " m"],
  ];
  return <View style={s.panel}>
    <Text accessibilityRole="header" style={s.title}>{current ? outcome(current.score, target.score) : "No result · " + (why ?? "try again")}</Text>
    <View style={s.row}><Text style={s.label}>Your controls</Text><Text style={s.value}>You</Text><Text style={s.value}>Target</Text></View>
    {lines.map(([label, value]) => <View key={label} style={s.row}>
      <Text style={s.label}>{label}</Text><Text style={s.value}>{current ? value(current) : "–"}</Text><Text style={s.value}>{value(target)}</Text>
    </View>)}
  </View>;
}

export function ShareResult({ invite, reply }: { invite: Invite; reply: boolean }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  const account = useAccount();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const title = reply ? "Challenge back" : "Challenge a colleague";
  const close = () => { setOpen(false); setMessage(""); };
  const launch = () => {
    close();
    router.push({ pathname: "/duel", params: { flight: encodeInvite(invite), pass: "1" } });
  };
  return <>
    <PillButton small title={title} style={{ marginVertical: 10 }} onPress={() => setOpen(true)} />
    <Modal transparent visible={open} onRequestClose={close} animationType="fade">
      <View style={s.dim}>
        <ScrollView style={s.sheet} contentContainerStyle={s.content} bounces={false}>
          <RoundButton icon="close" label="Close sharing" size={36} onPress={close} />
          <View ref={ref} collapsable={false} style={[s.card, gradient(LIGHT.sunset)]}>
            <Text style={s.brand}>RUNWAY 35   /   A320</Text>
            <Text style={s.score}>{invite.target.score}/100</Text>
            <Text style={s.title}>{invite.target.g.toFixed(2)} g</Text>
            <Text style={s.hint}>{describe(invite)}</Text>
            <Text style={s.brand}>Your controls · runway35.com</Text>
          </View>
          <Text style={s.hint}>Send this to a colleague or group chat. Anyone with the link can fly these conditions and see your four landing figures until {invite.expires} UTC.</Text>
          <PillButton title="Share playable link" onPress={async () => setMessage(await shareMessage(shareText(invite)))} />
          <PillButton small dark title="Share scorecard image" onPress={async () => {
            if (!ref.current) return;
            try { await shareCard(ref.current, invite); } catch { setMessage("Image unavailable. Share the link instead."); }
          }} />
          <PillButton small dark title="Pass the controls" onPress={launch} />
          {account.available && <PillButton small dark title="Challenge a crew" onPress={() => { close(); router.push({ pathname: "/community", params: { friends: "1", flight: encodeInvite(invite) } }); }} />}
          {message ? <Text accessibilityLiveRegion="polite" style={s.hint}>{message}</Text> : null}
          <Text selectable style={s.url}>{inviteUrl(invite)}</Text>
        </ScrollView>
      </View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  panel: { backgroundColor: "#ffffff0d", padding: 14, borderRadius: 18, gap: 7, alignSelf: "stretch", marginVertical: 12 },
  row: { flexDirection: "row", alignItems: "center" },
  label: { color: HOME.text2, flex: 1.35, fontSize: 13 },
  value: { color: HOME.text, flex: 1, textAlign: "right", fontWeight: "600", fontVariant: ["tabular-nums"] },
  title: { color: HOME.text, fontSize: 19, fontWeight: "700", textAlign: "center" },
  dim: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,.78)", padding: 16 },
  sheet: { flexGrow: 0, maxWidth: 408, width: "100%", maxHeight: "90%", borderRadius: HOME.cardRadius, backgroundColor: HOME.sheet },
  content: { padding: 18, gap: 12 },
  card: { paddingVertical: 30, paddingHorizontal: 16, borderRadius: 22, backgroundColor: "#161315", alignItems: "center", gap: 10 },
  brand: { color: HOME.sunlit, fontWeight: "700", letterSpacing: 1, textAlign: "center" },
  score: { fontSize: 52, fontWeight: "800", color: HOME.text, letterSpacing: -2 },
  hint: { color: HOME.text2, fontSize: 15, lineHeight: 21, textAlign: "center" },
  url: { color: HOME.text2, fontSize: 12, textAlign: "center" },
});
