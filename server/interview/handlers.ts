// The command upgrade interview (10 Dec 2026, the user): an AI fleet
// manager interviews a first officer for command, and a coach gives
// feedback on each answer.
//
//   POST /api/interview/turn  the fleet manager's next turn, for the
//                             interview's setup and its transcript so far
//                             (none: the opening); in a live interview with
//                             its voice, said as it is written (spoken.ts)
//   POST /api/interview/coach the coach on a live interview (22 Dec 2026):
//                             one answer's feedback, or the verdict
//   POST /api/interview/voice one of the fleet manager's messages spoken,
//                             as an MP3 (ElevenLabs, voice.ts)
//
// Signed-in pilots only (Clerk's session token), so the API key on the
// Worker is spent on the app's own testers, and a daily number of turns
// each (INTERVIEW_DAILY_TURNS, DAILY_TURNS by default): a full interview
// is about a dozen (a live one two dozen, the coach's asked apart). The server keeps no transcript: only the day's count
// of turns and tokens per account (interview_usage, gone with the account),
// and of the characters spoken (interview_voice_usage, limited the same
// way: INTERVIEW_DAILY_VOICE_CHARS, DAILY_VOICE_CHARS by default). The app
// keeps each recording, so hearing one again asks nothing.
//
// For now (11 Dec 2026, the user: to try it in the simulator, signed out) a
// request without a session is taken too if it carries the guest key
// (GUEST_HEADER, the Worker's secret INTERVIEW_GUEST_KEY): every guest is
// one account, GUEST_USER, with one pilot's daily limits between them.
// Without that secret there are no guests.
import type { Db } from "../db";
import { AuthError, clerkUserOf } from "../auth/clerk";
import { ensureAccount, type AuthConfig } from "../auth/handlers";
import { BadRequest, failure, json, readJson, text } from "../http";
import { askInterviewer, ModelError, type ModelOptions, type ModelReply } from "./model";
import { COACH, coachMessages, LIVE, LIVE_ACKNOWLEDGED, messagesOf, planOf, VERDICT, WRITTEN } from "./prompt";
import type { PromptMessage, Task } from "./prompt";
import {
  COACH_PARTS,
  COACH_PATH,
  FOCUSES,
  GUEST_HEADER,
  INTERVIEW_AIRCRAFT,
  INTERVIEW_PATH,
  LENGTHS,
  MAX_ANSWER,
  MAX_SPOKEN,
  MAX_TURN_TEXT,
  maxAnswers,
  MODES,
  RATINGS,
  SPOKEN_TYPE,
  VERDICTS,
  VOICE_PATH,
  type CoachResponse,
  type Feedback,
  type InterviewerTurn,
  type InterviewSetup,
  type Overall,
  type Turn,
  type TurnResponse,
} from "./protocol";
import { SpokenTurn } from "./spoken";
import { speak, speakAsMade } from "./voice";

export const DAILY_TURNS = 80;
export const DAILY_VOICE_CHARS = 12_000; // two full interviews or so, about $0.50
const MAX_BODY = 200 * 1024; // a full interview's transcript, with room

export type InterviewConfig = AuthConfig & {
  apiKey?: string; // ANTHROPIC_API_KEY: without it the interviewer is closed
  dailyTurns?: number;
  // The model, replaceable in the tests (default: Claude through the SDK).
  ask?: (messages: PromptMessage[], o: ModelOptions) => Promise<ModelReply>;
  modelFetch?: typeof fetch; // the SDK's fetch, in the tests
  voiceKey?: string; // ELEVENLABS_API_KEY: without it the fleet manager only writes
  voiceId?: string;
  dailyVoiceChars?: number;
  voiceFetch?: typeof fetch; // ElevenLabs' stand-in, in the tests
  guestKey?: string; // INTERVIEW_GUEST_KEY: without it, signed-in pilots only
};

export const GUEST_USER = "guest"; // no Clerk user's ID: those begin with user_

// Whose request it is: the signed-in pilot's, or the guests' with their key.
// Returns how to find their account, made once the request has read well.
async function pilotOf(request: Request, db: Db, cfg: InterviewConfig): Promise<() => ReturnType<typeof ensureAccount>> {
  const guest = !!cfg.guestKey && !request.headers.has("authorization") && request.headers.get(GUEST_HEADER) === cfg.guestKey;
  // Clerk knows no guest: without the secret key it is not asked.
  if (guest) return () => ensureAccount(db, { ...cfg, secretKey: undefined }, GUEST_USER);
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  return () => ensureAccount(db, cfg, userId);
}

