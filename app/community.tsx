import React, { useCallback, useRef, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAccount } from "@/components/account/useAccount";
import { community, type Crew, type WeeklyBoard } from "@/components/community/api";
import { decodeInvite, describe, webOrigin, weeklyScenario } from "@/components/community/invite";
import { shareMessage } from "@/components/community/share";
import { LIGHT } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import Sheet from "@/components/tester/Sheet";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";
import { eventValue, weeklyEvent, weekOf } from "@/sim/game/events";

export default function Community() {
  const account = useAccount();
  return <Boards key={account.userId ?? "guest"} />;
}

function Boards() {
  const { HOME } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const { join } = useLocalSearchParams<{ join?: string }>();
  const account = useAccount();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [id, setId] = useState("public");
  const [custom, setCustom] = useState(false);
  const [board, setBoard] = useState<WeeklyBoard | null>(null);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState(typeof join === "string" && /^[a-f0-9]{12}$/.test(join) ? join : "");
  const [link, setLink] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const token = useRef(account.getToken);
  React.useEffect(() => { token.current = account.getToken; });
  const signedIn = account.signedIn;
  const crew = crews.find(c => c.id === id);
  const select = (value: string, task = false) => {
    setId(value);
    setCustom(task);
    setBoard(null);
    setStatus("");
    setRefresh(r => r + 1);
  };
  useFocusEffect(useCallback(() => {
    let alive = true;
    if (refresh) setStatus("");
    async function load() {
      try {
        const auth = signedIn ? await token.current() : null;
        const [latest, list] = await Promise.all([
          community<WeeklyBoard>("board?board=" + id + "&custom=" + Number(custom), auth),
          auth ? community<{ crews: Crew[] }>("crews", auth) : Promise.resolve({ crews: [] }),
        ]);
        if (alive) {
          setBoard(latest);
          setCrews(list.crews);
          setStatus("");
        }
      } catch (e) { if (alive) setStatus((e as Error).message); }
    }
    void load();
    return () => { alive = false; };
  }, [id, custom, signedIn, refresh]));

  const change = async (action: string, fields: Record<string, string> = {}) => {
    setBusy(true);
    try {
      const answer = await community<{ id?: string }>(action, await token.current(), { board: id, ...fields });
      setTitle(""); setCode(""); setLink("");
      select(answer.id ?? (action === "leave" ? "public" : id), action === "set");
    } catch (e) { setStatus((e as Error).message); }
    finally { setBusy(false); }
  };
  const week = board?.week ?? weekOf();
  const e = weeklyEvent(week);
  const flight = custom ? board?.challenge : undefined;
  const target = decodeInvite(flight);
  const fly = () => router.push({ pathname: "/flightgame/play", params: {
    mode: "event", week, ...(id !== "public" ? { crew: id } : {}), ...(flight ? { flight } : {}),
  } });
  const me = board?.places.find(p => p.me);
  const captain = board?.captain;
  const leave = crew?.owner ? "Delete crew" : "Leave crew";
  const crewLink = webOrigin + "/community?join=";
  return <Sheet modal title="Community" onClose={() => router.canGoBack() ? router.back() : router.replace("/")}>
    {id !== "public" && <PillButton small dark title="Back to public board" onPress={() => select("public")} />}
    <Card style={[styles.hero, gradient(LIGHT.sunset)]}>
      <Text style={styles.kicker}>{crew?.title ?? "Weekly event"} · {week} UTC</Text>
      <Text style={styles.title}>{custom ? "Crew challenge" : e.title}</Text>
      <Text style={styles.detail}>{custom ? "Highest landing score wins." : e.index === 2 && !captain ? "Highest landing score wins. Guest target pending." : e.rule}</Text>
      {target ? <Text style={styles.detail}>{describe(target)} · Beat {target.target.score}/100</Text> :
        !custom && <Text style={styles.detail}>{describe(weeklyScenario(week))}</Text>}
      {captain && <Text style={styles.kicker}>{captain.name} · {captain.points}/100 {me && me.points > captain.points ? "· You beat the captain" : ""}</Text>}
      <PillButton title={signedIn ? "Fly this event" : "Practise this event"} disabled={custom && !target} onPress={fly} />
      <Text style={styles.note}>Ends Monday at 00:00 UTC · {signedIn ? "Post a qualifying result from the report." : "Practice is open to everyone."}</Text>
    </Card>
    {status ? <Card><Row first icon="refresh" title={status} detail="Tap to refresh" onPress={() => select(id, custom)} /></Card> : null}
    {board && <>
      <SectionLabel>{crew?.title ?? "This week"}</SectionLabel>
      <Card>
        {!board.places.length && <Row first icon="flight-land" title="Be the first to post" detail="Hand-flown landings only" />}
        {board.places.map((p, n) => <Row key={p.position} first={!n} title={p.position + ". " + p.name + (p.me ? " (you)" : "")}
          icon={p.position === 1 ? "emoji-events" : "person"} titleTint={p.me ? HOME.sunlit : undefined} value={eventValue(custom ? 0 : e.index, p.points)} />)}
      </Card>
      {board.badges.length > 0 && <Card>{board.badges.map((w, i) => <Row key={w} first={!i} icon="emoji-events" tint={HOME.gold}
        title={weeklyEvent(w).title + " · Winner"} detail={"Week of " + w} />)}</Card>}
    </>}
    <SectionLabel>Private crews</SectionLabel>
    {!signedIn ? <Card>
      <Row first icon="groups" title="Fly with your crew" detail="Sign in on iPhone or iPad to join a crew or post scores."
        onPress={account.available ? () => router.push("/account") : undefined} />
      {!!code && <Row icon="link" title={"Code · " + code} detail="Open in Runway 35 or enter the code under Ranking → Community."
        onPress={Platform.OS === "web" ? () => void Linking.openURL("flighttrain://community?join=" + code).catch(() => setStatus("Enter the crew code in the app.")) : undefined} />}
    </Card> : <>
      {crews.length > 0 && <Card>{crews.map((c, i) => <Row key={c.id} first={!i} icon="groups" title={c.title}
        detail={c.members + (c.members === 1 ? " member" : " members")} onPress={() => select(c.id)} />)}</Card>}
      {crew && <Card style={styles.hero}>
        {crew.code && <>
          <Text selectable style={styles.title}>{crew.code}</Text>
          <PillButton small dark title="Invite colleagues" onPress={async () => setStatus(await shareMessage("Join " + crew.title + " on Runway 35 · " + crew.code + "\n" + crewLink + crew.code,
            { title: "Join " + crew.title, subtitle: "Crew code " + crew.code + " · Runway 35" }))} />
          <PillButton small dark disabled={busy} title="Replace invitation code" onPress={() => Alert.alert("Replace code?", "Old invitations will stop working.", [
            { text: "Cancel" }, { text: "Replace", onPress: () => void change("rotate") }])} />
        </>}
        {board?.challenge ?
          <PillButton small title={custom ? "View weekly event" : "View crew challenge"} onPress={() => select(id, !custom)} /> :
          <>
            <Text style={styles.detail}>Any member can set one extra challenge each week. Paste the link from a landing report.</Text>
            <TextInput accessibilityLabel="Playable challenge link" style={styles.input} autoCapitalize="none" placeholder="Challenge link" placeholderTextColor={HOME.text2} value={link} onChangeText={setLink} />
            <PillButton small title="Set crew challenge" disabled={busy || !link} onPress={() => void change("set", { flight: link.trim().split("flight=").pop()! })} />
          </>}
        <PillButton small dark title={leave} disabled={busy} onPress={() => Alert.alert(leave + "?", crew.owner ? "The crew and its results will be removed for everyone." : "Your crew scores and any challenge you set will be removed.", [
          { text: "Cancel" }, { text: leave, style: "destructive", onPress: () => void change("leave") }])} />
      </Card>}
      <View style={styles.fields}>
        <TextInput style={styles.input} accessibilityLabel="Invitation code" value={code} autoCapitalize="none" autoCorrect={false} placeholder="Invitation code" placeholderTextColor={HOME.text2} onChangeText={setCode} maxLength={12} />
        <PillButton small dark title="Join crew" disabled={busy || code.length !== 12} onPress={() => void change("join", { code })} />
        <TextInput style={styles.input} accessibilityLabel="New crew name" value={title} placeholder="Crew name" placeholderTextColor={HOME.text2} onChangeText={setTitle} maxLength={40} />
        <PillButton small dark title="Create a crew" disabled={busy || !title.trim()} onPress={() => void change("create", { title })} />
      </View>
    </>}
  </Sheet>;
}
const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  hero: { padding: 20, gap: 13 }, fields: { gap: 12 },
  kicker: { fontSize: 15, color: HOME.sunlit, fontWeight: "600" },
  title: { fontSize: 25, fontWeight: "700", color: HOME.text },
  detail: { fontSize: 16, lineHeight: 22, color: HOME.text2 },
  note: { fontSize: 13, color: HOME.text2 },
  input: { fontSize: 17, borderRadius: 16, backgroundColor: HOME.card, color: HOME.text, padding: 16 },
}));
