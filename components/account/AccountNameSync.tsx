// Mounted once beside RankingSync (app/_layout.tsx): keeps the username
// and the account's name in step (28 Nov 2026, the user: the name should
// be right at once, signed in or renamed). Draws nothing.
// - Signed in still "Pilot", the username takes the account's name as soon
//   as it is known (whichever way the sign-in came, however late the
//   account's details load); a name the pilot chose stays.
// - A username changed on this device is kept on the account a moment
//   after the last change, so the pilot's other devices take it when they
//   sign in. Only changes made here go up: two devices with names of their
//   own never undo each other.
// Off iOS there is no account (useAccount.ts), and it does nothing.
import { useEffect, useRef } from "react";

import { DEFAULT_USERNAME } from "@/components/tester/profile";
import { adoptAccountName, useTesterProfile } from "@/components/tester/store";

import { useAccount } from "./useAccount";

const KEEP_AFTER_MS = 1500;

export default function AccountNameSync() {
  const account = useAccount();
  const username = useTesterProfile()?.username ?? null;
  const { signedIn, accountName } = account;
  // The latest of these, used, not watched (Clerk hands new ones each render).
  const latest = useRef(account);
  useEffect(() => {
    latest.current = account;
  });

  useEffect(() => {
    if (signedIn && username !== null && accountName) adoptAccountName(accountName);
  }, [signedIn, username, accountName]);

  const before = useRef(username);
  useEffect(() => {
    const was = before.current;
    before.current = username;
    // Not a change: the profile loading (was none), or the same name.
    if (!signedIn || was === null || !username || username === was || username === DEFAULT_USERNAME) return;
    const t = setTimeout(() => {
      const a = latest.current;
      if (a.signedIn && a.keptName !== username) void a.saveAccountName(username).catch(() => {});
    }, KEEP_AFTER_MS);
    return () => clearTimeout(t);
  }, [signedIn, username]);

  return null;
}