const oneOf = <T extends string>(v: unknown, values: readonly T[], field: string): T => {
  if (typeof v !== "string" || !values.includes(v as T)) throw new BadRequest(`${field} must be one of ${values.join(", ")}`);
  return v as T;
};

const NAME = /^[A-Za-z0-9._-]{1,20}$/;

function setupOf(v: unknown): InterviewSetup {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new BadRequest("setup is required");
  const o = v as Record<string, unknown>;
  const seed = o.seed;
  if (typeof seed !== "number" || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new BadRequest("seed must be a whole number");
  const name = text(o.name, "name", 20);
  return {
    aircraft: oneOf(o.aircraft, INTERVIEW_AIRCRAFT, "aircraft"),
    focus: oneOf(o.focus, FOCUSES, "focus"),
    length: oneOf(o.length, Object.keys(LENGTHS) as (keyof typeof LENGTHS)[], "length"),
    seed,
    name: name && NAME.test(name) ? name : null,
    mode: o.mode === undefined ? "written" : oneOf(o.mode, MODES, "mode"),
  };
}

// A text of the model's (sent back by the app, or fresh from the model):
// any string, cut to the limit.
const said = (v: unknown, field: string): string => {
  if (typeof v !== "string") throw new BadRequest(`${field} must be text`);
  return v.slice(0, MAX_TURN_TEXT);
};
const saidList = (v: unknown, field: string): string[] => {
  if (!Array.isArray(v)) throw new BadRequest(`${field} must be a list`);
  return v.slice(0, 5).map((s, i) => said(s, `${field}[${i}]`));
};

function feedbackOf(v: unknown): Feedback | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== "object" || Array.isArray(v)) throw new BadRequest("feedback must be an object");
  const o = v as Record<string, unknown>;
  return {
    rating: oneOf(o.rating, RATINGS, "feedback.rating"),
    assessment: said(o.assessment, "feedback.assessment"),
    betterAnswer: said(o.betterAnswer, "feedback.betterAnswer"),
    english: o.english === null || o.english === undefined || o.english === "" ? null : said(o.english, "feedback.english"),
  };
}

function overallOf(v: unknown): Overall | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== "object" || Array.isArray(v)) throw new BadRequest("overall must be an object");
  const o = v as Record<string, unknown>;
  return {
    verdict: oneOf(o.verdict, VERDICTS, "overall.verdict"),
    summary: said(o.summary, "overall.summary"),
    strengths: saidList(o.strengths, "overall.strengths"),
    workOn: saidList(o.workOn, "overall.workOn"),
  };
}

// An interviewer's turn, from the app's transcript or the model's answer.
export function interviewerTurnOf(v: unknown, questions: number): InterviewerTurn {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new BadRequest("a turn must be an object");
  const o = v as Record<string, unknown>;
  const n = o.questionNumber;
  if (typeof n !== "number" || !Number.isFinite(n)) throw new BadRequest("questionNumber must be a number");
  const finished = o.finished === true;
  return {
    role: "interviewer",
    feedback: feedbackOf(o.feedback),
    message: said(o.message, "message"),
    questionNumber: Math.min(Math.max(Math.round(n), 1), questions),
    finished,
    overall: finished ? overallOf(o.overall) : null,
  };
}

// The transcript: the fleet manager first, then answer and turn in turn,
// ending on an answer, none finished; or, `closed`, on the fleet manager's
// closing.
function turnsOf(v: unknown, setup: InterviewSetup, questions: number, closed = false): Turn[] {
  if (!Array.isArray(v)) throw new BadRequest("turns must be a list");
  const turns = v.map((t, i): Turn => {
    const o = (typeof t === "object" && t !== null ? t : {}) as Record<string, unknown>;
    const want = i % 2 === 0 ? "interviewer" : "candidate";
    if (o.role !== want) throw new BadRequest(`turn ${i + 1} must be the ${want}'s`);
    if (want === "candidate") {
      const answer = text(o.text, `turn ${i + 1}'s text`, MAX_ANSWER, true);
      return { role: "candidate", text: answer };
    }
    const turn = interviewerTurnOf(o, questions);
    if (turn.finished && !(closed && i === v.length - 1)) throw new BadRequest("The interview is over");
    return turn;
  });
  if (closed) {
    const last = turns[turns.length - 1];
    if (turns.length < 3 || last.role !== "interviewer" || !last.finished) throw new BadRequest("The interview is not over");
  } else if (turns.length % 2 === 1) throw new BadRequest("The last turn must be the candidate's answer");
  if (Math.floor(turns.length / 2) > maxAnswers(setup.length)) throw new BadRequest("The interview is over: start a new one");
  return turns;
}

