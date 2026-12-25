// Mounted once beside RankingSync (app/_layout.tsx): keeps the account's
// replays on the device, to watch without a connection (25 Dec 2026, the
// user), those saved on the pilot's other devices or before this version
// too. Once a launch and a sign-in; the Replays page does it again. Signing
// out, or deleting the account, removes them. Best effort. Draws nothing.
import { useEffect, useRef } from "react";

import { useAccount } from "@/components/account/useAccount";

import { community } from "./api";
import { keptReplays } from "./keptStore";
import type { Entry, Recording } from "./library";
import { freshToken } from "./offline";

export default function ReplaySync() {
  const { loaded, userId, getToken } = useAccount();
  const token = useRef(getToken);
  useEffect(() => { token.current = getToken; });
  useEffect(() => {
    if (!loaded) return; // no connection, perhaps: they stay
    if (!userId) return keptReplays.clear();
    keptReplays.signedIn(userId);
    let alive = true;
    const run = async () => {
      const { items } = await community<{ items: Entry[] }>("library", await freshToken(token.current));
      if (alive) await keptReplays.sync(userId, items, async (id) =>
        community<Recording>("replay?id=" + encodeURIComponent(id), await freshToken(token.current)));
    };
    void run().catch(() => {});
    return () => { alive = false; };
  }, [loaded, userId]);
  return null;
}
