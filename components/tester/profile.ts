// The beta tester's profile, made by the onboarding (app/onboarding.tsx)
// and kept on the device: their username, the aircraft they fly now and
// their seat (decided 12 Nov 2026, the user).
//
// The onboarding asks nothing (21 Nov 2026, the user): the username is the
// first name of the Apple or Google account signed in with
// (usernameFromName), else DEFAULT_USERNAME (Skip, Not now, or no name); it
// and the aircraft and the seat are changed in Profile. Unanswered, the
// aircraft and the seat stay null: nothing the tester did not choose is
// recorded as their answer (the design critique of 14 Nov 2026). It asks
// for no PIN (20 Nov 2026): profiles saved before then carried a salted
// hash of a 4-digit PIN, kept for accounts that never came; it is left out
// when read, and the store writes the profile again without it (store.ts).

export const AIRCRAFT = ["A320", "A330", "A340", "A350", "A380", "None", "Others"] as const;
export type Aircraft = (typeof AIRCRAFT)[number];

export const ROLES = ["FO", "Captain", "Others"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = { FO: "First Officer", Captain: "Captain", Others: "Other" };

// The aircraft as Settings lists it.
export const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

// Profile's line under the name: what they fly and from which seat, as far
// as they said ("Airbus A320 · First Officer"); null when they said neither.
export function pilotLine(p: Pick<TesterProfile, "aircraft" | "role">): string | null {
  const parts = [
    p.aircraft && p.aircraft !== "None" && p.aircraft !== "Others" ? `Airbus ${p.aircraft}` : null,
    p.role && p.role !== "Others" ? ROLE_NAME[p.role] : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export type TesterProfile = {
  v: 1;
  username: string;
  aircraft: Aircraft | null; // null: not answered (the onboarding skipped)
  role: Role | null;
  createdAt: string; // ISO 8601
};

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const USERNAME = /^[A-Za-z0-9._-]+$/;
// A skipped username's: "Hi, Pilot" on Home.
export const DEFAULT_USERNAME = "Pilot";

// Why a username cannot be used, or null when it can.
export function usernameProblem(name: string): string | null {
  const n = name.trim();
  if (n.length < USERNAME_MIN) return `At least ${USERNAME_MIN} characters`;
  if (n.length > USERNAME_MAX) return `At most ${USERNAME_MAX} characters`;
  if (!USERNAME.test(n)) return "Letters, numbers, dots, dashes and underscores only";
  return null;
}

export type ProfileInput = { username: string; aircraft: Aircraft | null; role: Role | null };

export function newProfile(input: ProfileInput, now = new Date()): TesterProfile {
  const problem = usernameProblem(input.username);
  if (problem) throw new Error(`Username: ${problem}`);
  return {
    v: 1,
    username: input.username.trim(),
    aircraft: input.aircraft,
    role: input.role,
    createdAt: now.toISOString(),
  };
}

// A username from the first name an Apple or Google account gives: its
// letters, without accents, at most USERNAME_MAX of them; DEFAULT_USERNAME
// when that leaves fewer than USERNAME_MIN (or there is no name).
export function usernameFromName(name: string | null | undefined): string {
  const letters = (name ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, USERNAME_MAX);
  return letters.length >= USERNAME_MIN ? letters : DEFAULT_USERNAME;
}

// The name an account carries (28 Nov 2026, the user: the name should be
// right the moment one signs in, on every device): the one the pilot chose
// in the app, kept on the account (Clerk's unsafe metadata, ACCOUNT_NAME_KEY),
// else the account's first name, else none. Google always gives a first
// name; Apple only the first time an Apple ID signs in to the app, so an
// account made later has none.
export const ACCOUNT_NAME_KEY = "username";
export function keptAccountName(meta: unknown): string | null {
  const kept = meta && typeof meta === "object" ? (meta as Record<string, unknown>)[ACCOUNT_NAME_KEY] : undefined;
  return typeof kept === "string" && usernameProblem(kept) === null ? kept.trim() : null;
}
export function accountUsername(meta: unknown, firstName: string | null | undefined): string | null {
  const kept = keptAccountName(meta);
  if (kept) return kept;
  const fromName = usernameFromName(firstName);
  return fromName === DEFAULT_USERNAME ? null : fromName;
}

// The username once signed in (28 Nov 2026: it stayed "Pilot" on the
// ranking): the default gives way to the account's name; a name the pilot
// chose stays (the user's choice of that day).
export function nameAfterSignIn(current: string, accountName: string | null): string {
  return current === DEFAULT_USERNAME && accountName ? accountName : current;
}

// Signed in still "Pilot", to an account with no name: the sign-in sheet
// asks for one (the user's choice of 28 Nov 2026).
export const asksForName = (current: string, accountName: string | null) => current === DEFAULT_USERNAME && accountName === null;

const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

// The saved text, or null when there is none or it cannot be read (the
// onboarding then runs again). Only the profile's own fields come back: an
// earlier PIN's salt and hash stay behind.
export function parseProfile(text: string | null): TesterProfile | null {
  if (!text) return null;
  try {
    const p = JSON.parse(text) as Record<string, unknown>;
    if (
      p === null ||
      typeof p !== "object" ||
      p.v !== 1 ||
      typeof p.username !== "string" ||
      usernameProblem(p.username) !== null ||
      !(p.aircraft === null || oneOf(AIRCRAFT, p.aircraft)) ||
      !(p.role === null || oneOf(ROLES, p.role)) ||
      typeof p.createdAt !== "string"
    ) {
      return null;
    }
    return { v: 1, username: p.username, aircraft: p.aircraft, role: p.role, createdAt: p.createdAt };
  } catch {
    return null;
  }
}

// The profile as it is saved ("" for none).
export const profileText = (p: TesterProfile | null) => (p ? JSON.stringify(p) : "");

// What they fly, as a line under the name: "A320 · First Officer"; what
// is answered of it, or null when nothing is (the onboarding skipped).
export function seatLine(p: Pick<TesterProfile, "aircraft" | "role">): string | null {
  const aircraft = p.aircraft === null ? null : p.aircraft === "None" ? "Not flying now" : p.aircraft === "Others" ? "Other aircraft" : p.aircraft;
  const parts = [aircraft, p.role === null ? null : ROLE_NAME[p.role]].filter((s): s is string => s !== null);
  return parts.length > 0 ? parts.join(" · ") : null;
}
