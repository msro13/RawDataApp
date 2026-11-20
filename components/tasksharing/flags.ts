// Quiz questions a tester flagged as possibly incorrect (decided 20 Nov
// 2026, the user: a question can be marked as possibly incorrect, or as a
// different procedure in the tester's airline). This kind is kept on the
// device until the tester's next feedback email carries it to the user
// (components/feedback), then cleared; the other kind changes the tester's
// own procedures instead (procedures.ts, withRole; stores.ts). Either way
// the question leaves that quiz's score, and a miss on it is forgotten
// (deck.ts, forgetMiss). Pure functions; tested in
// components/__tests__/tasksharing.test.ts.
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

export type QuestionFlag = {
  at: string; // ISO 8601
  id: string; // the item's ID
  phase: string; // the phase's name, as asked
  section: string;
  action: string;
  value: string;
  answer: CrewRole; // the app's answer
  note: string; // the tester's, or ""
};

export const MAX_FLAGS = 50; // kept at most, the newest
export const NOTE_MAX = 300; // characters of a note

const ROLES: CrewRole[] = ["CM1", "CM2", "PF", "PM", "BOTH"];
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

export function parseFlags(saved: string | null): QuestionFlag[] | null {
  if (!saved) return null;
  try {
    const o = JSON.parse(saved);
    if (!o || o.v !== 1 || !Array.isArray(o.flags)) return null;
    const flags: QuestionFlag[] = [];
    for (const f of o.flags) {
      if (!f || typeof f.id !== "string" || typeof f.at !== "string" || !ROLES.includes(f.answer)) continue;
      flags.push({
        at: f.at,
        id: f.id,
        phase: text(f.phase),
        section: text(f.section),
        action: text(f.action),
        value: text(f.value),
        answer: f.answer,
        note: text(f.note, NOTE_MAX),
      });
    }
    return flags.slice(-MAX_FLAGS);
  } catch {
    return null;
  }
}

export const serializeFlags = (flags: QuestionFlag[]) => JSON.stringify({ v: 1, flags: flags.slice(-MAX_FLAGS) });

// What a flag needs of a quiz question (procedures.ts, quizItems).
export type Flaggable = { id: string; phaseName: string; sectionTitle: string; action: string; value: string; role: CrewRole };

// The question flagged, with the tester's note: an earlier flag of the same
// question gives way to it.
export function withFlag(flags: QuestionFlag[], item: Flaggable, note: string, now = new Date()): QuestionFlag[] {
  const flag: QuestionFlag = {
    at: now.toISOString(),
    id: item.id,
    phase: item.phaseName,
    section: item.sectionTitle,
    action: item.action,
    value: item.value,
    answer: item.role,
    note: note.trim().slice(0, NOTE_MAX),
  };
  return [...flags.filter((f) => f.id !== item.id), flag].slice(-MAX_FLAGS);
}

// A question's flag in a quiz, as the quiz screens show it.
export type QuizFlag = { kind: "incorrect" } | { kind: "airline"; role: CrewRole };

// The line under a flagged question.
export const flagStatus = (f: QuizFlag) =>
  f.kind === "incorrect"
    ? "Flagged: it goes with your next feedback. Not counted."
    : f.role === "BOTH"
      ? "Saved to your procedures: both pilots, so it is not asked again. Not counted."
      : `Saved to your procedures: ${f.role} in your airline. Not counted.`;

// Who else might do it in the tester's airline: the other pilot, then both.
export const airlineChoices = (labeling: RoleLabeling, answer: CrewRole): CrewRole[] =>
  (labeling === "CM1_CM2" ? (["CM1", "CM2", "BOTH"] as CrewRole[]) : (["PF", "PM", "BOTH"] as CrewRole[])).filter((r) => r !== answer);

// The roles as the airline's choices name them.
export const ROLE_CHOICE: Record<CrewRole, string> = {
  CM1: "CM1 · Commander",
  CM2: "CM2 · Co-pilot",
  PF: "PF · Pilot Flying",
  PM: "PM · Pilot Monitoring",
  BOTH: "Both pilots",
};

// The flags as the feedback email's lines: the question, the app's answer
// and the item's ID, the note under it.
export function flagLines(flags: QuestionFlag[]): string[] {
  return flags.flatMap((f) => [
    `- ${f.phase} / ${f.section}: ${f.action}${f.value ? ` ${f.value}` : ""} (the app says ${f.answer}; ${f.id})`,
    ...(f.note ? [`  "${f.note}"`] : []),
  ]);
}