const today = (now: Date) => now.toISOString().slice(0, 10);

// The model asked once for this pilot: counted before it is asked, so two at
// once cannot both pass the day's limit; given back if it fails (not if what
// it wrote does not read: that was spent). A Response is the limit's.
async function counted<T>(db: Db, cfg: InterviewConfig, accountId: string, task: Task, messages: PromptMessage[], read: (output: unknown) => T, onText?: (soFar: string) => void): Promise<T | Response> {
  const day = today(cfg.now?.() ?? new Date());
  const limit = cfg.dailyTurns ?? DAILY_TURNS;
  const taken = await db.run(
    `INSERT INTO interview_usage (account_id, day, turns, input_tokens, output_tokens) VALUES (?, ?, 1, 0, 0)
     ON CONFLICT (account_id, day) DO UPDATE SET turns = interview_usage.turns + 1
     WHERE interview_usage.turns < ?`,
    [accountId, day, limit]
  );
  if (taken.changes === 0) return failure(429, "daily_limit", "That's all the interviews for today. The fleet manager is back tomorrow.");

  let reply: ModelReply;
  try {
    reply = await (cfg.ask ?? askInterviewer)(messages, { apiKey: cfg.apiKey!, fetch: cfg.modelFetch, user: accountId, task, ...(onText ? { onText } : {}) });
  } catch (e) {
    await db.run("UPDATE interview_usage SET turns = turns - 1 WHERE account_id = ? AND day = ? AND turns > 0", [accountId, day]);
    throw e;
  }
  await db.run("UPDATE interview_usage SET input_tokens = input_tokens + ?, output_tokens = output_tokens + ? WHERE account_id = ? AND day = ?", [
    reply.usage.input,
    reply.usage.output,
    accountId,
    day,
  ]);
  try {
    return read(reply.output);
  } catch (e) {
    if (e instanceof BadRequest) throw new ModelError("model_failed", "The interviewer's answer did not read. Try again.");
    throw e;
  }
}

async function turn(request: Request, db: Db, cfg: InterviewConfig): Promise<Response> {
  if (!cfg.apiKey) return failure(503, "not_configured", "The interviewer is not open yet");
  const accountOf = await pilotOf(request, db, cfg);
  const body = await readJson(request, MAX_BODY);
  const setup = setupOf(body.setup);
  const questions = planOf(setup).length;
  const turns = turnsOf(body.turns, setup, questions);
  const live = setup.mode === "live";

  const account = await accountOf();
  // Played as it comes by the app that asks for it, which has said its own
  // word at the answer's end.
  const acknowledged = live && body.spoken === true;
  const spoken = acknowledged && cfg.voiceKey ? spokenBy(db, cfg, cfg.voiceKey, account.id) : null;
  const task = acknowledged ? LIVE_ACKNOWLEDGED : live ? LIVE : WRITTEN;
  let next: InterviewerTurn | Response;
  try {
    next = await counted(db, cfg, account.id, task, messagesOf(setup, turns), (output) => interviewerTurnOf(output, questions), spoken ? (json) => spoken.written(json) : undefined);
  } catch (e) {
    await spoken?.abandon();
    throw e;
  }
  if (next instanceof Response) return next;
  // The opening has nothing to judge, and a live interview is judged apart
  // (coach); past the answers' limit the interview ends here, whatever the
  // model says.
  if (live || turns.length === 0) next.feedback = null;
  if (live) next.overall = null;
  if (!next.finished && turns.length / 2 >= maxAnswers(setup.length)) next.finished = true;
  const day = today(cfg.now?.() ?? new Date());
  const limit = cfg.dailyTurns ?? DAILY_TURNS;
  const used = (await db.first<{ turns: number }>("SELECT turns FROM interview_usage WHERE account_id = ? AND day = ?", [account.id, day]))?.turns ?? limit;
  const res: TurnResponse = { turn: next, questions, remainingToday: Math.max(0, limit - used) };
  if (!spoken) return json(200, res);
  return new Response(spoken.answer(res), { status: 200, headers: { "content-type": SPOKEN_TYPE, "cache-control": "no-store" } });
}

