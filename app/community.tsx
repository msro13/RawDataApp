import React, { useCallback, useRef, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAccount } from "@/components/account/useAccount";
import { community, type Crew, type WeeklyBoard } from "@/components/community/api";
import { decodeInvite, describe, webOrigin, weeklyScenario } from "@/components/community/invite";
import { shareMessage } from "@/components/community/share";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import Sheet from "@/components/tester/Sheet";
import { Card, Field, IconTile, Row, SectionLabel } from "@/components/tester/Cards";
import { ACTIVITIES } from "@/components/ui/activities";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";
import { eventValue, weeklyEvent, weekOf } from "@/sim/game/events";

// The crews (the menus' word for them since 29 Dec 2026; the address stays
// /community, which invitations carry): the week's event and its standings,
// the pilot's own crews, and a crew's page in the same sheet.
export default function Community() {
  const account = useAccount();
  return <Boards key={account.userId ?? "guest"} />;
}

function Boards() {
  const { HOME, HUE } = useLook();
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
  const hue = ACTIVITIES.crews.hue;
  const close = () => router.canGoBack() ? router.back() : router.replace("/");
  return <Sheet key={id} modal eyebrow={crew ? ACTIVITIES.crews.title : undefined} title={crew?.title ?? ACTIVITIES.crews.title}
    intro={crew ? undefined : "One landing for everyone each week, and a board of your own with your colleagues."}
    onBack={id !== "public" ? () => select("public") : undefined} onClose={close}>
    <View style={[styles.hero, { backgroundColor: HUE[hue].cardDim }, gradient(HUE[hue].card)]}>
      <View style={styles.heroHead}>
        <IconTile icon={custom ? "flag" : "event"} hue={hue} size={56} />
        <View style={styles.heroWords}>
          <Text style={[styles.kicker, { color: HUE[hue].words }]}>{custom ? "Crew challenge" : "This week’s event"}</Text>
          <Text style={styles.title}>{custom ? "Set by your crew" : captain ? "The Captain’s Challenge" : e.title}</Text>
        </View>
      </View>
      <Text style={styles.detail}>{custom ? "Highest landing score wins." : captain ? "Beat " + captain.name + "’s " + captain.points + "/100." + (me && me.points > captain.points ? " You did." : "") : e.rule}</Text>
      {target ? <Text style={[styles.note, { color: HUE[hue].words }]}>{describe(target)} · Beat {target.target.score}/100</Text> :
        !custom && <Text style={[styles.note, { color: HUE[hue].words }]}>{describe(weeklyScenario(week))}</Text>}
      <PillButton title={signedIn ? "Fly this event" : "Practise this event"} disabled={custom && !target} onPress={fly} />
      <Text style={[styles.note, { color: HUE[hue].words }]}>Ends Monday at 00:00 UTC. {signedIn ? "Post a qualifying result from the report." : "Practice is open to everyone."}</Text>
    </View>
    {status ? <Card><Row first icon="refresh" title={status} detail="Tap to refresh" onPress={() => select(id, custom)} /></Card> : null}
    {board && <>
      <SectionLabel>Standings</SectionLabel>
      <Card>
        {!board.places.length && <Row first icon="flight-land" hue={hue} title="Be the first to post" detail="Hand-flown landings only" />}
        {board.places.map((p, n) => <Row key={p.position} first={!n} title={p.name + (p.me ? " (you)" : "")}
          lead={<Text style={[styles.place, p.position === 1 && { color: HOME.gold }]}>{p.position}</Text>}
          titleTint={p.me ? HOME.sunlit : undefined} value={eventValue(custom ? 0 : e.index, p.points)} />)}
      </Card>
      {board.badges.length > 0 && <>
        <SectionLabel>Weeks you won</SectionLabel>
        <Card>{board.badges.map((w, i) => <Row key={w} first={!i} icon="emoji-events" tint={HOME.gold}
          title={weeklyEvent(w).title} detail={"Week of " + weekName(w)} />)}</Card>
      </>}
    </>}
    {!signedIn ? <>
      <SectionLabel>Your crews</SectionLabel>
      <Card>
        <Row first icon={ACTIVITIES.crews.icon} hue={hue} title="Fly with your crew" detail="Sign in on iPhone or iPad to join a crew or post scores."
          onPress={account.available ? () => router.push("/account") : undefined} />
        {!!code && <Row icon="link" hue="blue" title={"Code " + code} detail="Open it in Runway 35, or enter it there under Profile, Crews."
          onPress={Platform.OS === "web" ? () => void Linking.openURL("flighttrain://community?join=" + code).catch(() => setStatus("Enter the crew code in the app.")) : undefined} />}
      </Card>
    </> : crew ? <>
      <SectionLabel>The crew’s own challenge</SectionLabel>
      <Card style={styles.panel}>
        {board?.challenge ?
          <PillButton small dark title={custom ? "View weekly event" : "View crew challenge"} onPress={() => select(id, !custom)} /> :
          <>
            <Text style={styles.detail}>Any member can set one extra challenge each week. Paste the link from a landing report.</Text>
            <TextInput accessibilityLabel="Playable challenge link" style={styles.input} autoCapitalize="none" placeholder="Challenge link" placeholderTextColor={HOME.text2} value={link} onChangeText={setLink} />
            <PillButton small title="Set crew challenge" disabled={busy || !link} onPress={() => void change("set", { flight: link.trim().split("flight=").pop()! })} />
          </>}
      </Card>
      {crew.code && <>
        <SectionLabel>Invite colleagues</SectionLabel>
        <Card style={styles.panel}>
          <Text style={styles.detail}>The crew’s code</Text>
          <Text selectable style={styles.code}>{crew.code}</Text>
          <PillButton small title="Share an invitation" onPress={async () => setStatus(await shareMessage("Join " + crew.title + " on Runway 35 · " + crew.code + "\n" + crewLink + crew.code,
            { title: "Join " + crew.title, subtitle: "Crew code " + crew.code + " · Runway 35" }))} />
          <PillButton small dark disabled={busy} title="Replace the code" onPress={() => Alert.alert("Replace code?", "Old invitations will stop working.", [
            { text: "Cancel" }, { text: "Replace", onPress: () => void change("rotate") }])} />
        </Card>
      </>}
      <Card style={styles.last}>
        <Row first icon="logout" title={leave} destructive onPress={busy ? undefined : () => Alert.alert(leave + "?", crew.owner ? "The crew and its results will be removed for everyone." : "Your crew scores and any challenge you set will be removed.", [
          { text: "Cancel" }, { text: leave, style: "destructive", onPress: () => void change("leave") }])} />
      </Card>
    </> : <>
      <SectionLabel>Your crews</SectionLabel>
      {crews.length > 0 && <Card>{crews.map((c, i) => <Row key={c.id} first={!i} icon={ACTIVITIES.crews.icon} hue={hue} title={c.title}
        detail={c.members + (c.members === 1 ? " member" : " members")} onPress={() => select(c.id)} />)}</Card>}
      <Card>
        <Field first label="Join with an invitation code">
          <TextInput style={styles.input} accessibilityLabel="Invitation code" value={code} autoCapitalize="none" autoCorrect={false} placeholder="Invitation code" placeholderTextColor={HOME.text2} onChangeText={setCode} maxLength={12} />
          <PillButton small dark title="Join crew" disabled={busy || code.length !== 12} onPress={() => void change("join", { code })} />
        </Field>
        <Field label="Start a crew">
          <TextInput style={styles.input} accessibilityLabel="New crew name" value={title} placeholder="Crew name" placeholderTextColor={HOME.text2} onChangeText={setTitle} maxLength={40} />
          <PillButton small dark title="Create a crew" disabled={busy || !title.trim()} onPress={() => void change("create", { title })} />
        </Field>
      </Card>
    </>}
  </Sheet>;
}

// "28 December", for a week's Monday.
const weekName = (week: string) => new Date(week).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  hero: { padding: 20, gap: SPACING.md, borderRadius: INK.cardRadius, borderCurve: "continuous", overflow: "hidden" },
  heroHead: { flexDirection: "row", alignItems: "center", gap: SPACING.md + 2 },
  heroWords: { flex: 1, gap: 2 },
  kicker: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  title: { fontSize: 22, lineHeight: 27, fontWeight: "700", letterSpacing: -0.3, color: HOME.text },
  detail: { fontSize: 17, lineHeight: 23, color: HOME.text },
  note: { fontSize: 13, lineHeight: 18 },
  place: { fontSize: 17, fontWeight: "700", fontVariant: ["tabular-nums"], color: HOME.text2 },
  panel: { padding: SPACING.lg, gap: SPACING.md },
  code: { fontSize: 28, fontWeight: "700", letterSpacing: 1, color: HOME.text },
  last: { marginTop: SPACING.xl },
  input: { fontSize: 17, minHeight: 48, borderRadius: INK.insetRadius, borderCurve: "continuous", backgroundColor: HOME.field, color: HOME.text, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
}));
