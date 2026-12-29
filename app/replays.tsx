import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { community } from "@/components/community/api";
import { decodeInvite, webOrigin } from "@/components/community/invite";
import { keptReplays } from "@/components/community/keptStore";
import { localLibrary, updateLocal, type Entry, type Recording } from "@/components/community/library";
import { freshToken, Offline } from "@/components/community/offline";
import OpenInApp from "@/components/community/OpenInApp";
import { shareMessage } from "@/components/community/share";
import ReplayOverlay from "@/components/flightgame/replay/ReplayOverlay";
import { AlwaysDark, lookStyles } from "@/components/ui/scheme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { ACTIVITIES } from "@/components/ui/activities";
import { Chips, PillButton } from "@/components/ui/Ink";

// "29 Dec 2026, 14:05", in the pilot's own time.
const when = (at: string) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

type Library = { items: Entry[]; friends: Entry[] };
const audiences = ["private", "friends", "public"] as const;
const NO_CONNECTION = "No connection. The replays kept on this device still play.";
const LOAD_MS = 4000; // without a connection the account never loads
const labels = { private: "Private", friends: "Crews", public: "Public" };

export default function Replays() {
  const account = useAccount();
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Until the account has loaded, the pilot last signed in here.
  const owner = account.loaded ? account.userId : keptReplays.owner();
  return <ReplayLibrary key={JSON.stringify([owner, id])} owner={owner} link={id} />;
}