// The voice for a turn said as it is written, its characters in the day's.
const spokenBy = (db: Db, cfg: InterviewConfig, apiKey: string, accountId: string) =>
  new SpokenTurn({
    speak: (words) => speakAsMade(words, { apiKey, voiceId: cfg.voiceId, fetch: cfg.voiceFetch }),
    take: (characters) => takeVoice(db, cfg, accountId, characters),
    giveBack: (characters) => giveBackVoice(db, cfg, accountId, characters),
    onTimes: (t) => console.log(`interview: spoken turn, ms to the first sentence ${t.firstPiece}, the turn ${t.turn}, the first sound ${t.firstSound}`),
  });

// The day's characters, counted before they are spoken (false: over the
// limit) and given back if that fails, as a turn is.
async function takeVoice(db: Db, cfg: InterviewConfig, accountId: string, characters: number): Promise<boolean> {
  const limit = cfg.dailyVoiceChars ?? DAILY_VOICE_CHARS;
  if (characters > limit) return false;
  const taken = await db.run(
    `INSERT INTO interview_voice_usage (account_id, day, characters) VALUES (?, ?, ?)
     ON CONFLICT (account_id, day) DO UPDATE SET characters = interview_voice_usage.characters + excluded.characters
     WHERE interview_voice_usage.characters + excluded.characters <= ?`,
    [accountId, today(cfg.now?.() ?? new Date()), characters, limit]
  );
  return taken.changes > 0;
}
async function giveBackVoice(db: Db, cfg: InterviewConfig, accountId: string, characters: number): Promise<void> {
  await db.run("UPDATE interview_voice_usage SET characters = MAX(characters - ?, 0) WHERE account_id = ? AND day = ?", [
    characters,
    accountId,
    today(cfg.now?.() ?? new Date()),
  ]);
}

// The coach on a live interview: the last answer's feedback, or the verdict
// once it is over. Each counts as one of the day's turns.
async function coach(request: Request, db: Db, cfg: InterviewConfig): Promise<Response> {
  if (!cfg.apiKey) return failure(503, "not_configured", "The interviewer is not open yet");
  const accountOf = await pilotOf(request, db, cfg);
  const body = await readJson(request, MAX_BODY);
  const part = oneOf(body.part, COACH_PARTS, "part");
  const setup = setupOf(body.setup);
  const turns = turnsOf(body.turns, setup, planOf(setup).length, part === "verdict");
  if (turns.length === 0) throw new BadRequest("There is no answer to judge yet");

  const account = await accountOf();
  const reply = await counted(db, cfg, account.id, part === "verdict" ? VERDICT : COACH, coachMessages(setup, turns, part), (output): CoachResponse => {
    const o = (typeof output === "object" && output !== null ? output : {}) as Record<string, unknown>;
    if (part === "feedback") return { feedback: feedbackOf(o.feedback) };
    const overall = overallOf(o.overall);
    if (!overall) throw new BadRequest("overall is required");
    return { overall };
  });
  return reply instanceof Response ? reply : json(200, reply);
}

async function voice(request: Request, db: Db, cfg: InterviewConfig): Promise<Response> {
  if (!cfg.voiceKey) return failure(503, "voice_not_configured", "The voice is not set up yet");
  const accountOf = await pilotOf(request, db, cfg);
  const words = text((await readJson(request)).text, "text", MAX_SPOKEN, true);
  const account = await accountOf();
  if (!(await takeVoice(db, cfg, account.id, words.length))) return failure(429, "voice_limit", "That's all the voice for today. The interview goes on in writing.");
  try {
    const audio = await speak(words, { apiKey: cfg.voiceKey, voiceId: cfg.voiceId, fetch: cfg.voiceFetch });
    return new Response(audio, { status: 200, headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
  } catch (e) {
    await giveBackVoice(db, cfg, account.id, words.length);
    throw e;
  }
}

const ROUTES: Record<string, typeof turn> = { [INTERVIEW_PATH]: turn, [COACH_PATH]: coach, [VOICE_PATH]: voice };

// The interview's response, or null for any other path.
export async function handleInterview(request: Request, db: Db, cfg: InterviewConfig): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  const route = Object.hasOwn(ROUTES, path) ? ROUTES[path] : null;
  if (!route) return null;
  if (request.method !== "POST") return failure(405, "method_not_allowed", "Use POST");
  try {
    return await route(request, db, cfg);
  } catch (e) {
    if (e instanceof BadRequest) return failure(400, "bad_request", e.message);
    if (e instanceof AuthError) return failure(e.status, e.code, e.message);
    if (e instanceof ModelError) return failure(e.status, e.code, e.message);
    console.error("interview:", (e as Error).message); // never the tokens or the answers
    return failure(500, "server_error", "Something went wrong");
  }
}
