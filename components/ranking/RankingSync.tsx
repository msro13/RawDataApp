// Mounted once, inside the account's provider (app/_layout.tsx): whenever
// the pilot is signed in and the best Challenge or the username changes,
// the ranking hears of it. Draws nothing.
import { useEffect, useRef } from "react";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { useTesterProfile } from "@/components/tester/store";

import { bestRanked } from "./ranking";
import { syncRanking } from "./sync";

export default function RankingSync() {
  const account = useAccount();
  const name = useTesterProfile()?.username ?? null;
  const bestId = bestRanked(landingHistoryStore.use() ?? [])?.id ?? null;
  // Clerk hands a new getToken each render: the latest is used, not watched.
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId } = account;
  useEffect(() => {
    if (userId && bestId && name) void syncRanking({ userId, name, getToken: () => getToken.current() });
  }, [userId, bestId, name]);
  return null;
}
