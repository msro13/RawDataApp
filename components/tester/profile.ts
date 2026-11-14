// The beta tester's profile, made by the onboarding (app/onboarding.tsx)
// and kept on the device: the username they want, a 4-digit PIN, the
// aircraft they fly now and their seat. Nothing leaves the phone yet
// (decided 12 Nov 2026, the user: the Cloudflare server is not reachable,
// so a seamless onboarding for testers instead).
//
// The PIN is kept for the account to come: once the server is online, the
// username and PIN restore the profile and progress on another iPhone or
// after a reinstall. Only a salted SHA-256 of it is stored. Four digits are
// 10,000 guesses, so the hash keeps the PIN out of plain sight and no
// more; the server will be what limits the guessing.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export const AIRCRAFT = ["A320", "A330", "A340", "A350", "A380", "None", "Others"] as const;
export type Aircraft = (typeof AIRCRAFT)[number];

export const ROLES = ["FO", "Captain", "Others"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = { FO: "First Officer", Captain: "Captain", Others: "Other" };

export type TesterProfile = {
  v: 1;
  username: string;
  pinSalt: string;
  pinHash: string;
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

export const isPin = (pin: string) => /^\d{4}$/.test(pin);

// Random enough for a salt; the system's generator where there is one.
function randomHex(bytes: number): string {
  const b = new Uint8Array(bytes);
  if (typeof globalThis.crypto?.getRandomValues === "function") globalThis.crypto.getRandomValues(b);
  else for (let i = 0; i < bytes; i++) b[i] = Math.floor(Math.random() * 256);
  return bytesToHex(b);
}

export const hashPin = (salt: string, pin: string) => bytesToHex(sha256(new TextEncoder().encode(`${salt}:${pin}`)));

export const checkPin = (p: Pick<TesterProfile, "pinSalt" | "pinHash">, pin: string) => isPin(pin) && hashPin(p.pinSalt, pin) === p.pinHash;

export type ProfileInput = { username: string; pin: string; aircraft: Aircraft; role: Role };

export function newProfile(input: ProfileInput, now = new Date(), salt = randomHex(16)): TesterProfile {
  const problem = usernameProblem(input.username);
  if (problem) throw new Error(`Username: ${problem}`);
  if (!isPin(input.pin)) throw new Error("The PIN must be 4 digits");
  return {
    v: 1,
    username: input.username.trim(),
    pinSalt: salt,
    pinHash: hashPin(salt, input.pin),
    aircraft: input.aircraft,
    role: input.role,
    createdAt: now.toISOString(),
  };
}

const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

// The saved text, or null when there is none or it cannot be read (the
// onboarding then runs again).
export function parseProfile(text: string | null): TesterProfile | null {
  if (!text) return null;
  try {
    const p = JSON.parse(text) as Partial<TesterProfile>;
    if (
      p.v !== 1 ||
      typeof p.username !== "string" ||
      usernameProblem(p.username) !== null ||
      typeof p.pinSalt !== "string" ||
      typeof p.pinHash !== "string" ||
      !/^[0-9a-f]{64}$/.test(p.pinHash) ||
      !oneOf(AIRCRAFT, p.aircraft) ||
      !oneOf(ROLES, p.role) ||
      typeof p.createdAt !== "string"
    ) {
      return null;
    }
    return p as TesterProfile;
  } catch {
    return null;
  }
}

// The aircraft as a line under the name: "A320 · First Officer".
export function seatLine(p: Pick<TesterProfile, "aircraft" | "role">): string {
  const aircraft = p.aircraft === "None" ? "Not flying now" : p.aircraft === "Others" ? "Other aircraft" : p.aircraft;
  return `${aircraft} · ${ROLE_NAME[p.role]}`;
}
