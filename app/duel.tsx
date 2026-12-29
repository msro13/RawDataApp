// A shared landing, from its link (/duel): the report as its pilot saw it,
// with the replay and Fly this challenge (23 Dec 2026, the user: a colleague
// presses the link, "the app will open in his phone and he will see a
// detailed report of the landing"), the replay first when it was shared from
// there. In the app through iOS's universal links (community/appLinks.ts),
// else in the browser. A link without its landing (an older one, or one
// that could not be uploaded), and Pass the controls, show the score to
// beat on a card, as every link did before.
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { countInvite } from "@/components/community/countInvite";
import { decodeInvite, describe, encodeInvite, landingId, senderName, WATCH, type Invite } from "@/components/community/invite";
import { fetchLanding, type Fetched } from "@/components/community/landings";
import OpenInApp from "@/components/community/OpenInApp";
import { reportOf, scoredToday, type SharedLanding } from "@/components/community/sharedLanding";
import ChallengeReport from "@/components/flightgame/landing/ChallengeReport";
import ReplayOverlay from "@/components/flightgame/replay/ReplayOverlay";
import { LIGHT } from "@/components/flightgame/theme";
import { AlwaysDark, lookStyles, useLook } from "@/components/ui/scheme";
import { IconTile } from "@/components/tester/Cards";
import { useTesterProfile } from "@/components/tester/store";
import { ACTIVITIES } from "@/components/ui/activities";
import { gradient } from "@/components/ui/gradient";
import { PillButton } from "@/components/ui/Ink";
import PageHead from "@/components/PageHead";
import { flareFtOf } from "@/sim/aircraft/profiles/game";
import { useHydrated } from "@/components/ui/useHydrated";

type Params = { flight: string; pass?: string; from?: string; landing?: string; view?: string };

export default function Duel() {
  const s = useStyles();
  const params = useLocalSearchParams<Params>();
  const ready = useHydrated();
  return <View style={s.fill}>
    <PageHead title="Your controls · Runway 35" description="Can you beat this landing? Fly in your browser without signing in." />
    {/* Another link opened over this one starts anew. */}
    {ready && <Shared key={JSON.stringify([params.flight, params.landing, params.view, params.from, params.pass])} {...params} />}
  </View>;
}

function Shared({ flight, pass, from: sender, landing: kept, view }: Params) {
  const { HOME } = useLook();
  const s = useStyles();
  const router = useRouter();
  const profile = useTesterProfile();
  const invite = decodeInvite(flight);
  const from = senderName(sender);
  const id = invite && !pass ? landingId(kept) : null;
  const [landing, setLanding] = useState<Fetched | "loading" | null>(id ? "loading" : null);
  const [attempt, setAttempt] = useState(0);
  const [seen, setSeen] = useState(false); // a replay without its figures, watched: the card after it
  // Opened from a link, not handed over on the sender's own device.
  const opened = invite && !pass ? flight : null;
  useEffect(() => { if (opened) countInvite("opened", opened); }, [opened]);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    void fetchLanding(id, flight).then((l) => { if (alive) setLanding(l); });
    return () => { alive = false; };
  }, [id, flight, attempt]);

  const close = () => router.canGoBack() ? router.back() : router.replace("/");
  const facts = landing && typeof landing === "object" ? landing.facts : undefined;
  const beat = invite && facts ? scoredToday(invite, facts) : invite; // the landing to beat
  const fly = () => {
    const to = { pathname: "/flightgame/play", params: { mode: "match", flight: beat ? encodeInvite(beat) : flight, ...(from ? { from } : {}), ...(pass ? { pass } : {}) } } as const;
    // A link opened over a flight takes its place, not a second game over
    // it; the pilot who passed the controls comes back to their report.
    if (pass) router.replace(to);
    else router.dismissTo(to);
  };
  if (beat && landing && typeof landing === "object" && !seen)
    return <Landing invite={beat} landing={landing} from={from} watch={view === WATCH} onFly={fly} onClose={close} onSeen={() => setSeen(true)} />;
  return <SafeAreaView style={s.fill}>
    <ScrollView contentContainerStyle={s.wrap}>
      <View style={[s.card, gradient(LIGHT.sunset)]}>
        <View style={s.head}>
          <IconTile icon={ACTIVITIES.challenge.icon} hue={ACTIVITIES.challenge.hue} size={56} />
          <Text style={s.brand}>{invite && from ? from + " challenges you" : "Runway 35 challenge"}</Text>
          <Text accessibilityRole="header" style={s.title}>{invite ? "Your controls" : "Challenge unavailable"}</Text>
        </View>
        {invite ? <>
          <Text style={s.detail}>{describe(invite)}</Text>
          <Text style={s.score}>{invite.target.score}/100</Text>
          <Text style={s.detail}>{from ? from + "’s score" : "Score"} to beat · {invite.target.g.toFixed(2)} g</Text>
          <Text style={s.small}>Touchdown {invite.target.distance} m past the threshold · {(Math.abs(invite.target.centre) / 100).toFixed(2)} m from centreline</Text>
          {landing === "loading" && <View style={s.loading}>
            <ActivityIndicator color={HOME.text2} />
            <Text accessibilityLiveRegion="polite" style={s.small}>Loading the report and the replay…</Text>
          </View>}
          {landing === "gone" && <Text style={s.small}>The report and the replay are no longer available.</Text>}
          {landing === "offline" && <>
            <Text accessibilityLiveRegion="polite" style={s.small}>The report and the replay could not be loaded.</Text>
            <PillButton small dark title="Try again" onPress={() => { setLanding("loading"); setAttempt(n => n + 1); }} />
          </>}
          <Text style={s.detail}>Highest landing score wins. Hand-flown touchdowns only. Unlimited retries.</Text>
          <PillButton title="Fly this challenge" onPress={fly} />
          <Text style={s.small}>{pass ? "Hand over the device. This flight won’t change your profile." : "Friendly match · No sign-in or public ranking"}</Text>
          {!pass && <OpenInApp />}
        </> : <>
          <Text style={s.detail}>This link is incomplete or has expired. Ask for a new link to fly the same conditions, or start a fresh landing.</Text>
          <PillButton title={profile ? "Fly the Challenge" : "Start your first landing"} onPress={() => {
            if (profile) router.dismissTo({ pathname: "/flightgame/play", params: { mode: "landing" } });
            else router.replace("/onboarding");
          }} />
        </>}
        <PillButton dark small title={router.canGoBack() ? "Back" : "Explore Runway 35"} onPress={close} />
      </View>
    </ScrollView>
  </SafeAreaView>;
}

