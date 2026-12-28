import React, { useRef, useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, Text, View, type ModalProps } from "react-native";
import { useRouter } from "expo-router";
import GlassButton from "@/components/flightgame/landing/CloseButton";
import { alpha, HOME, LIGHT } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { PillButton, RoundButton } from "@/components/ui/Ink";
import Toggle from "@/components/ui/Toggle";
import { gradient } from "@/components/ui/gradient";
import { useTesterProfile } from "@/components/tester/store";
import { thresholdFt } from "@/sim/game/replay";
import { describe, encodeInvite, inviteUrl, outcome, runwayText, senderName, type Invite, type Result } from "./invite";
import { nameShownStore } from "./nameShown";
import { sendLanding } from "./landings";
import { shareInvite } from "./share";
import type { SharedLanding } from "./sharedLanding";
import { shareCard } from "./files";

// On iOS the system's own sheet, swiped down to close; elsewhere a card over
// the dimmed page.
const IOS = Platform.OS === "ios";
const SHEET: Partial<ModalProps> = IOS
  ? { animationType: "slide", presentationStyle: "pageSheet", allowSwipeDismissal: true }
  : { animationType: "fade", transparent: true };

// `from`: whose landing the target is, when their link said so.
export function Comparison({ target, current, why, from }: { target: Result; current?: Result; why?: string | null; from?: string | null }) {
  const s = useStyles();
  const lines: [string, (r: Result) => string][] = [
    ["Landing score", r => r.score + "/100"], ["Touchdown", r => r.g.toFixed(2) + " g"],
    ["Centreline", r => (Math.abs(r.centre) / 100).toFixed(2) + " m"], ["Distance", r => r.distance + " m"],
  ];
  return <View style={s.panel}>
    <Text accessibilityRole="header" style={s.title}>{current ? outcome(current.score, target.score) : "No result · " + (why ?? "try again")}</Text>
    <View style={s.row}><Text style={s.label}>Your controls</Text><Text style={s.value}>You</Text><Text style={s.value} numberOfLines={1}>{from ?? "Target"}</Text></View>
    {lines.map(([label, value]) => <View key={label} style={s.row}>
      <Text style={s.label}>{label}</Text><Text style={s.value}>{current ? value(current) : "–"}</Text><Text style={s.value}>{value(target)}</Text>
    </View>)}
  </View>;
}

