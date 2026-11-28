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

// The username after signing in later, from Profile or the Ranking (28 Nov
// 2026: it stayed "Pilot" on the ranking): the default gives way to the
// account's first name; a name the pilot chose stays.
export function nameAfterSignIn(current: string, firstName: string | null | undefined): string {
  return current === DEFAULT_USERNAME ? usernameFromName(firstName) : current;
}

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
