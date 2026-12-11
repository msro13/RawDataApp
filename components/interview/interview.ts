// The command upgrade interview, the app's half (10 Dec 2026, the user: an
// AI fleet manager interviewing a first officer for command, text only, in
// English, with the coach's feedback after every answer, for a generic
// airline). The server (server/interview) asks Claude for each of the fleet
// manager's turns and keeps nothing: the interview lives here, on the
// device, turn by turn (historyStore.ts), and goes to the server whole with
// each answer. Pure, tested in components/__tests__/interview.test.ts.
import {
  FOCUSES,
  INTERVIEW_AIRCRAFT,
  LENGTHS,
  MAX_ANSWER,
  MAX_SPOKEN,
  RATINGS,
  VERDICTS,
  type Feedback,
  type Focus,
  type InterviewAircraft,
  type InterviewerTurn,
  type InterviewSetup,
  type Length,
  type Overall,
  type Rating,
  type Turn,
  type Verdict,
} from "@/server/interview/protocol";

export {
  FOCUSES,
  INTERVIEW_AIRCRAFT,
  LENGTHS,
  MAX_ANSWER,
  type Feedback,
  type Focus,
  type InterviewAircraft,
  type InterviewerTurn,
  type InterviewSetup,
  type Length,
  type Overall,
  type Rating,
  type Turn,
  type Verdict,
};

// Whether a message can be spoken (the server's limit), and the name of its
// recording on the device: the text's own hash (cyrb53's two halves), so the
// same words are the same file in the chat and the review.
export const canSpeak = (text: string) => text.trim().length > 0 && text.length <= MAX_SPOKEN;
export function voiceFileName(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, "0");
  return `interview-voice-${hex(a)}${hex(b)}.mp3`;
}

// The fleet manager, as the brief names them (server/interview/prompt.ts).
export const INTERVIEWER = { name: "Capt. Alex Morgan", role: "Fleet Manager", initials: "AM" } as const;

export const FOCUS_INFO: Record<Focus, { label: string; short: string; detail: string }> = {
  mixed: { label: "Full panel", short: "Panel", detail: "Motivation, leadership, operations, systems and scenarios, as at the real panel." },
  leadership: { label: "Leadership and HR", short: "Leadership", detail: "Why command, what kind of captain, CRM and managing people." },
  technical: { label: "Technical", short: "Technical", detail: "The OM-A, aircraft systems, performance and regulations." },
  scenarios: { label: "Scenarios", short: "Scenarios", detail: "The decisions a captain makes, about people and about the aircraft." },
};

export const LENGTH_INFO: Record<Length, { label: string; detail: string }> = {
  short: { label: `Quick · ${LENGTHS.short}`, detail: `${LENGTHS.short} questions, about 10 minutes` },
  full: { label: `Full · ${LENGTHS.full}`, detail: `${LENGTHS.full} questions, about 20 minutes` },
};

export const RATING_INFO: Record<Rating, { label: string; tone: "good" | "fair" | "poor" | "best" }> = {
  strong: { label: "Strong", tone: "best" },
  good: { label: "Good", tone: "good" },
  fair: { label: "Fair", tone: "fair" },
  weak: { label: "Weak", tone: "poor" },
};

export const VERDICT_INFO: Record<Verdict, { label: string; short: string; tone: "good" | "fair" | "poor" }> = {
  recommend: { label: "Recommended for command", short: "Ready", tone: "good" },
  borderline: { label: "Borderline", short: "Borderline", tone: "fair" },
  not_yet: { label: "Not yet", short: "Not yet", tone: "poor" },
};

// The pilot's type from Profile, else the A320.
export function interviewAircraftOf(aircraft: string | null | undefined): InterviewAircraft {
  return (INTERVIEW_AIRCRAFT as readonly string[]).includes(aircraft ?? "") ? (aircraft as InterviewAircraft) : "A320";
}

export type SetupChoice = { focus: Focus; length: Length; aircraft: InterviewAircraft };
export const DEFAULT_CHOICE: Omit<SetupChoice, "aircraft"> = { focus: "mixed", length: "full" };

const USERNAME = /^[A-Za-z0-9._-]{1,20}$/;

export function newSetup(choice: SetupChoice, username: string | null, random: () => number = Math.random): InterviewSetup {
  return {
    ...choice,
    seed: Math.floor(random() * 0xffffffff),
    // "Pilot" is the app's name for someone without one: no name then.
    name: username && username !== "Pilot" && USERNAME.test(username) ? username : null,
  };
}

// An interview kept on the device: its setup and every turn so far.
export type InterviewEntry = {
  v: 1;
  id: string;
  at: string; // when it started (ISO)
  setup: InterviewSetup;
  questions: number; // the plan's length, once the server has said
  turns: Turn[];
};

export const MAX_KEPT = 30;

export function newEntry(setup: InterviewSetup, now = new Date(), random: () => number = Math.random): InterviewEntry {
  const id = `${now.getTime().toString(36)}${Math.floor(random() * 1e8).toString(36)}`;
  return { v: 1, id, at: now.toISOString(), setup, questions: LENGTHS[setup.length], turns: [] };
}

const lastInterviewer = (e: Pick<InterviewEntry, "turns">): InterviewerTurn | null => {
  for (let i = e.turns.length - 1; i >= 0; i--) {
    const t = e.turns[i];
    if (t.role === "interviewer") return t;
  }
  return null;
};

export const isFinished = (e: Pick<InterviewEntry, "turns">) => lastInterviewer(e)?.finished === true;

