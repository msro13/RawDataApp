// Keep the controls native. Only the 3D picture and video capture need a
// web view. Its props stay fixed as the playback clock updates the readouts.
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Host, Slider } from "@expo/ui";
import type { EdgeInsets } from "react-native-safe-area-context";

import { shareClip } from "@/components/community/files";
import { shareInvite } from "@/components/community/share";
import { useRouter } from "expo-router";
import { LIVERY_INFO, savedLivery, type GameAircraft, type GameLivery } from "@/components/aircraft/choice";
import { gameLiveryStore } from "@/components/aircraft/store";
import { useAccount } from "@/components/account/useAccount";
import { community } from "@/components/community/api";
import { keptReplays } from "@/components/community/keptStore";
import { saveLocal, type Recording } from "@/components/community/library";
import { freshToken, Offline } from "@/components/community/offline";
import { sendLanding } from "@/components/community/landings";
import type { SharedLanding } from "@/components/community/sharedLanding";
import { encodeInvite, type Invite } from "@/components/community/invite";
import { gradient } from "@/components/ui/gradient";
import { thresholdFt, type ReplayTrack } from "@/sim/game/replay";
import { GAME_ILS } from "@/sim/world/runways";
import BarCapsule from "../BarCapsule";
import CloseButton from "../landing/CloseButton";
import type { OutsideWeather } from "../outside/scene";
import { INK } from "../theme";
import type { Clip } from "./clip";
import ReplayCanvas, { type ReplayHandle } from "./ReplayCanvas";
import { PlaybackButtons, ReplayMenu, ReplayMode } from "./ReplayTools";
import type { Options } from "./ReplayTools.types";
import { endOf, frameAt, startOf } from "./shot";

const Picture = memo(ReplayCanvas);
const dom = { scrollEnabled: false, style: { flex: 1, backgroundColor: INK.bg } };
const signed = (n: number) => n < 0 ? "−" + Math.abs(n) : String(n);

type Props = {
  archived?: boolean; // opened from Profile → Replays: no Save
  aircraft?: GameAircraft; // a saved recording's; else Home's choice
  livery?: GameLivery; // and its colours
  track: ReplayTrack;
  ghost?: ReplayTrack | null;
  score?: number;
  invite?: Invite;
  replyTo?: Invite; // a friendly match's: the invitation it answers
  landing?: SharedLanding; // the pilot's own: Share replay sends it with the link
  weather: OutsideWeather;
  insets: EdgeInsets;
  onClose: () => void;
};

