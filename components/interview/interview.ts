// The command upgrade interview, the app's half (10 Dec 2026, the user: an
// AI fleet manager interviewing a first officer for command, text only, in
// English, with the coach's feedback after every answer, for a generic
// airline). The server (server/interview) asks Claude for each of the fleet
// manager's turns and keeps nothing: the interview lives here, on the
// device, turn by turn (historyStore.ts), and goes to the server whole with
// each answer. Pure, tested in components/__tests__/interview.test.ts.
//
// Live (22 Dec 2026, the user: voice to voice, "so there is no time to think
// much about the answers", the coaching at the end): the same interview
// spoken (live.ts takes the turns); the coach's word on each answer comes
// apart, and what it still owes is kept with the interview (`due`).
import {
  FOCUSES,
  INTERVIEW_AIRCRAFT,
  LENGTHS,
  MAX_ANSWER,
  MAX_SPOKEN,
  MODES,
  NO_ANSWER,
  RATINGS,
  VERDICTS,
  type Feedback,
  type Focus,
  type InterviewAircraft,
  type InterviewerTurn,
  type InterviewSetup,
  type Length,
  type Mode,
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
  MODES,
  NO_ANSWER,
  type Feedback,
  type Focus,
  type InterviewAircraft,
  type InterviewerTurn,
  type InterviewSetup,
  type Length,
  type Mode,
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

export const MODE_INFO: Record<Mode, { label: string; coach: string; lead: string; detail: string }> = {
  written: {
    label: "Written",
    coach: "Feedback after every answer",
    lead: "The fleet manager asks what an upgrade panel asks, one question at a time. After each answer, a coach tells you how it landed and how to say it better.",
    detail: "Read, think and type. Listen and the microphone are there if you want them.",
  },
  live: {
    label: "Live",
    coach: "Feedback at the end",
    lead: "The fleet manager asks aloud and you answer aloud, straight away, as at the real panel. The coach goes through every answer with you at the end.",
    detail: "Five seconds to begin each answer, and no second try. Find a quiet place. The voice is made by ElevenLabs.",
  },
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

export type SetupChoice = { focus: Focus; length: Length; aircraft: InterviewAircraft; mode: Mode };
export const DEFAULT_CHOICE: Omit<SetupChoice, "aircraft"> = { focus: "mixed", length: "full", mode: "written" };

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
  due?: number[]; // live: the answers (their places in `turns`) the coach has not judged yet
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

// Where the interview is, for its screen's top.
export function questionLine(e: Pick<InterviewEntry, "turns" | "questions">): string {
  const n = currentQuestion(e);
  return n > 0 ? `Question ${Math.min(n, e.questions)} of ${e.questions}` : "Joining the room";
}

export const overallOf = (e: Pick<InterviewEntry, "turns">): Overall | null => (isFinished(e) ? (lastInterviewer(e)?.overall ?? null) : null);

// Every answer's rating, in order.
export function ratingsOf(e: Pick<InterviewEntry, "turns">): Rating[] {
  return e.turns.flatMap((t) => (t.role === "interviewer" && t.feedback ? [t.feedback.rating] : []));
}

// --- Live: spoken, the coach's word coming apart ---

export const isLive = (e: Pick<InterviewEntry, "setup">) => e.setup.mode === "live";
export const isNoAnswer = (text: string) => text === NO_ANSWER;

// What the coach owes once these answers are judged (none: no `due` at all).
export function withDue(e: InterviewEntry, due: readonly number[]): InterviewEntry {
  const { due: _, ...rest } = e;
  return due.length ? { ...rest, due: [...due].sort((a, b) => a - b) } : rest;
}

// The coach's word on the answer at `answer`, put where the written
// interview has it: on the fleet manager's next turn. Unchanged while that
// turn has not come.
export function withFeedback(e: InterviewEntry, answer: number, feedback: Feedback | null): InterviewEntry {
  const next = e.turns[answer + 1];
  if (next?.role !== "interviewer") return e;
  const turns = e.turns.map((t, i) => (i === answer + 1 ? { ...next, feedback } : t));
  return withDue({ ...e, turns }, (e.due ?? []).filter((i) => i !== answer));
}

export function withOverall(e: InterviewEntry, overall: Overall): InterviewEntry {
  return { ...e, turns: e.turns.map((t, i) => (i === e.turns.length - 1 && t.role === "interviewer" ? { ...t, overall } : t)) };
}

// Over, its verdict still to come; and whether the coach owes anything.
export const verdictDue = (e: Pick<InterviewEntry, "setup" | "turns">) => isLive(e) && isFinished(e) && overallOf(e) === null;
export const coachOwes = (e: InterviewEntry) => (e.due?.length ?? 0) > 0 || verdictDue(e);

// Carried on in the chat: the coach speaks after every answer from here.
export const asWritten = (e: InterviewEntry): InterviewEntry => ({ ...e, setup: { ...e.setup, mode: "written" } });

// A line for the list: the ratings counted, best first.
export function ratingsLine(e: Pick<InterviewEntry, "turns">): string {
  const r = ratingsOf(e);
  if (r.length === 0) return e.turns.some((t) => t.role === "candidate") ? "Not judged yet" : "No answers yet";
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

// The coach's answers (server/interview/protocol.ts CoachResponse);
// undefined where one does not read.
export function parseCoachFeedback(v: unknown): Feedback | null | undefined {
  if (!v || typeof v !== "object" || !("feedback" in v)) return undefined;
  return v.feedback === null ? null : (parseFeedback(v.feedback) ?? undefined);
}
export const parseCoachOverall = (v: unknown): Overall | undefined => (v && typeof v === "object" && "overall" in v ? (parseOverall(v.overall) ?? undefined) : undefined);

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
  // One kept before the live interview has no mode.
  return { aircraft, focus, length, seed: o.seed, name: str(o.name), mode: one(o.mode, MODES) ?? "written" };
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
      const due = Array.isArray(v.due) ? v.due.filter((i: unknown): i is number => typeof i === "number" && turns[i]?.role === "candidate") : [];
      return [withDue({ v: 1, id: v.id, at: v.at, setup, questions: typeof v.questions === "number" ? v.questions : LENGTHS[setup.length], turns }, due)];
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
