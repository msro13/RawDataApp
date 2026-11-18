// The beta tester's profile, made by the onboarding (app/onboarding.tsx)
// and kept on the device: the username they want, the aircraft they fly
// now and their seat.
//
// The 4-digit PIN of the first onboardings is gone (decided 18 Nov 2026,
// the user): it was kept only "for the account to come", and the account
// is now Clerk's (components/account, iOS only). Profiles saved with one
// still read; the PIN's hash is dropped from them.
//
// On iOS a signed-in tester's profile is also kept on their Clerk account
// (`cloudProfile`, in the user's metadata), so it comes back after a
// reinstall or on another iPhone.
export const AIRCRAFT = ["A320", "A330", "A340", "A350", "A380", "None", "Others"] as const;
export type Aircraft = (typeof AIRCRAFT)[number];

export const ROLES = ["FO", "Captain", "Others"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = { FO: "First Officer", Captain: "Captain", Others: "Other" };

export type TesterProfile = {
  v: 1;
  username: string;
  aircraft: Aircraft;
  role: Role;
  createdAt: string; // ISO 8601
};

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const USERNAME = /^[A-Za-z0-9._-]+$/;

// Why a username cannot be used, or null when it can.
export function usernameProblem(name: string): string | null {
  const n = name.trim();
  if (n.length < USERNAME_MIN) return `At least ${USERNAME_MIN} characters`;
  if (n.length > USERNAME_MAX) return `At most ${USERNAME_MAX} characters`;
  if (!USERNAME.test(n)) return "Letters, numbers, dots, dashes and underscores only";
  return null;
}

export type ProfileInput = { username: string; aircraft: Aircraft; role: Role };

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

const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

// A profile from anything: the saved text's object, or the copy on the
// Clerk account. Only the fields it knows are kept (an old file's PIN hash
// is dropped).
export function profileFrom(v: unknown): TesterProfile | null {
  if (typeof v !== "object" || v === null) return null;
  const p = v as Partial<Record<keyof TesterProfile, unknown>>;
  if (
    p.v !== 1 ||
    typeof p.username !== "string" ||
    usernameProblem(p.username) !== null ||
    !oneOf(AIRCRAFT, p.aircraft) ||
    !oneOf(ROLES, p.role) ||
    typeof p.createdAt !== "string" ||
    Number.isNaN(Date.parse(p.createdAt))
  ) {
    return null;
  }
  return { v: 1, username: p.username.trim(), aircraft: p.aircraft, role: p.role, createdAt: p.createdAt };
}

// The saved text, or null when there is none or it cannot be read (the
// onboarding then runs again).
export function parseProfile(text: string | null): TesterProfile | null {
  if (!text) return null;
  try {
    return profileFrom(JSON.parse(text));
  } catch {
    return null;
  }
}

// The copy on the Clerk account: the key in the user's metadata, and
// whether the copy there needs updating from the device's.
export const CLOUD_KEY = "tester";
export function cloudProfile(metadata: Record<string, unknown> | null | undefined): TesterProfile | null {
  return profileFrom(metadata?.[CLOUD_KEY]);
}
export const sameProfile = (a: TesterProfile | null, b: TesterProfile | null) =>
  a === b || (a !== null && b !== null && JSON.stringify(profileFrom(a)) === JSON.stringify(profileFrom(b)));

// The aircraft as a line under the name: "A320 · First Officer".
export function seatLine(p: Pick<TesterProfile, "aircraft" | "role">): string {
  const aircraft = p.aircraft === "None" ? "Not flying now" : p.aircraft === "Others" ? "Other aircraft" : p.aircraft;
  return `${aircraft} · ${ROLE_NAME[p.role]}`;
}