export default function ReplayOverlay({ archived, aircraft: savedAircraft, livery: savedColours, track, ghost, score, invite, replyTo, landing, weather, insets, onClose }: Props) {
  const view = useRef<ReplayHandle>(null);
  // The exterior: a saved recording's own, else the one chosen on Home
  // (choice.ts), read once so it stays the same while the replay plays.
  const [livery] = useState(() => savedLivery(savedAircraft, savedColours) ?? gameLiveryStore.get());
  const { aircraft } = LIVERY_INFO[livery];
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [technical, setTechnical] = useState(true);
  const [compare, setCompare] = useState(false);
  const [runway, setRunway] = useState(false); // the fixed camera beside the touchdown, else the film's
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clip, setClip] = useState<Clip | null>(null);
  const [notice, setNotice] = useState("");
  const start = startOf(track);
  const end = endOf(track);
  const [{ time, playing, touched }, setProgress] = useState({ time: start, playing: true, touched: false });
  const onProgress = useCallback(async (time: number, playing: boolean, touched: boolean) => {
    setProgress({ time, playing, touched });
  }, []);
  const onReady = useCallback(async (canRecord: boolean) => {
    setSupported(canRecord);
    setState("ready");
  }, []);
  const onFailed = useCallback(async () => {
    setBusy(false);
    setState("failed");
  }, []);
  const onClip = useCallback(async (saved: Clip | null) => {
    setBusy(false);
    setClip(saved);
    setNotice(saved ? "Clip ready · Share from the ••• menu" : "Could not record clip. Try again.");
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => { onClose(); return true; });
    return () => back.remove();
  }, [onClose]);

  const result = score === undefined ? "Touchdown" : score + "/100" + (invite ? " · " + invite.target.g.toFixed(2) + " g" : "");
  const makeOrShareClip = () => {
    if (clip) {
      shareClip(clip.base64, clip.mime).catch(() => setNotice("Could not share clip. Try again."));
    } else {
      setBusy(true);
      view.current?.record(technical);
    }
  };
  // Save to the library (#166, restored 21 Dec 2026): the account's,
  // private at first, when signed in, with a copy here to watch without a
  // connection; else, or when the account cannot be reached, this device's.
  const account = useAccount();
  const router = useRouter();
  const [kept, setKept] = useState(false);
  // The replay's ID there, or null without a connection.
  const saveToAccount = async (owner: string, recording: Recording) => {
    try {
      const { id } = await community<{ id: string }>("saveReplay", await freshToken(account.getToken), recording);
      void keptReplays.add(owner, { id, created: new Date().toISOString(), score, audience: "private" }, recording).catch(() => {});
      return id;
    } catch (e) {
      if (e instanceof Offline) return null;
      throw e;
    }
  };
  const save = async () => {
    setBusy(true);
    setNotice("Saving replay…");
    try {
      const recording: Recording = { track, weather, score, aircraft, livery, flight: invite ? encodeInvite(invite) : undefined };
      const id = account.userId ? await saveToAccount(account.userId, recording) : null;
      if (!id) await saveLocal(recording);
      setKept(true);
      setNotice((id ? "Saved privately" : account.signedIn ? "No connection · Saved on device" : "Saved on device") + " · Profile → Replays");
    } catch (e) { setNotice((e as Error).message); }
    finally { setBusy(false); }
  };
  // The link opens this replay in the other pilot's app (23 Dec 2026, the user).
  const shareReplay = async () => {
    if (!invite || !landing) return;
    setNotice("Preparing the link…");
    setNotice(await shareInvite(invite, { replyTo, landing: await sendLanding(landing), watch: true, thresholdFt: thresholdFt(track, GAME_ILS) }));
  };
  const actions: Options["actions"] = [
    ...(!archived ? [{
      label: kept ? "View replays" : account.signedIn ? "Save privately" : "Save locally",
      icon: kept ? "film" : "bookmark",
      run: () => {
        if (kept) { onClose(); router.push("/replays"); }
        else void save();
      },
    }] as const : []),
    {
      label: runway ? "Follow camera" : "Runway camera",
      icon: runway ? "airplane.arrival" : "binoculars",
      run: () => { view.current?.runway(!runway); setRunway(!runway); setClip(null); setNotice(""); },
    },
    { label: "Reset camera", icon: "viewfinder", run: () => view.current?.centre() },
    ...(ghost ? [{
      label: compare ? "Hide personal best" : "Show personal best",
      icon: "airplane",
      run: () => { view.current?.compare(!compare); setCompare(!compare); },
    }] as const : []),
    ...(supported ? [{
      label: clip ? "Share clip" : "Make clip",
      icon: clip ? "square.and.arrow.up" : "video",
      run: makeOrShareClip,
    }] as const : []),
    ...(invite ? [{
      label: landing ? "Share replay" : "Invite a pilot",
      icon: landing ? "square.and.arrow.up" : "person.badge.plus",
      run: () => { void (landing ? shareReplay() : shareInvite(invite, { replyTo, thresholdFt: thresholdFt(track, GAME_ILS) }).then(setNotice)); },
    }] as const : []),
  ];

  const { width, height } = useWindowDimensions();
  const short = height < 500 && width - insets.left - insets.right >= 540;
  const sides = { paddingLeft: insets.left + 14, paddingRight: insets.right + 14 };
  const contact = track.crashed ? "Crash" : "Touchdown";
  const badge = notice || (busy ? "Recording clip…" : time >= 0 && time < 2.5
    ? contact + (track.sinkFpm > 0 ? " · −" + track.sinkFpm + " fpm" : "")
    : !touched && playing && time < start + 3.5 ? (runway ? "Pinch to zoom" : "Drag to orbit · Pinch to zoom") : compare ? "Comparing personal best" : "");
  const f = frameAt(track, time);
  const tenth = Math.round(time * 10) / 10;
  const timeLabel = (tenth < 0 ? "−" : tenth > 0 ? "+" : "") + Math.abs(tenth).toFixed(1) + " s";
  const buttons = (
    <PlaybackButtons playing={playing} ended={time >= end}
      toggle={() => playing ? view.current?.pause() : view.current?.play(false)}
      restart={() => view.current?.play(true)} touchdown={() => view.current?.seek(0)} />
  );
  const timeline = (
    <View style={styles.timeline}>
      <View style={styles.slider}>
        <Host colorScheme="dark" seedColor={INK.sky} style={styles.host} accessibilityLabel="Replay position">
          <Slider min={start} max={end} value={time} onValueChange={t => view.current?.seek(t)} />
        </Host>
        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.contact, { left: `${100 * -start / (end - start)}%` }]} />
        </View>
      </View>
      <Text style={styles.time} accessibilityLabel={timeLabel + " from " + contact.toLowerCase()}>{timeLabel}</Text>
    </View>
  );
  const figures = technical && (
    <View pointerEvents="none" style={styles.figures}>
      <Figure name="Height" unit="ft" value={f.raFt} />
      <Figure name="Speed" unit="kt" value={f.kt} />
      <Figure name="Vertical speed" unit="fpm" value={Math.round(f.fpm / 10) * 10} />
    </View>
  );

  return (
    <View style={styles.fill} accessibilityViewIsModal>
      {state !== "failed" && (
        <View style={StyleSheet.absoluteFill}>
          <Picture ref={view} livery={livery} track={track} ghost={ghost ?? null} result={result} weather={weather}
            onProgress={onProgress} onClip={onClip} onReady={onReady} onFailed={onFailed} dom={dom} />
        </View>
      )}
      {state !== "ready" && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wait]}>
          {state === "loading" ? <ActivityIndicator color={INK.text} /> : <Text style={styles.message}>Replay unavailable on this device.</Text>}
        </View>
      )}
      <View pointerEvents="box-none" style={[styles.header, sides, { paddingTop: insets.top + 8 }]}>
        <CloseButton onPress={onClose} label={archived ? "Close the replay" : "Back to the debrief"} />
        {state === "ready" && !busy && (
          <>
            <ReplayMode technical={technical} change={next => {
              if (next !== technical) { setTechnical(next); setClip(null); setNotice(""); }
            }} />
            <BarCapsule height={44}><ReplayMenu actions={actions} /></BarCapsule>
          </>
        )}
      </View>
      {state === "ready" && !!badge && (
        <View pointerEvents="none" style={[styles.badge, { top: insets.top + 64 }]}>
          <BarCapsule height={35} style={{ paddingHorizontal: 15 }}>
            <Text accessibilityLiveRegion="polite" style={styles.message}>{badge}</Text>
          </BarCapsule>
        </View>
      )}
      {state === "ready" && !busy && (
        <View pointerEvents="box-none" style={[styles.bottom, sides, { paddingBottom: Math.max(8, insets.bottom) }]}>
          <View pointerEvents="none" style={styles.shade} />
          {short ? (
            <View pointerEvents="box-none" style={styles.wide}>
              {buttons}
              <View pointerEvents="box-none" style={{ flex: 1 }}>{timeline}</View>
              {technical && <View pointerEvents="none" style={{ flex: 1.6 }}>{figures}</View>}
            </View>
          ) : (
            <View pointerEvents="box-none" style={styles.stack}>
              {figures}
              {timeline}
              {buttons}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function Figure({ name, unit, value }: { name: string; unit: string; value: number }) {
  return (
    <View style={styles.figure}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{name}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>{signed(value)} <Text style={styles.unit}>{unit}</Text></Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, backgroundColor: INK.bg, ...(Platform.OS === "web" && { zIndex: 10 }) },
  wait: { alignItems: "center", justifyContent: "center", backgroundColor: INK.bg },
  header: {
    position: "absolute", left: 0, right: 0, top: 0, paddingBottom: 26,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    ...gradient("linear-gradient(180deg, rgba(0,0,0,0.52), rgba(0,0,0,0))"),
  },
  badge: { position: "absolute", alignSelf: "center" },
  message: { color: INK.text, fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center" },
  shade: {
    ...StyleSheet.absoluteFill, top: -60,
    ...gradient("linear-gradient(0deg, rgba(0,0,0,0.92), rgba(0,0,0,0.64) 50%, rgba(0,0,0,0))"),
  },
  wide: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%", maxWidth: 960 },
  stack: { alignItems: "center", width: "100%", maxWidth: 520, gap: 4 },
  figures: { flexDirection: "row", width: "100%" },
  figure: { flex: 1, alignItems: "center", gap: 2 },
  label: { color: INK.text2, fontSize: 13, fontWeight: "500" },
  value: { color: INK.text, fontWeight: "600", fontSize: 22, fontVariant: ["tabular-nums"] },
  unit: { fontSize: 13, color: INK.text2 },
  timeline: { flexDirection: "row", alignItems: "center", width: "100%", gap: 6 },
  slider: { flex: 1 },
  host: { height: 44, justifyContent: "center" },
  track: { position: "absolute", left: 12, right: 12, bottom: 1 },
  contact: { width: 3, height: 7, borderRadius: 2, backgroundColor: INK.sunlit },
  time: { color: INK.text, fontVariant: ["tabular-nums"], fontWeight: "600", fontSize: 14, textAlign: "right", width: 59 },
});