function ReplayLibrary({ owner, link }: { owner: string | null; link?: string }) {
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loaded, signedIn, available, getToken } = useAccount();
  const [playing, play] = useState<Recording & { mine?: boolean }>(); // `mine`: theirs to share, with its replay
  const [library, setLibrary] = useState<Library>(() => ({ items: keptReplays.items(owner), friends: [] }));
  const [device, setDevice] = useState<ReturnType<typeof localLibrary>>([]);
  const [message, show] = useState("");
  const [active, select] = useState("");
  const [confirm, ask] = useState("");
  const [working, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const busy = working || loading; // what changes something waits; watching does not
  const token = useRef(getToken);
  useEffect(() => { token.current = getToken; });
  const opened = useRef(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    show("");
    try { await task(); } catch (e) { show((e as Error).message); }
    finally { setBusy(false); }
  }

  const watch = useCallback(async (id: string) => {
    return keptReplays.recording(owner, id)
      ?? community<Recording>("replay?id=" + encodeURIComponent(id), await freshToken(token.current));
  }, [owner]);

  // Refresh after joining a crew or flying a rematch. Don't reopen a deep link on return.
  useFocusEffect(useCallback(() => {
    let alive = true;
    setLoading(true);
    show("");
    const late = loaded ? undefined : setTimeout(() => { setOffline(true); setLoading(false); }, LOAD_MS);
    const load = async () => {
      if (link && !opened.current) {
        try {
          const recording = await watch(link);
          if (!alive) return;
          opened.current = true;
          play(recording);
        } catch (e) { if (alive) show((e as Error).message); }
      }
      if (!alive) return;
      setDevice(localLibrary());
      if (!loaded) return;
      if (signedIn && owner) {
        const latest = await community<Library>("library", await freshToken(token.current));
        if (!alive) return;
        setLibrary(latest);
        void keptReplays.sync(owner, latest.items, watch);
      }
      setOffline(false);
    };
    void load().catch(e => {
      if (!alive) return;
      if (e instanceof Offline) setOffline(true);
      else show(e.message);
    }).finally(() => { if (alive && loaded) setLoading(false); });
    return () => { alive = false; clearTimeout(late); };
  }, [link, loaded, owner, signedIn, watch]));

  const target = decodeInvite(playing?.flight);
  const shared = useMemo(() => playing?.mine && playing.flight
    ? { flight: playing.flight, track: playing.track, weather: playing.weather, aircraft: playing.aircraft, livery: playing.livery } : undefined, [playing]);
  // The account's list after a change made here, on the device too.
  const changed = async (items: Entry[]) => {
    setLibrary(prev => ({ ...prev, items }));
    if (owner) await keptReplays.setList(owner, items);
  };
  const close = () => router.canGoBack() ? router.back() : router.replace("/");
  function entry(item: Entry, kind: "device" | "mine" | "friend") {
    const { id, audience, created, score } = item;
    const local = kind === "device";
    const recording = local ? device.find(r => r.id === id)?.recording : undefined;
    const remove = async () => {
      if (local) {
        const next = localLibrary().filter(r => r.id !== id);
        await updateLocal(next);
        setDevice(next);
      } else {
        await community("deleteReplay", await freshToken(token.current), { id });
        await changed(library.items.filter(r => r.id !== id));
      }
      ask("");
      select("");
    };
    const changeAudience = (value: Entry["audience"]) => {
      if (busy || value === audience) return;
      ask("");
      void run(async () => {
        await community("visibility", await freshToken(token.current), { id, audience: value });
        await changed(library.items.map(r => r.id === id ? { ...r, audience: value } : r));
      });
    };
    return <Card key={id}>
      <Row first icon="play-arrow" hue={ACTIVITIES.replays.hue} title={score == null ? "Landing" : score + "/100"}
        detail={when(created)} value={local ? "Device only" : labels[audience]}
        onPress={() => !working && void run(async () => play({ ...(recording ?? await watch(id)), mine: kind !== "friend" }))} />
      {kind !== "friend" && <Row icon="more-horiz" title={active === id ? "Done" : kind === "mine" ? "Share or delete" : "Save or delete"} right={<View />}
        onPress={() => { select(active === id ? "" : id); ask(""); }} />}
      {active === id && <View style={styles.manage}>
        {kind === "mine" && <>
          <Text style={styles.note}>Crews: everyone in yours can watch. Public: anyone with the link.</Text>
          <Chips label="Who can watch" value={audience} options={audiences} labelOf={value => labels[value]} onChange={changeAudience} />
          {audience === "public" && <PillButton small disabled={busy} title="Share replay link" onPress={async () =>
            show(await shareMessage("Watch my landing on Runway 35\n" + webOrigin + "/replays?id=" + id,
              { title: "Watch my landing", subtitle: "Full replay · Runway 35" }))} />}
        </>}
        {recording && available && <PillButton small disabled={busy} title={signedIn ? "Save a private copy to my account" : "Sign in to share"}
          onPress={() => signedIn ? void run(async () => {
            const saved = await community<{ id: string }>("saveReplay", await freshToken(token.current), recording);
            const latest = await community<Library>("library", await freshToken(token.current));
            setLibrary(latest);
            if (owner) void keptReplays.sync(owner, latest.items, watch);
            select(saved.id);
            show("Private copy saved in My replays.");
          }) : router.push("/account")} />}
        <PillButton small dark disabled={busy} title={confirm === id ? "Confirm permanent deletion" : "Delete replay"}
          onPress={() => confirm === id ? void run(remove) : ask(id)} />
      </View>}
    </Card>;
  }

  return <Sheet modal title={ACTIVITIES.replays.title} intro="The landings you saved, and what your crews share." onClose={close}>
    <OpenInApp />
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.note}>{message}</Text>}
    {offline && <Text accessibilityLiveRegion="polite" style={styles.note}>{NO_CONNECTION}</Text>}
    {(working || (loading && !library.items.length)) && <Text style={styles.note}>Loading…</Text>}
    {!busy && !library.items.length && !device.length && <Card>
      <Row first icon="movie" hue={ACTIVITIES.replays.hue} title="Keep your best landings" detail="Open Replay after landing and choose Save in the ••• menu. Watch again or export a clip here." />
    </Card>}
    {library.items.length > 0 && <SectionLabel>My replays</SectionLabel>}
    {library.items.map(item => entry(item, "mine"))}
    {device.length > 0 && <SectionLabel>On this device</SectionLabel>}
    {device.map(item => entry(item, "device"))}
    <SectionLabel>From your crews</SectionLabel>
    <Card><Row first icon={ACTIVITIES.crews.icon} hue={ACTIVITIES.crews.hue} title="Invite colleagues to a crew" detail={signedIn || owner ? "Your crews’ shared landings appear here." : "Sign in on iPhone or iPad to share your replays."}
      onPress={() => router.push("/community")} /></Card>
    {library.friends.map(item => entry(item, "friend"))}
    {playing && <Modal visible onRequestClose={() => play(undefined)}>
      <AlwaysDark>
      <ReplayOverlay archived {...playing} invite={target ?? undefined} landing={shared}
        insets={{ ...insets, bottom: insets.bottom + (target ? 56 : 0) }} onClose={() => play(undefined)} />
      {target && <View style={[styles.fly, { bottom: insets.bottom + 5 }]}>
        <PillButton small title={"Fly this landing · Beat " + target.target.score + "/100"} onPress={() => {
          play(undefined);
          router.push({ pathname: "/flightgame/play", params: { mode: "match", flight: playing.flight } });
        }} />
      </View>}
      </AlwaysDark>
    </Modal>}
  </Sheet>;
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  manage: { padding: 16, paddingTop: 4, gap: 12 },
  note: { color: HOME.text2, fontSize: 15, lineHeight: 21 },
  fly: { position: "absolute", alignSelf: "center", zIndex: 11 },
}));
