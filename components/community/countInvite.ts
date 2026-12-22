// Adds one to an invitation step's daily total (counts.ts says which steps,
// and what is and is not sent). Never throws and never waits: a count lost
// offline is lost.
import { Platform } from "react-native";

import { API_URL } from "@/components/account/config";
import { readText, writeText } from "@/components/storage/textStore";

import { countKey, countsHere, firstTime, parseSeen, seenText, type InviteEvent } from "./counts";

const NAME = "invite-counts.json";
let seen: string[] | undefined;

export function countInvite(event: InviteEvent, flight?: string): void {
  if (!API_URL || !countsHere({ dev: __DEV__, host: Platform.OS === "web" ? location.host : undefined })) return;
  const key = countKey(event, flight);
  if (key) {
    const next = firstTime((seen ??= parseSeen(readText(NAME))), key);
    if (!next) return;
    seen = next;
    writeText(NAME, seenText(next));
  }
  // No body and no headers of ours: a plain request, which a browser sends
  // without asking the server first, and finishes when Get Runway 35 leaves
  // the page.
  void fetch(API_URL + "/api/invites/" + event, { method: "POST", keepalive: true }).catch(() => {});
}
