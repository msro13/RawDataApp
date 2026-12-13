// Mounted once, inside the account's provider (app/_layout.tsx): whenever
// the pilot is signed in and the best Challenge or the username changes,
// the ranking hears of it, a moment after the last change (Profile saves
// the username as it is typed: one send for the name, not one a letter).
// The Daily Challenge's best of today and yesterday the same (daily.ts,
// 13 Dec 2026). Draws nothing.
import { useEffect, useRef } from "react";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { useTesterProfile } from "@/components/tester/store";

import { dailyBest, openDays, syncDaily } from "./daily";
import { bestRanked } from "./ranking";
import { syncRanking } from "./sync";

export default function RankingSync() {
  const account = useAccount();
  const name = useTesterProfile()?.username ?? null;
  const history = landingHistoryStore.use() ?? [];
  const bestId = bestRanked(history)?.id ?? null;
  const dailyIds = openDays()
    .map((d) => dailyBest(history, d)?.id ?? "")
    .join("|");
  // Clerk hands a new getToken each render: the latest is used, not watched.
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId } = account;
  useEffect(() => {
    if (!userId || !bestId || !name) return;
    const t = setTimeout(() => void syncRanking({ userId, name, getToken: () => getToken.current() }), SETTLE_MS);
    return () => clearTimeout(t);
  }, [userId, bestId, name]);
  useEffect(() => {
    if (!userId || !name || dailyIds === "|") return;
    const t = setTimeout(() => void syncDaily({ userId, name, getToken: () => getToken.current() }), SETTLE_MS);
    return () => clearTimeout(t);
  }, [userId, dailyIds, name]);
  return null;
}

const SETTLE_MS = 1200;
