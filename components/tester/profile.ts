// The beta tester's profile, made by the onboarding (app/onboarding.tsx)
// and kept on the device: the username they want, the aircraft they fly
// now and their seat. Nothing leaves the phone yet (decided 12 Nov 2026,
// the user: the Cloudflare server is not reachable, so a seamless
// onboarding for testers instead).
//
// The onboarding can be skipped, and it asks for no PIN (decided 20 Nov
// 2026, the user: a Skip button straight to Home, and no PIN). Skipped, the
// username is DEFAULT_USERNAME unless a usable one was typed, and the
// aircraft and the seat stay unanswered (null) until Profile sets them:
// nothing the tester did not choose is recorded as their answer (the design
// critique of 14 Nov 2026). Profiles saved before then carried a salted
// hash of a 4-digit PIN, kept for accounts that never came: it is left out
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

// The onboarding skipped wherever the tester is in it: what they have
// answered, and the default name for a username that cannot be used.
export function skippedProfile(input: ProfileInput, now = new Date()): TesterProfile {
  return newProfile({ ...input, username: usernameProblem(input.username) === null ? input.username : DEFAULT_USERNAME }, now);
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
