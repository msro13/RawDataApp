import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { community } from "@/components/community/api";
import { decodeInvite, webOrigin } from "@/components/community/invite";
import { localLibrary, updateLocal, type Entry, type Recording } from "@/components/community/library";
import OpenInApp from "@/components/community/OpenInApp";
import { shareMessage } from "@/components/community/share";
import ReplayOverlay from "@/components/flightgame/replay/ReplayOverlay";
import { HOME } from "@/components/flightgame/theme";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { Chips, PillButton } from "@/components/ui/Ink";

type Library = { items: Entry[]; friends: Entry[] };
const audiences = ["private", "friends", "public"] as const;
const labels = { private: "Private", friends: "Friends", public: "Public" };

export default function Replays() {
  const account = useAccount();
  const { id } = useLocalSearchParams<{ id?: string }>();
  return account.loaded ? <ReplayLibrary key={JSON.stringify([account.userId, id])} link={id} /> : null;
}

function ReplayLibrary({ link }: { link?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signedIn, available, getToken } = useAccount();
  const [playing, play] = useState<Recording & { mine?: boolean }>(); // `mine`: theirs to share, with its replay
  const [library, setLibrary] = useState<Library>({ items: [], friends: [] });
  const [device, setDevice] = useState<ReturnType<typeof localLibrary>>([]);
  const [message, show] = useState("");
  const [active, select] = useState("");
  const [confirm, ask] = useState("");
  const [busy, setBusy] = useState(true);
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
    return community<Recording>("replay?id=" + encodeURIComponent(id), await token.current());
  }, []);

  // Refresh after joining a crew or flying a rematch. Don't reopen a deep link on return.
  useFocusEffect(useCallback(() => {
    let alive = true;
    setBusy(true);
    show("");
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
      if (signedIn) {
        const latest = await community<Library>("library", await token.current());
        if (alive) setLibrary(latest);
      }
    };
    void load().catch(e => { if (alive) show(e.message); }).finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [link, signedIn, watch]));

  const target = decodeInvite(playing?.flight);
  const shared = useMemo(() => playing?.mine && playing.flight
    ? { flight: playing.flight, track: playing.track, weather: playing.weather, aircraft: playing.aircraft, livery: playing.livery } : undefined, [playing]);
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
        await community("deleteReplay", await token.current(), { id });
        setLibrary(prev => ({ ...prev, items: prev.items.filter(r => r.id !== id) }));
      }
      ask("");
      select("");
    };
    const changeAudience = (value: Entry["audience"]) => {
      if (busy || value === audience) return;
      ask("");
      void run(async () => {
        await community("visibility", await token.current(), { id, audience: value });
        setLibrary(prev => ({ ...prev, items: prev.items.map(r => r.id === id ? { ...r, audience: value } : r) }));
      });
    };
    return <Card key={id}>
      <Row first icon="play-circle" title={score == null ? "Landing" : score + "/100"}
        detail={new Date(created).toLocaleString()} value={local ? "Device only" : labels[audience]}
        onPress={() => !busy && void run(async () => play({ ...(recording ?? await watch(id)), mine: kind !== "friend" }))} />
      {kind !== "friend" && <Row icon="more-horiz" title={active === id ? "Done" : "Manage replay"}
        onPress={() => { select(active === id ? "" : id); ask(""); }} />}
      {active === id && <View style={styles.manage}>
        {kind === "mine" && <>
          <Text style={styles.note}>Friends includes everyone in your crews. Anyone with a public link can watch.</Text>
          <Chips label="Who can watch" value={audience} options={audiences} labelOf={value => labels[value]} onChange={changeAudience} />
          {audience === "public" && <PillButton small disabled={busy} title="Share replay link" onPress={async () =>
            show(await shareMessage("Watch my landing on Runway 35\n" + webOrigin + "/replays?id=" + id,
              { title: "Watch my landing", subtitle: "Full replay · Runway 35" }))} />}
        </>}
        {recording && available && <PillButton small disabled={busy} title={signedIn ? "Save a private copy to my account" : "Sign in to share"}
          onPress={() => signedIn ? void run(async () => {
            const saved = await community<{ id: string }>("saveReplay", await token.current(), recording);
            setLibrary(await community<Library>("library", await token.current()));
            select(saved.id);
            show("Private copy saved in My replays.");
          }) : router.push("/account")} />}
        <PillButton small dark disabled={busy} title={confirm === id ? "Confirm permanent deletion" : "Delete replay"}
          onPress={() => confirm === id ? void run(remove) : ask(id)} />
      </View>}
    </Card>;
  }

  return <Sheet modal title="Replays" onClose={close}>
    <OpenInApp />
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.note}>{message}</Text>}
    {busy && <Text style={styles.note}>Loading…</Text>}
    {!busy && !library.items.length && !device.length && <Card>
      <Row first icon="movie" title="Keep your best landings" detail="Open Replay after landing and choose Save in the ••• menu. Watch again or export a clip here." />
    </Card>}
    {library.items.length > 0 && <SectionLabel>My replays</SectionLabel>}
    {library.items.map(item => entry(item, "mine"))}
    {device.length > 0 && <SectionLabel>On this device</SectionLabel>}
    {device.map(item => entry(item, "device"))}
    <SectionLabel>Friends</SectionLabel>
    <Card><Row first icon="groups" title="Invite friends to a crew" detail={signedIn ? "Your crews’ shared landings appear here." : "Use an iPhone or iPad account to share saved replays."}
      onPress={() => router.push("/community")} /></Card>
    {library.friends.map(item => entry(item, "friend"))}
    {playing && <Modal visible onRequestClose={() => play(undefined)}>
      <ReplayOverlay archived {...playing} invite={target ?? undefined} landing={shared}
        insets={{ ...insets, bottom: insets.bottom + (target ? 56 : 0) }} onClose={() => play(undefined)} />
      {target && <View style={[styles.fly, { bottom: insets.bottom + 5 }]}>
        <PillButton small title={"Fly this landing · Beat " + target.target.score + "/100"} onPress={() => {
          play(undefined);
          router.push({ pathname: "/flightgame/play", params: { mode: "match", flight: playing.flight } });
        }} />
      </View>}
    </Modal>}
  </Sheet>;
}

const styles = StyleSheet.create({
  manage: { padding: 14, gap: 12 },
  note: { color: HOME.text2, fontSize: 15, lineHeight: 21 },
  fly: { position: "absolute", alignSelf: "center", zIndex: 11 },
});