// The report and the replay, one opening the other. A replay shared from
// the library has no figures for a report: the card follows it.
function Landing({ invite, landing, from, watch, onFly, onClose, onSeen }: {
  invite: Invite; landing: SharedLanding; from: string | null; watch: boolean; onFly: () => void; onClose: () => void; onSeen: () => void;
}) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { facts, track, weather, aircraft, livery } = landing;
  const [watching, setWatching] = useState(watch);
  const { target } = invite;
  const watched = () => facts ? setWatching(false) : onSeen();
  if (!facts || watching) return <Modal visible supportedOrientations={["portrait", "landscape"]} onRequestClose={watched}>
    <AlwaysDark>
    <ReplayOverlay archived track={track} weather={weather} aircraft={aircraft} livery={livery} score={target.score}
      insets={{ ...insets, bottom: insets.bottom + 56 }} onClose={watched} />
    <View style={[s.fly, { bottom: insets.bottom + 5 }]}>
      <PillButton small title={"Fly this challenge · Beat " + target.score + "/100"} onPress={() => { watched(); onFly(); }} />
    </View>
    </AlwaysDark>
  </Modal>;
  return <ChallengeReport
    kicker={from ? from + "’s landing" : "A shared landing"}
    contest
    report={reportOf(facts)}
    touchdown={facts.touchdown}
    peakG={facts.peakG}
    bounced={false}
    subtitle={describe(invite)}
    newBest={false}
    track={track}
    flareFt={flareFtOf(aircraft)}
    words={{
      headline: "Can you beat this landing?",
      tip: "Same conditions. Fly by hand as often as you like. Highest score wins. No sign-in needed.",
    }}
    detailed
    extra={<OpenInApp />}
    insets={insets}
    onClose={onClose}
    actions={[
      { label: "Replay", icon: "play-arrow", onPress: () => setWatching(true) },
      { label: "Fly to beat " + target.score, onPress: onFly, primary: true },
    ]}
  />;
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  fill: { flex: 1, backgroundColor: HOME.backdrop },
  wrap: { flexGrow: 1, justifyContent: "center", padding: 18 },
  card: { borderRadius: HOME.cardRadius, backgroundColor: HOME.card, alignSelf: "center", borderCurve: "continuous", maxWidth: 440, width: "100%", padding: 22, gap: 18 },
  head: { alignItems: "center", gap: 8 },
  brand: { color: HOME.sunlit, fontSize: 15, textAlign: "center", fontWeight: "600", marginTop: 4 },
  title: { color: HOME.text, fontSize: 34, fontWeight: "700", letterSpacing: -0.6, textAlign: "center" },
  score: { color: HOME.text, fontSize: 60, fontWeight: "800", letterSpacing: -2, textAlign: "center" },
  detail: { color: HOME.text2, fontSize: 17, lineHeight: 23, textAlign: "center" },
  small: { color: HOME.text2, fontSize: 15, lineHeight: 20, textAlign: "center" },
  loading: { gap: 8 },
  fly: { position: "absolute", alignSelf: "center", zIndex: 11 },
}));
