// What the invitations come to (21 Dec 2026, the user: the invite loop),
// so its targets (docs/community.md) can be checked: a daily total for each
// step on our own server (server/ranking/invites.ts). Nothing about the
// pilot, the device or the landing is sent; what this device has counted
// already is remembered on the device only. Pure; sent by countInvite.ts.
import { webOrigin } from "./invite";

export const INVITE_EVENTS = [
  "sender", // a device's first invitation: how many pilots send one
  "sent", // every invitation sent
  "opened", // a link opened
  "flown", // its flight finished, however it ended
  "replied", // the result sent back
  "get", // Get Runway 35 tapped
] as const;
export type InviteEvent = (typeof INVITE_EVENTS)[number];

export const SEEN_MAX = 100;

// What an event is remembered by, so a retry or a reload is not counted
// again: the link it is about, or itself; null for one counted every time.
export function countKey(event: InviteEvent, flight = ""): string | null {
  if (event === "sent") return null;
  return event === "sender" ? event : event + ":" + flight;
}

// The list with `key` on it, or null when it is there already. The oldest
// links are forgotten first, that a pilot has sent one never.
export function firstTime(seen: string[], key: string): string[] | null {
  if (seen.includes(key)) return null;
  const sender = seen.filter((k) => k === "sender");
  const links = [...seen.filter((k) => k !== "sender"), key];
  return [...sender, ...links.slice(sender.length - SEEN_MAX)];
}

export const seenText = (seen: string[]) => JSON.stringify({ v: 1, seen });
export function parseSeen(text: string | null): string[] {
  try {
    const o = JSON.parse(text ?? "null");
    return o?.v === 1 && Array.isArray(o.seen) && o.seen.every((k: unknown) => typeof k === "string") ? o.seen : [];
  } catch {
    return [];
  }
}

// The app itself and the site at its own address; not development, a
// branch's preview or a copy served here.
export const countsHere = (a: { dev: boolean; host?: string }) => !a.dev && (a.host === undefined || webOrigin === "https://" + a.host);