// On every report and debrief whose landing qualifies (rankingCheck): an
// invitation to beat it, or with `replyTo` the answer to one (21 Dec 2026,
// the user: the invite loop; it was on a match's report only since #169).
// `landing`: its report and replay, which the link shows (23 Dec 2026).
// `icon`: the round glass button at the landing report's top right (23 Dec
// 2026), in the pill's place.
export function ShareResult({ invite, replyTo, landing, icon }: { invite: Invite; replyTo?: Invite; landing?: SharedLanding; icon?: number }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [id, setId] = useState<string | null>(null); // the landing's, once sent
  const router = useRouter();
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const title = replyTo ? "Send result back" : "Challenge a colleague";
  const name = senderName(useTesterProfile()?.username);
  const shown = nameShownStore.use() !== false;
  const from = shown ? name : null;
  const height = landing ? thresholdFt(landing.track) : null;
  const close = () => { setOpen(false); setMessage(""); };
  const send = async () => {
    setBusy(true);
    setMessage("");
    try {
      const kept = landing && (await sendLanding(landing));
      setId(kept ?? null);
      setMessage(await shareInvite(invite, { replyTo, landing: kept, thresholdFt: height }));
    } finally { setBusy(false); }
  };
  const launch = () => {
    close();
    router.push({ pathname: "/duel", params: { flight: encodeInvite(invite), pass: "1", ...(from ? { from } : {}) } });
  };
  return <>
    {icon ? <GlassButton icon="share" size={icon} label={title} onPress={() => setOpen(true)} />
      : <PillButton small dark title={title} onPress={() => setOpen(true)} style={s.open} />}
    <Modal visible={open} onRequestClose={close} {...SHEET}>
      <View style={IOS ? s.page : s.dim}>
        <ScrollView style={IOS ? s.fill : s.sheet} contentContainerStyle={s.content} bounces={false}>
          <RoundButton icon="close" label="Close sharing" size={36} onPress={close} />
          <View ref={ref} collapsable={false} style={[card.card, gradient(LIGHT.sunset)]}>
            <Text style={card.brand}>RUNWAY 35   /   MATCH</Text>
            <Text style={card.score}>{invite.target.g.toFixed(2)} g</Text>
            <Text style={card.title}>{invite.target.score}/100</Text>
            <Text style={card.runway}>{runwayText(invite.target, height)}</Text>
            <Text style={card.hint}>{describe(invite)}</Text>
            <Text style={card.brand}>{from ? "Beat " + from : "Your controls"} · runway35.com</Text>
          </View>
          <Text style={s.hint}>{landing
            ? "The link opens your landing’s report and replay in Runway 35, or in a browser without the app. It carries these conditions" + (from ? " and your name" : "") + "."
            : "The link shares these conditions" + (from ? ", four landing figures and your name." : " and four landing figures.")} Anyone with it can {landing ? "watch and " : ""}fly until {invite.expires} UTC.</Text>
          {name ? <View style={s.row}>
            <Text style={[s.label, s.name]}>Send it as {name}</Text>
            <Toggle value={shown} onChange={nameShownStore.set} label={"Send it as " + name} />
          </View> : null}
          <PillButton title={busy ? "Preparing the link…" : title} busy={busy} disabled={busy} onPress={() => void send()} />
          <PillButton small dark title="Share scorecard image" onPress={async () => {
            if (!ref.current) return;
            try { await shareCard(ref.current, invite, from, height); } catch { setMessage("Image unavailable. Share the link instead."); }
          }} />
          <PillButton small dark title="Pass the controls" onPress={launch} />
          {message ? <Text accessibilityLiveRegion="polite" style={s.hint}>{message}</Text> : null}
          {landing && !id && <Text style={s.hint}>Challenge link only, without the report or replay</Text>}
          <Text selectable style={s.url}>{inviteUrl(invite, from, { landing: id })}</Text>
        </ScrollView>
      </View>
    </Modal>
  </>;
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  panel: { backgroundColor: alpha(INK.text, 0.05), padding: 14, borderRadius: 18, gap: 7, alignSelf: "stretch", marginVertical: 12 },
  row: { flexDirection: "row", alignItems: "center" },
  label: { color: HOME.text2, flex: 1.35, fontSize: 13 },
  value: { color: HOME.text, flex: 1, textAlign: "right", fontWeight: "600", fontVariant: ["tabular-nums"] },
  name: { fontSize: 15 },
  open: { alignSelf: "stretch", marginTop: 12 },
  title: { color: HOME.text, fontSize: 19, fontWeight: "700", textAlign: "center" },
  page: { flex: 1, backgroundColor: HOME.sheet },
  fill: { flex: 1 },
  dim: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,.78)", padding: 16 },
  sheet: { flexGrow: 0, maxWidth: 408, width: "100%", maxHeight: "90%", borderRadius: HOME.cardRadius, backgroundColor: HOME.sheet },
  content: { padding: 18, gap: 12 },
  hint: { color: HOME.text2, fontSize: 15, lineHeight: 21, textAlign: "center" },
  url: { color: HOME.text2, fontSize: 12, textAlign: "center" },
}));

// The scorecard is shared as a picture: the same from every device.
const card = StyleSheet.create({
  card: { paddingVertical: 30, paddingHorizontal: 16, borderRadius: 22, backgroundColor: "#161315", alignItems: "center", gap: 10 },
  brand: { color: HOME.sunlit, fontWeight: "700", letterSpacing: 1, textAlign: "center" },
  score: { fontSize: 52, fontWeight: "800", color: HOME.text, letterSpacing: -2 },
  title: { color: HOME.text, fontSize: 19, fontWeight: "700", textAlign: "center" },
  runway: { color: HOME.text, fontSize: 15, textAlign: "center" },
  hint: { color: HOME.text2, fontSize: 15, lineHeight: 21, textAlign: "center" },
});
