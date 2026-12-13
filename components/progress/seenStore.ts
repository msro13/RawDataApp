// The badges the pilot has seen on Profile (13 Dec 2026, the plan's "Fun
// and progression" row): the only progress kept rather than worked out, so
// a badge earned away from a report (a quiz, an interview) is marked new
// until Profile has shown it.
import { createStore } from "@/components/storage/store";
import { BADGES, type BadgeId } from "@/data/badges";

const isBadge = (v: unknown): v is BadgeId => BADGES.some((b) => b.id === v);

export function parseSeen(text: string | null): BadgeId[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    return Array.isArray(o) ? o.filter(isBadge) : null;
  } catch {
    return null;
  }
}

export const seenBadgesStore = createStore<BadgeId[]>("badges-seen.json", parseSeen, [], (v) => JSON.stringify(v));

// The earned ones not yet seen.
export const unseen = (earned: ReadonlySet<BadgeId>, seen: readonly BadgeId[] | undefined): BadgeId[] =>
  [...earned].filter((b) => !(seen ?? []).includes(b));

export function markSeen(earned: ReadonlySet<BadgeId>): void {
  const seen = seenBadgesStore.get();
  if ([...earned].every((b) => seen.includes(b))) return;
  seenBadgesStore.set([...new Set([...seen, ...earned])]);
}
