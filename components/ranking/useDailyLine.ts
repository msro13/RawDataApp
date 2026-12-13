// The Daily Challenge report's line for the day's board (13 Dec 2026): the
// place once the server has the day's best ("Today: 12th of 48"), a
// sign-in to be on it, or why this landing does not count; tapped, the
// sign-in. RankingSync sends the best as the landing is kept.
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";

import { dailyStandingStore, todaysStanding } from "./daily";
import { ordinal } from "./ranking";

export function useDailyLine(check: { g: number | null; why: string | null } | null): { line: string; onPress?: () => void } {
  const router = useRouter();
  const account = useAccount();
  const standing = todaysStanding(dailyStandingStore.use(), account.userId);
  if (!check) return { line: "" };
  if (check.g === null) return { line: `Not for today's board: ${check.why ?? "it does not count"}` };
  if (!account.available) return { line: "Today's board: pilots signed in on an iPhone or iPad" };
  if (!account.signedIn) return { line: "Sign in to be on today's board", onPress: () => router.push("/account") };
  return { line: standing ? `Today: ${ordinal(standing.me.position)} of ${standing.total}` : "Today's board: on its way" };
}