// What the pilot does next: wait for the fleet manager (the opening, or an
// answer sent), answer, or nothing (over).
export function nextStep(e: Pick<InterviewEntry, "turns">): "ask" | "answer" | "over" {
  if (isFinished(e)) return "over";
  const last = e.turns[e.turns.length - 1];
  return !last || last.role === "candidate" ? "ask" : "answer";
}

// The question being asked, for the progress line.
export const currentQuestion = (e: Pick<InterviewEntry, "turns">) => lastInterviewer(e)?.questionNumber ?? 0;

export const overallOf = (e: Pick<InterviewEntry, "turns">): Overall | null => (isFinished(e) ? (lastInterviewer(e)?.overall ?? null) : null);

// Every answer's rating, in order.
export function ratingsOf(e: Pick<InterviewEntry, "turns">): Rating[] {
  return e.turns.flatMap((t) => (t.role === "interviewer" && t.feedback ? [t.feedback.rating] : []));
}

// A line for the list: the ratings counted, best first.
export function ratingsLine(e: Pick<InterviewEntry, "turns">): string {
  const r = ratingsOf(e);
  if (r.length === 0) return "No answers yet";
  return RATINGS.filter((x) => r.includes(x))
    .map((x) => `${r.filter((y) => y === x).length} ${RATING_INFO[x].label.toLowerCase()}`)
    .join(" · ");
}

// What the pilot typed, made ready to send: trimmed, within the limit.
export function answerProblem(text: string): string | null {
  const t = text.trim();
  if (t.length === 0) return "Type your answer first";
  if (t.length > MAX_ANSWER) return `At most ${MAX_ANSWER} characters (${t.length} now)`;
  return null;
}

// --- Reading what comes back (the server's answer, or the saved file) ---

const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
const one = <T extends string>(v: unknown, values: readonly T[]): T | null => (typeof v === "string" && (values as readonly string[]).includes(v) ? (v as T) : null);

function parseFeedback(v: unknown): Feedback | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const rating = one(o.rating, RATINGS);
  const assessment = str(o.assessment);
  const betterAnswer = str(o.betterAnswer);
  if (!rating || assessment === null || betterAnswer === null) return null;
  return { rating, assessment, betterAnswer, english: str(o.english) || null };
}

function parseOverall(v: unknown): Overall | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const verdict = one(o.verdict, VERDICTS);
  const summary = str(o.summary);
  if (!verdict || summary === null) return null;
  return { verdict, summary, strengths: strs(o.strengths), workOn: strs(o.workOn) };
}

export function parseTurn(v: unknown): Turn | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (o.role === "candidate") {
    const text = str(o.text);
    return text === null ? null : { role: "candidate", text };
  }
  if (o.role !== "interviewer") return null;
  const message = str(o.message);
  const n = o.questionNumber;
  if (message === null || typeof n !== "number") return null;
  const finished = o.finished === true;
  return { role: "interviewer", feedback: parseFeedback(o.feedback), message, questionNumber: n, finished, overall: finished ? parseOverall(o.overall) : null };
}

export type TurnReply = { turn: InterviewerTurn; questions: number; remainingToday: number | null };

export function parseTurnReply(v: unknown): TurnReply | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const turn = parseTurn({ ...(o.turn as object), role: "interviewer" });
  if (!turn || turn.role !== "interviewer") return null;
  return {
    turn,
    questions: typeof o.questions === "number" ? o.questions : 0,
    remainingToday: typeof o.remainingToday === "number" ? o.remainingToday : null,
  };
}

function parseSetup(v: unknown): InterviewSetup | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const aircraft = one(o.aircraft, INTERVIEW_AIRCRAFT);
  const focus = one(o.focus, FOCUSES);
  const length = one(o.length, Object.keys(LENGTHS) as Length[]);
  if (!aircraft || !focus || !length || typeof o.seed !== "number") return null;
  return { aircraft, focus, length, seed: o.seed, name: str(o.name) };
}

export function parseEntries(text: string | null): InterviewEntry[] | null {
  if (!text) return null;
  try {
    const list = JSON.parse(text);
    if (!Array.isArray(list)) return null;
    return list.flatMap((v): InterviewEntry[] => {
      if (!v || typeof v !== "object" || v.v !== 1 || typeof v.id !== "string" || typeof v.at !== "string") return [];
      const setup = parseSetup(v.setup);
      if (!setup || !Array.isArray(v.turns)) return [];
      const turns = v.turns.map(parseTurn).filter((t: Turn | null): t is Turn => t !== null);
      return [{ v: 1, id: v.id, at: v.at, setup, questions: typeof v.questions === "number" ? v.questions : LENGTHS[setup.length], turns }];
    });
  } catch {
    return null;
  }
}

// The list with this interview in it (new, or updated in place), the
// newest last, at most MAX_KEPT.
export function withEntry(list: readonly InterviewEntry[], e: InterviewEntry): InterviewEntry[] {
  const rest = list.filter((x) => x.id !== e.id);
  return [...rest, e].sort((a, b) => a.at.localeCompare(b.at)).slice(-MAX_KEPT);
}

// Home's tile: what the pilot has done here, or what it is.
export function tileLine(list: readonly InterviewEntry[]): string {
  const started = list.filter((e) => e.turns.length > 0);
  const done = started.filter(isFinished);
  if (started.length > done.length) return "An interview to carry on";
  const last = done[done.length - 1];
  if (!last) return "Practise your upgrade panel with the fleet manager";
  const verdict = overallOf(last)?.verdict;
  const n = `${done.length} ${done.length === 1 ? "interview" : "interviews"}`;
  return verdict ? `${n} · Last: ${VERDICT_INFO[verdict].label}` : n;
}
