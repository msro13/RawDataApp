import React, { useState } from "react";
import { Text, View } from "react-native";
import { useAccount } from "@/components/account/useAccount";
import { useTesterProfile } from "@/components/tester/store";
import { useLook } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";
import { eventPoints, eventValue, weeklyEvent, type Attempt } from "@/sim/game/events";
import { community } from "./api";
import type { Result, Round } from "./invite";

export function EventResult({ round, result, stable, why, previous }: {
  round: Round; result?: Result; stable: boolean; why?: string | null; previous: Attempt[];
}) {
  const { HOME } = useLook();
  const account = useAccount();
  const name = useTesterProfile()?.username;
  const [state, setState] = useState({ pending: false, done: false, message: "" });
  const index = round.challenge ? 0 : weeklyEvent(round.week!).index;
  const runs = result ? [...(index === 3 ? previous : []), { score: result.score, centre: result.centre, stable }] : [];
  const points = eventPoints(index, runs);
  const send = async () => {
    setState({ pending: true, done: false, message: "" });
    try {
      const { improved } = await community<{ improved: boolean }>("submit", await account.getToken(), {
        name, week: round.week, board: round.board, custom: round.challenge ? "1" : "0", flight: round.challenge, runs,
      });
      setState({ pending: false, done: true, message: improved ? "New weekly best" : "Your better result stays on the board" });
    } catch (e) { setState({ pending: false, done: false, message: (e as Error).message }); }
  };
  const place = round.board === "public" ? "public" : "crew";
  return <View style={{ alignSelf: "stretch", gap: 9, paddingVertical: 10 }}>
    <Text style={{ color: HOME.sunlit, fontWeight: "600", textAlign: "center" }}>
      {!result ? "No entry · " + (why ?? "try again") : points === null ? runs.length + "/3 · Fly again to continue" :
        "This week · " + eventValue(index, points)}
    </Text>
    {points !== null && !state.done && (account.signedIn && name ?
      <PillButton small dark disabled={state.pending} title={state.pending ? "Sending…" : "Post to " + place + " board as " + name} onPress={send} /> :
      <Text style={{ color: HOME.text2, textAlign: "center" }}>Practice flight · Sign in on iPhone or iPad before flying to enter.</Text>)}
    {state.message ? <Text accessibilityLiveRegion="polite" style={{ color: HOME.text, textAlign: "center" }}>{state.message}</Text> : null}
  </View>;
}
