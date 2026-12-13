// The sign-in offered after the first landing (13 Dec 2026, the plan's "Fun
// and progression" row, Phase 2): the onboarding's Fly goes straight into
// the Career's first level, and the sign-in sheet follows it, the pilot's
// figure on it, once; Home opens it as it comes back into view. Kept on
// the device (components/storage/textStore).
import { readText, writeText } from "@/components/storage/textStore";

const NAME = "first-flight.json";

// Due once the device has more landings than it had at the onboarding's Fly.
export const signInOfferDue = (landings: number): boolean => {
  try {
    const o = JSON.parse(readText(NAME) ?? "null");
    return o?.offer === true && landings > (Number.isFinite(o.after) ? o.after : 0);
  } catch {
    return false;
  }
};

// `after`: the landings kept when Fly was pressed; null, offered no more.
export const setSignInOffer = (after: number | null) => writeText(NAME, JSON.stringify(after === null ? { offer: false } : { offer: true, after }));

// The sheet's words, the first landing's load factor in them.
export const signInLead = (g: string | null) =>
  g ? `${g} with help. Fly the Challenge without it, on the world ranking.` : "Fly the Challenge on the world ranking: the softest touchdown wins.";
