// The command upgrade interview, the server's half (server/interview): the
// plan drawn from the bank, the conversation the model is given, the turn
// it answers checked, signed-in pilots only with a daily limit, and the
// request to Claude through the SDK.
//
// Run with: npm run test:server
//
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { handleAuth } from "../auth/handlers";
import type { Db } from "../db";
import { BANK } from "../interview/bank";
import { GUEST_USER, handleInterview, type InterviewConfig } from "../interview/handlers";
import { askInterviewer, INTERVIEW_MODEL, ModelError } from "../interview/model";
import { COACH, coachMessages, LIVE, LIVE_ACKNOWLEDGED, messagesOf, planOf, SYSTEM_PROMPT, turnJson, VERDICT, WRITTEN, type PromptMessage, type Task } from "../interview/prompt";
import {
  COACH_PATH,
  FOCUSES,
  GUEST_HEADER,
  INTERVIEW_PATH,
  LENGTHS,
  maxAnswers,
  type InterviewerTurn,
  type InterviewSetup,
  type Length,
  type Turn,
  type TurnResponse,
  MAX_SPOKEN,
  NO_ANSWER,
  SPOKEN_TYPE,
  VOICE_PATH,
} from "../interview/protocol";
import { firstPiece, messageSoFar } from "../interview/spoken";
import { DEFAULT_VOICE, VOICE_MODEL } from "../interview/voice";
import worker from "../worker/index";
import { clerkKeys, d1Over, fakeClerk, ISSUER, req, signToken, sqlite, type ClerkKeys } from "./fixtures";

let clerk: ClerkKeys;
before(async () => {
  clerk = await clerkKeys();
});

const SETUP: InterviewSetup = { aircraft: "A320", focus: "mixed", length: "short", seed: 42, name: "Miguel", mode: "written" };
const SPOKEN: InterviewSetup = { ...SETUP, mode: "live" };

const opening: InterviewerTurn = {
  role: "interviewer",
  feedback: null,
  message: "Good morning, I'm Captain Morgan. Tell me why you are here today.",
  questionNumber: 1,
  finished: false,
  overall: null,
};
const answer = (text: string): Turn => ({ role: "candidate", text });
const next = (n: number, extra: Partial<InterviewerTurn> = {}): InterviewerTurn => ({
  role: "interviewer",
  feedback: { rating: "good", assessment: "Sound.", betterAnswer: "I would…", english: null },
  message: `Question ${n}?`,
  questionNumber: n,
  finished: false,
  overall: null,
  ...extra,
});

// The model as the tests want it: what it was asked, and its answer.
function fakeModel(output: (messages: PromptMessage[]) => unknown = () => ({ ...next(2) })) {
  const asked: PromptMessage[][] = [];
  const tasks: (Task | undefined)[] = [];
  const ask: InterviewConfig["ask"] = async (messages, o) => {
    asked.push(messages);
    tasks.push(o.task);
    return { output: output(messages), usage: { input: 1200, output: 300 } };
  };
  return { asked, tasks, ask };
}

const config = (o: Partial<InterviewConfig> = {}): InterviewConfig => ({
  issuer: ISSUER,
  secretKey: "sk_test_x",
  keys: clerk.keys,
  fetch: fakeClerk().fetchFn,
  apiKey: "sk-ant-test",
  ...o,
});
// Valid for days: one test asks again "tomorrow".
const token = (sub = "user_a") => signToken(clerk.signing, { sub, expires: "3d" });

async function call(db: Db, cfg: InterviewConfig, body: unknown, t?: string | null) {
  const res = await handleInterview(req("POST", INTERVIEW_PATH, t === null ? undefined : (t ?? (await token())), body), db, cfg);
  assert.ok(res, "handled");
  return { status: res.status, body: (await res.json()) as TurnResponse & { error?: string; message?: string } };
}

describe("the interview's plan", () => {
  it("draws the focus's questions by the seed, an opener first, none twice", () => {
    for (const focus of FOCUSES) {
      for (const length of Object.keys(LENGTHS) as Length[]) {
        for (const seed of [1, 2, 3, 99, 123456]) {
          const plan = planOf({ focus, length, seed });
          assert.equal(plan.length, LENGTHS[length], `${focus} ${length}`);
          assert.equal(plan[0].opener, true, "the first question opens");
          assert.equal(new Set(plan.map((q) => q.id)).size, plan.length, "no question twice");
          assert.deepEqual(planOf({ focus, length, seed }), plan, "the same seed, the same plan");
        }
      }
    }
  });

  it("asks what the focus is about", () => {
    const cats = (focus: (typeof FOCUSES)[number]) => new Set(planOf({ focus, length: "full", seed: 7 }).map((q) => q.cat));
    assert.deepEqual([...cats("scenarios")].sort(), ["personal", "scenario"]);
    assert.ok(!cats("leadership").has("technical"));
    assert.ok(cats("technical").has("technical") && cats("technical").has("performance") && cats("technical").has("regulations"));
    assert.ok(cats("mixed").has("scenario") && cats("mixed").has("operations"));
  });

  it("changes with the seed", () => {
    const plans = new Set([1, 2, 3, 4, 5, 6].map((seed) => planOf({ focus: "mixed", length: "full", seed }).map((q) => q.id).join()));
    assert.ok(plans.size >= 5, "six seeds, nearly six plans");
  });

  it("has a bank with unique IDs and the scenarios marked", () => {
    assert.equal(new Set(BANK.map((q) => q.id)).size, BANK.length);
    assert.ok(BANK.filter((q) => q.cat === "scenario" && q.people).length >= 10);
    assert.ok(BANK.filter((q) => q.opener).length >= 3);
  });
});

describe("the conversation the model is given", () => {
  it("opens on the setup and the plan, then the turns as the model wrote them", () => {
    const turns: Turn[] = [opening, answer("I am ready for command."), next(2), answer("Fuel policy…")];
    const m = messagesOf(SETUP, turns);
    assert.equal(m.length, 5);
    assert.equal(m[0].role, "user");
    assert.match(m[0].content, /Miguel, a first officer on the A320/);
    assert.match(m[0].content, /Plan: 5 questions/);
    for (const q of planOf(SETUP)) assert.ok(m[0].content.includes(q.q), q.id);
    assert.deepEqual(
      m.slice(1).map((x) => x.role),
      ["assistant", "user", "assistant", "user"]
    );
    assert.deepEqual(JSON.parse(m[1].content), { feedback: null, message: opening.message, questionNumber: 1, finished: false, overall: null });
    assert.equal(m[4].content, "Fuel policy…");
  });

  it("writes a turn's fields in the schema's order, whatever order they came in", () => {
    const t = { overall: null, finished: false, questionNumber: 2, message: "Next?", role: "interviewer", feedback: null } as InterviewerTurn;
    assert.equal(turnJson(t), '{"feedback":null,"message":"Next?","questionNumber":2,"finished":false,"overall":null}');
  });

  it("keeps the brief free of anything that changes between interviews (it is cached)", () => {
    assert.doesNotMatch(SYSTEM_PROMPT, /A320|Miguel|\d{4}-\d{2}-\d{2}/);
  });
});

describe("a turn of the interview", () => {
  it("opens the interview for a signed-in pilot and counts the turn", async () => {
    const { db, raw } = sqlite();
    const model = fakeModel(() => ({ ...opening, feedback: { rating: "weak", assessment: "x", betterAnswer: "y", english: null } }));
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: SETUP, turns: [] });
    assert.equal(status, 200);
    assert.equal(model.asked.length, 1);
    assert.equal(model.asked[0].length, 1, "the setup alone");
    assert.equal(body.turn.message, opening.message);
    assert.equal(body.turn.feedback, null, "nothing to judge on the opening");
    assert.equal(body.questions, 5);
    assert.equal(body.remainingToday, 79);
    const usage = raw.prepare("SELECT turns, input_tokens, output_tokens FROM interview_usage").all();
    assert.deepEqual(usage.map((r) => ({ ...r })), [{ turns: 1, input_tokens: 1200, output_tokens: 300 }]);
  });

  it("answers an answer with feedback and the next question", async () => {
    const { db } = sqlite();
    const model = fakeModel();
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: SETUP, turns: [opening, answer("Because I am ready.")] });
    assert.equal(status, 200);
    assert.equal(model.asked[0].length, 3);
    assert.equal(body.turn.feedback?.rating, "good");
    assert.equal(body.turn.questionNumber, 2);
  });

  it("closes with the verdict, and keeps the closing's overall only", async () => {
    const { db } = sqlite();
    const overall = { verdict: "recommend", summary: "Ready.", strengths: ["Calm"], workOn: ["Fuel figures"] };
    const closing = fakeModel(() => ({ ...next(5), finished: true, overall }));
    const done = await call(db, config({ ask: closing.ask }), { setup: SETUP, turns: [opening, answer("…")] });
    assert.equal(done.body.turn.finished, true);
    assert.deepEqual(done.body.turn.overall, overall);
    const early = fakeModel(() => ({ ...next(2), overall }));
    const notYet = await call(db, config({ ask: early.ask }), { setup: SETUP, turns: [opening, answer("…")] });
    assert.equal(notYet.body.turn.overall, null, "no verdict before the end");
  });

  it("keeps the question number within the plan", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => ({ ...next(2), questionNumber: 40 }));
    const { body } = await call(db, config({ ask: model.ask }), { setup: SETUP, turns: [opening, answer("…")] });
    assert.equal(body.turn.questionNumber, 5);
  });

  it("ends the interview at the answers' limit", async () => {
    const { db } = sqlite();
    const turns: Turn[] = [];
    for (let i = 0; i < maxAnswers("short"); i++) turns.push(next(1), answer("again"));
    turns[0] = opening;
    const { body } = await call(db, config({ ask: fakeModel().ask }), { setup: SETUP, turns });
    assert.equal(body.turn.finished, true);
    turns.push(next(5), answer("more"));
    const over = await call(db, config({ ask: fakeModel().ask }), { setup: SETUP, turns });
    assert.equal(over.status, 400);
  });

  it("refuses a transcript out of order, finished, or too long an answer", async () => {
    const { db } = sqlite();
    const cfg = config({ ask: fakeModel().ask });
    const bad = async (turns: unknown[], why: RegExp) => {
      const { status, body } = await call(db, cfg, { setup: SETUP, turns });
      assert.equal(status, 400);
      assert.match(body.message ?? "", why);
    };
    await bad([answer("Hello")], /interviewer's/);
    await bad([opening], /candidate's answer/);
    await bad([opening, answer("x"), next(2)], /candidate's answer/);
    await bad([{ ...opening, finished: true }, answer("x")], /over/);
    await bad([opening, answer("x".repeat(2001))], /at most 2000/);
    const wrongSetup = await call(db, cfg, { setup: { ...SETUP, focus: "chat" }, turns: [] });
    assert.equal(wrongSetup.status, 400);
  });

  it("is for signed-in pilots only, and closed without the API key", async () => {
    const { db } = sqlite();
    const model = fakeModel();
    assert.equal((await call(db, config({ ask: model.ask }), { setup: SETUP, turns: [] }, null)).status, 401);
    const closed = await call(db, config({ ask: model.ask, apiKey: undefined }), { setup: SETUP, turns: [] });
    assert.equal(closed.status, 503);
    assert.equal(closed.body.error, "not_configured");
    assert.equal(model.asked.length, 0, "the model never asked");
    const get = await handleInterview(req("GET", INTERVIEW_PATH, await token()), db, config());
    assert.equal(get?.status, 405);
  });

  it("stops at the daily limit, each pilot their own, and gives a failed turn back", async () => {
    const { db, raw } = sqlite();
    const ok = config({ ask: fakeModel().ask, dailyTurns: 2 });
    assert.equal((await call(db, ok, { setup: SETUP, turns: [] })).status, 200);
    const failing = config({
      dailyTurns: 2,
      ask: async () => {
        throw new Error("down");
      },
    });
    assert.equal((await call(db, failing, { setup: SETUP, turns: [] })).status, 500);
    const second = await call(db, ok, { setup: SETUP, turns: [] });
    assert.equal(second.status, 200, "the failed turn was given back");
    assert.equal(second.body.remainingToday, 0);
    const third = await call(db, ok, { setup: SETUP, turns: [] });
    assert.equal(third.status, 429);
    assert.equal(third.body.error, "daily_limit");
    assert.equal((await call(db, ok, { setup: SETUP, turns: [] }, await token("user_b"))).status, 200, "another pilot");
    // A new day, a new count.
    const tomorrow = config({ ask: fakeModel().ask, dailyTurns: 2, now: () => new Date(Date.now() + 86_400_000) });
    assert.equal((await call(db, tomorrow, { setup: SETUP, turns: [] })).status, 200);
    assert.equal((raw.prepare("SELECT COUNT(*) AS n FROM interview_usage").get() as { n: number }).n, 3);
  });

  it("forgets the pilot's usage with the account", async () => {
    const { db, raw } = sqlite();
    const cfg = config({ ask: fakeModel().ask });
    await call(db, cfg, { setup: SETUP, turns: [] });
    const res = await handleAuth(req("DELETE", "/api/account", await token()), db, cfg);
    assert.equal(res?.status, 200);
    assert.equal((raw.prepare("SELECT COUNT(*) AS n FROM interview_usage").get() as { n: number }).n, 0);
  });

  it("says when the model's answer does not read", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => ({ message: 42 }));
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: SETUP, turns: [] });
    assert.equal(status, 502);
    assert.equal(body.error, "model_failed");
  });

  it("is routed by the Worker, whose health says whether the key is set", async () => {
    const { raw } = sqlite();
    const env = { DB: d1Over(raw), CLERK_ISSUER: ISSUER };
    const health = await worker.fetch(req("GET", "/api/health"), env);
    assert.equal(((await health.json()) as { interviewer: boolean }).interviewer, false);
    const closed = await worker.fetch(req("POST", INTERVIEW_PATH, await token(), { setup: SETUP, turns: [] }), env);
    assert.equal(closed.status, 503);
    const withKey = await worker.fetch(req("GET", "/api/health"), { ...env, ANTHROPIC_API_KEY: "sk-ant-x" });
    assert.equal(((await withKey.json()) as { interviewer: boolean }).interviewer, true);
  });
});

// The live interview (22 Dec 2026): spoken both ways, so a turn is the
// fleet manager's line alone, and the coach is asked apart.
describe("a live interview's turn", () => {
  it("asks for the fleet manager's line alone, and passes on nothing of the coach's", async () => {
    const { db } = sqlite();
    const overall = { verdict: "recommend", summary: "Ready.", strengths: [], workOn: [] };
    const model = fakeModel(() => ({ ...next(5), finished: true, overall }));
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: SPOKEN, turns: [opening, answer("Because I am ready.")] });
    assert.equal(status, 200);
    assert.equal(model.tasks[0], LIVE);
    assert.equal(body.turn.message, "Question 5?");
    assert.equal(body.turn.finished, true);
    assert.equal(body.turn.feedback, null);
    assert.equal(body.turn.overall, null);
  });

  it("reads the model's three fields", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => ({ message: "Tell me about fuel.", questionNumber: 2, finished: false }));
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: SPOKEN, turns: [opening, answer("…")] });
    assert.equal(status, 200);
    assert.deepEqual(body.turn, { role: "interviewer", feedback: null, message: "Tell me about fuel.", questionNumber: 2, finished: false, overall: null });
  });

  it("gives the model its own lines back without the coach's words, whenever those came in", () => {
    const judged = messagesOf(SPOKEN, [opening, answer("One."), next(2), answer("Two.")]);
    const notYet = messagesOf(SPOKEN, [opening, answer("One."), next(2, { feedback: null }), answer("Two.")]);
    assert.deepEqual(judged, notYet, "the same conversation, so it stays cached");
    assert.deepEqual(JSON.parse(judged[1].content), { message: opening.message, questionNumber: 1, finished: false });
  });

  it("is written where the app does not say (older builds), or refused where it says something else", async () => {
    const { db } = sqlite();
    const model = fakeModel();
    const { mode: _, ...old } = SETUP;
    const { status, body } = await call(db, config({ ask: model.ask }), { setup: old, turns: [opening, answer("…")] });
    assert.equal(status, 200);
    assert.equal(model.tasks[0], WRITTEN);
    assert.equal(body.turn.feedback?.rating, "good");
    assert.equal((await call(db, config({ ask: model.ask }), { setup: { ...SETUP, mode: "video" }, turns: [] })).status, 400);
  });

  it("knows what silence is", () => {
    assert.ok(LIVE.system.includes(NO_ANSWER) && COACH.system.includes(NO_ANSWER));
    for (const t of [LIVE, COACH, VERDICT]) assert.doesNotMatch(t.system, /A320|Miguel|\d{4}-\d{2}-\d{2}/, "nothing that changes: it is cached");
  });
});

describe("the live interview's coach", () => {
  const coach = async (db: Db, cfg: InterviewConfig, body: unknown, t?: string | null) => {
    const res = await handleInterview(req("POST", COACH_PATH, t === null ? undefined : (t ?? (await token())), body), db, cfg);
    assert.ok(res, "handled");
    return { status: res.status, body: (await res.json()) as { feedback?: unknown; overall?: unknown; error?: string; message?: string } };
  };
  const FB = { rating: "fair", assessment: "Short.", betterAnswer: "I would…", english: null };
  const OVERALL = { verdict: "borderline", summary: "Nearly.", strengths: ["Calm"], workOn: ["Fuel"] };
  const over = next(5, { feedback: null, finished: true, message: "Thank you." });

  it("judges the last answer, the last thing it reads", async () => {
    const { db, raw } = sqlite();
    const model = fakeModel(() => ({ feedback: FB }));
    const turns = [opening, answer("One."), next(2, { feedback: null }), answer("Two.")];
    const { status, body } = await coach(db, config({ ask: model.ask }), { setup: SPOKEN, turns, part: "feedback" });
    assert.equal(status, 200);
    assert.deepEqual(body, { feedback: FB });
    assert.equal(model.tasks[0], COACH);
    const said = model.asked[0].map((m) => m.content);
    assert.match(said[0], /Plan: 5 questions/);
    assert.doesNotMatch(said[0], /Open the interview/);
    assert.match(said[said.length - 1], /^Candidate: Two\.$/);
    const usage = raw.prepare("SELECT turns, input_tokens FROM interview_usage").all();
    assert.deepEqual(usage.map((r) => ({ ...r })), [{ turns: 1, input_tokens: 1200 }]);
  });

  it("reads the interview in the same words as it grows", () => {
    const short = coachMessages(SPOKEN, [opening, answer("One.")], "feedback");
    const long = coachMessages(SPOKEN, [opening, answer("One."), next(2), answer("Two.")], "feedback");
    assert.deepEqual(long.slice(0, short.length), short);
  });

  it("says nothing of what was not an answer", async () => {
    const { db } = sqlite();
    const { status, body } = await coach(db, config({ ask: fakeModel(() => ({ feedback: null })).ask }), {
      setup: SPOKEN,
      turns: [opening, answer("Could you repeat that?")],
      part: "feedback",
    });
    assert.equal(status, 200);
    assert.deepEqual(body, { feedback: null });
  });

  it("gives the verdict on an interview that is over, with its own ratings before it", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => ({ overall: OVERALL }));
    const turns = [opening, answer("One."), next(2, { feedback: { ...FB, rating: "weak", english: null } as never }), answer("Two."), over];
    const { status, body } = await coach(db, config({ ask: model.ask }), { setup: SPOKEN, turns, part: "verdict" });
    assert.equal(status, 200);
    assert.deepEqual(body, { overall: OVERALL });
    assert.equal(model.tasks[0], VERDICT);
    const said = model.asked[0].map((m) => m.content);
    assert.match(said[said.length - 1], /answer 1: weak/);
    assert.match(said[said.length - 1], /answer 2: not rated/);
  });

  it("refuses the wrong moment, the wrong part and a stranger", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => ({ feedback: FB, overall: OVERALL }));
    const cfg = config({ ask: model.ask });
    const answered = [opening, answer("One.")];
    assert.equal((await coach(db, cfg, { setup: SPOKEN, turns: answered, part: "verdict" })).status, 400, "not over");
    assert.equal((await coach(db, cfg, { setup: SPOKEN, turns: [...answered, over], part: "feedback" })).status, 400, "no answer last");
    assert.equal((await coach(db, cfg, { setup: SPOKEN, turns: [], part: "feedback" })).status, 400, "nothing to judge");
    assert.equal((await coach(db, cfg, { setup: SPOKEN, turns: answered, part: "gossip" })).status, 400);
    assert.equal((await coach(db, cfg, { setup: SPOKEN, turns: answered, part: "feedback" }, null)).status, 401);
    assert.equal((await coach(db, config({ apiKey: undefined }), { setup: SPOKEN, turns: answered, part: "feedback" })).status, 503);
    assert.equal(model.asked.length, 0, "the model never asked");
  });

  it("counts with the day's turns, and gives a failure back", async () => {
    const { db, raw } = sqlite();
    const body = { setup: SPOKEN, turns: [opening, answer("One.")], part: "feedback" };
    const unread = await coach(db, config({ ask: fakeModel(() => ({ overall: null })).ask }), { ...body, turns: [...body.turns, over], part: "verdict" });
    assert.equal(unread.status, 502);
    assert.equal(unread.body.error, "model_failed");
    const failing: InterviewConfig["ask"] = async () => {
      throw new Error("down");
    };
    raw.exec("DELETE FROM interview_usage");
    assert.equal((await coach(db, config({ ask: failing, dailyTurns: 1 }), body)).status, 500);
    const ok = config({ ask: fakeModel(() => ({ feedback: FB })).ask, dailyTurns: 1 });
    assert.equal((await coach(db, ok, body)).status, 200, "the failed one was given back");
    const third = await coach(db, ok, body);
    assert.equal(third.status, 429);
    assert.equal(third.body.error, "daily_limit");
  });

  it("is routed by the Worker", async () => {
    const env = { DB: d1Over(sqlite().raw), CLERK_ISSUER: ISSUER };
    assert.equal((await worker.fetch(req("POST", COACH_PATH, await token(), {}), env)).status, 503);
  });
});

// For now (11 Dec 2026): a development build, signed out, with the guest key.
describe("a guest's interview", () => {
  const KEY = "guest-key";
  const asGuest = (path: string, body: unknown, key: string | null, session?: string) => {
    const r = req("POST", path, session, body);
    if (key !== null) r.headers.set(GUEST_HEADER, key);
    return r;
  };
  const OPEN = { setup: SETUP, turns: [] };

  it("is taken with the key, without asking Clerk, every guest one account", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => opening);
    const noClerk = (async () => assert.fail("Clerk was asked")) as unknown as typeof fetch;
    const cfg = config({ ask: model.ask, guestKey: KEY, dailyTurns: 2, fetch: noClerk });
    for (const status of [200, 200, 429]) assert.equal((await handleInterview(asGuest(INTERVIEW_PATH, OPEN, KEY), db, cfg))?.status, status);
    assert.deepEqual({ ...(await db.first("SELECT clerk_user_id, email FROM accounts")) }, { clerk_user_id: GUEST_USER, email: null });
  });

  it("is refused without the key, with a wrong one, or where the Worker has none", async () => {
    const { db } = sqlite();
    const model = fakeModel(() => opening);
    for (const path of [INTERVIEW_PATH, VOICE_PATH]) {
      const body = path === VOICE_PATH ? { text: "Hello" } : OPEN;
      const open = config({ ask: model.ask, voiceKey: "xi", guestKey: KEY });
      for (const key of [null, "", "wrong"]) assert.equal((await handleInterview(asGuest(path, body, key), db, open))?.status, 401);
      for (const guestKey of [undefined, ""]) {
        for (const key of [KEY, ""]) assert.equal((await handleInterview(asGuest(path, body, key), db, { ...open, guestKey }))?.status, 401);
      }
      // A bad session is not let in by the key.
      assert.equal((await handleInterview(asGuest(path, body, KEY, "not-a-token"), db, open))?.status, 401);
    }
    assert.equal(model.asked.length, 0);
  });

  it("is let in by the Worker's INTERVIEW_GUEST_KEY", async () => {
    const env = { DB: d1Over(sqlite().raw), CLERK_ISSUER: ISSUER, ANTHROPIC_API_KEY: "sk-ant-x" };
    // Past the door, a body that does not read is refused for itself.
    assert.equal((await worker.fetch(asGuest(INTERVIEW_PATH, {}, KEY), env)).status, 401);
    assert.equal((await worker.fetch(asGuest(INTERVIEW_PATH, {}, KEY), { ...env, INTERVIEW_GUEST_KEY: KEY })).status, 400);
  });

  it("hears the fleet manager", async () => {
    const { db } = sqlite();
    const voiceFetch = (async () => new Response(new Uint8Array([1, 2, 3]))) as unknown as typeof fetch;
    const res = await handleInterview(asGuest(VOICE_PATH, { text: "Hello" }, KEY), db, config({ voiceKey: "xi", voiceFetch, guestKey: KEY }));
    assert.equal(res?.status, 200);
    assert.equal(res?.headers.get("content-type"), "audio/mpeg");
  });
});

// Claude through the SDK, against a stand-in for Anthropic's API.
describe("the request to Claude", () => {
  function anthropic(reply: (body: Record<string, unknown>) => Response) {
    const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
    const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      sent.push({ url: String(input), headers: new Headers(init?.headers), body });
      return reply(body);
    }) as typeof fetch;
    return { sent, fetchFn };
  }
  const message = (content: unknown[], stop = "end_turn") =>
    Response.json({
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: INTERVIEW_MODEL,
      content,
      stop_reason: stop,
      stop_sequence: null,
      usage: { input_tokens: 100, cache_read_input_tokens: 900, cache_creation_input_tokens: 50, output_tokens: 250 },
    });

  it("asks Sonnet 5.5 for a turn in the schema, the brief cached, at low effort", async () => {
    const turn = { feedback: null, message: "Welcome.", questionNumber: 1, finished: false, overall: null };
    const api = anthropic(() => message([{ type: "thinking", thinking: "", signature: "sig" }, { type: "text", text: JSON.stringify(turn) }]));
    const reply = await askInterviewer(messagesOf(SETUP, []), { apiKey: "sk-ant-test", fetch: api.fetchFn, user: "acc_1" });
    assert.deepEqual(reply.output, turn);
    assert.deepEqual(reply.usage, { input: 1050, output: 250 });
    assert.equal(api.sent.length, 1);
    const { url, headers, body } = api.sent[0];
    assert.match(url, /\/v1\/messages/);
    // The key, as the SDK sends it (a bearer token since API version 2026-10-21).
    assert.ok(headers.get("x-api-key") === "sk-ant-test" || headers.get("authorization") === "Bearer sk-ant-test");
    assert.match(headers.get("anthropic-beta") ?? "", /server-side-fallback-2026-07-01/);
    assert.equal(body.model, "claude-sonnet-5-5");
    assert.equal(body.fallbacks, "default");
    assert.deepEqual(body.thinking, { type: "adaptive" });
    const out = body.output_config as { effort: string; format: { type: string; schema: { required: string[] } } };
    assert.equal(out.effort, "low");
    assert.equal(out.format.type, "json_schema");
    assert.deepEqual(out.format.schema.required, ["feedback", "message", "questionNumber", "finished", "overall"]);
    const system = body.system as { text: string; cache_control: unknown }[];
    assert.equal(system[0].text, SYSTEM_PROMPT);
    assert.deepEqual(system[0].cache_control, { type: "ephemeral" });
    assert.deepEqual(body.cache_control, { type: "ephemeral" });
    assert.deepEqual(body.metadata, { user_id: "acc_1" });
    assert.equal(body.temperature, undefined);
  });

  it("asks a live turn with its own brief and shape, the rest the same", async () => {
    const api = anthropic(() => message([{ type: "text", text: '{"message":"Hello.","questionNumber":1,"finished":false}' }]));
    await askInterviewer(messagesOf(SPOKEN, []), { apiKey: "k", fetch: api.fetchFn, task: LIVE });
    const { body } = api.sent[0];
    const out = body.output_config as { effort: string; format: { schema: { required: string[] } } };
    assert.deepEqual(out.format.schema.required, ["message", "questionNumber", "finished"]);
    assert.equal((body.system as { text: string }[])[0].text, LIVE.system);
    assert.equal(body.model, INTERVIEW_MODEL);
    assert.equal(out.effort, "low");
  });

  it("turns a refusal, a busy API and a refused key into the interview's errors", async () => {
    const msgs = messagesOf(SETUP, []);
    const refused = anthropic(() => message([{ type: "text", text: "" }], "refusal"));
    await assert.rejects(askInterviewer(msgs, { apiKey: "k", fetch: refused.fetchFn }), { code: "declined" });
    const busy = anthropic(() => Response.json({ type: "error", error: { type: "rate_limit_error", message: "slow down" } }, { status: 429 }));
    await assert.rejects(askInterviewer(msgs, { apiKey: "k", fetch: busy.fetchFn }), { code: "busy", status: 503 });
    const badKey = anthropic(() => Response.json({ type: "error", error: { type: "authentication_error", message: "bad key" } }, { status: 401 }));
    await assert.rejects(askInterviewer(msgs, { apiKey: "k", fetch: badKey.fetchFn }), { code: "not_configured" });
    const cut = anthropic(() => message([{ type: "text", text: '{"feedback":' }], "max_tokens"));
    await assert.rejects(askInterviewer(msgs, { apiKey: "k", fetch: cut.fetchFn }), { code: "model_failed" });
  });

  it("serves a whole turn through the handler with the SDK", async () => {
    const { db } = sqlite();
    const turn = { feedback: null, message: "Welcome, take a seat.", questionNumber: 1, finished: false, overall: null };
    const api = anthropic(() => message([{ type: "text", text: JSON.stringify(turn) }]));
    const { status, body } = await call(db, config({ modelFetch: api.fetchFn }), { setup: SETUP, turns: [] });
    assert.equal(status, 200);
    assert.equal(body.turn.message, "Welcome, take a seat.");
    assert.equal((api.sent[0].body.messages as unknown[]).length, 1);
  });
});

// The fleet manager's voice, against a stand-in for ElevenLabs.
describe("the fleet manager's voice", () => {
  const MP3 = new Uint8Array([0x49, 0x44, 0x33, 4]);
  function eleven(reply: () => Response = () => new Response(MP3, { headers: { "content-type": "audio/mpeg" } })) {
    const sent: { url: URL; headers: Headers; body: Record<string, unknown> }[] = [];
    const voiceFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      sent.push({ url: new URL(String(input)), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
      return reply();
    }) as typeof fetch;
    return { sent, voiceFetch };
  }
  const ask = async (db: Db, cfg: InterviewConfig, text: unknown, t?: string | null) => {
    const res = await handleInterview(req("POST", VOICE_PATH, t === null ? undefined : (t ?? (await token())), { text }), db, cfg);
    assert.ok(res, "handled");
    return res;
  };
  const codeOf = async (res: Response) => ((await res.json()) as { error: string }).error;
  const spoken = (raw: ReturnType<typeof sqlite>["raw"]) =>
    raw.prepare("SELECT characters FROM interview_voice_usage").all().map((r) => (r as { characters: number }).characters);

  it("speaks a message as an MP3 and counts its characters", async () => {
    const { db, raw } = sqlite();
    const api = eleven();
    const res = await ask(db, config({ voiceKey: "el-test", voiceFetch: api.voiceFetch }), opening.message);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "audio/mpeg");
    assert.deepEqual(new Uint8Array(await res.arrayBuffer()), MP3);
    const { url, headers, body } = api.sent[0];
    assert.equal(url.origin + url.pathname, `https://api.elevenlabs.io/v1/text-to-speech/${DEFAULT_VOICE}`);
    assert.equal(headers.get("xi-api-key"), "el-test");
    assert.equal(body.text, opening.message);
    assert.equal(body.model_id, VOICE_MODEL);
    assert.deepEqual(spoken(raw), [opening.message.length]);
  });

  it("takes the voice chosen on the Worker", async () => {
    const { db } = sqlite();
    const api = eleven();
    await ask(db, config({ voiceKey: "k", voiceId: "other", voiceFetch: api.voiceFetch }), "Hello.");
    assert.ok(api.sent[0].url.pathname.endsWith("/other"));
  });

  it("is for signed-in pilots only, closed without its key, and for a message's length", async () => {
    const { db } = sqlite();
    const api = eleven();
    const cfg = config({ voiceKey: "k", voiceFetch: api.voiceFetch });
    assert.equal((await ask(db, cfg, "Hello.", null)).status, 401);
    const closed = await ask(db, config({ voiceFetch: api.voiceFetch }), "Hello.");
    assert.equal(closed.status, 503);
    assert.equal(await codeOf(closed), "voice_not_configured");
    for (const bad of ["", 3, "x".repeat(MAX_SPOKEN + 1)]) assert.equal((await ask(db, cfg, bad)).status, 400);
    assert.equal(api.sent.length, 0, "ElevenLabs never asked");
  });

  it("stops at the day's characters, each pilot their own, and gives a failure back", async () => {
    const { db, raw } = sqlite();
    const cfg = (voiceFetch: typeof fetch) => config({ voiceKey: "k", voiceFetch, dailyVoiceChars: 10 });
    assert.equal((await ask(db, cfg(eleven().voiceFetch), "x".repeat(11))).status, 429, "longer than the day's, at once");
    assert.equal((await ask(db, cfg(eleven().voiceFetch), "123456")).status, 200);
    assert.equal((await ask(db, cfg(eleven(() => new Response("{}", { status: 500 })).voiceFetch), "1234")).status, 503);
    assert.deepEqual(spoken(raw), [6], "the failure given back");
    const over = await ask(db, cfg(eleven().voiceFetch), "12345");
    assert.equal(over.status, 429);
    assert.equal(await codeOf(over), "voice_limit");
    assert.equal((await ask(db, cfg(eleven().voiceFetch), "1234")).status, 200, "up to the limit");
    assert.equal((await ask(db, cfg(eleven().voiceFetch), "12345", await token("user_b"))).status, 200, "another pilot");
  });

  it("turns ElevenLabs' errors into the interview's", async () => {
    const { db } = sqlite();
    const code = async (status: number, c: string) =>
      codeOf(await ask(db, config({ voiceKey: "k", voiceFetch: eleven(() => Response.json({ detail: { code: c } }, { status })).voiceFetch }), "Hello."));
    assert.equal(await code(402, "insufficient_credits"), "voice_spent");
    assert.equal(await code(401, "invalid_api_key"), "voice_not_configured");
    assert.equal(await code(404, "voice_not_found"), "voice_not_configured");
    assert.equal(await code(429, "rate_limit_exceeded"), "busy");
    assert.equal(await code(422, "none"), "voice_failed");
    const empty = await ask(db, config({ voiceKey: "k", voiceFetch: eleven(() => new Response(null)).voiceFetch }), "Hello.");
    assert.equal(await codeOf(empty), "voice_failed", "no sound is a failure");
    const down = (async () => {
      throw new TypeError("down");
    }) as typeof fetch;
    assert.equal(await codeOf(await ask(db, config({ voiceKey: "k", voiceFetch: down }), "Hello.")), "voice_unreachable");
  });

  it("is routed by the Worker and forgotten with the account", async () => {
    const { db, raw } = sqlite();
    const env = { DB: d1Over(raw), CLERK_ISSUER: ISSUER };
    assert.equal((await worker.fetch(req("POST", VOICE_PATH, await token(), { text: "Hello." }), env)).status, 503);
    const health = await worker.fetch(req("GET", "/api/health"), { ...env, ELEVENLABS_API_KEY: "k" });
    assert.equal(((await health.json()) as { voice: boolean }).voice, true);
    const cfg = config({ voiceKey: "k", voiceFetch: eleven().voiceFetch });
    await ask(db, cfg, "Hello.");
    await handleAuth(req("DELETE", "/api/account", await token()), db, cfg);
    assert.deepEqual(spoken(raw), []);
  });
});

// A live turn said as it is written (spoken.ts), against stand-ins for both.
describe("a live turn with its voice", () => {
  const MESSAGE = "Let's turn to your work as a first officer. When did you last \"speak up\"?";
  const FIRST = "Let's turn to your work as a first officer.";
  const LINE = { message: MESSAGE, questionNumber: 1, finished: false };
  const JSON_LINE = JSON.stringify(LINE);

  // ElevenLabs saying each text as its own bytes, and Claude writing the
  // line a character at a time.
  function services(o: { voice?: (n: number) => Response; output?: unknown; fail?: Error } = {}) {
    const said: { text: string; url: URL }[] = [];
    const saidWhen: string[] = [];
    const tasks: Task[] = [];
    let written = "";
    const voiceFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const { text } = JSON.parse(String(init?.body)) as { text: string };
      said.push({ text, url: new URL(String(input)) });
      saidWhen.push(written);
      return o.voice?.(said.length) ?? new Response(new TextEncoder().encode(`<${text}>`));
    }) as typeof fetch;
    const ask: InterviewConfig["ask"] = async (_, { onText, task }) => {
      tasks.push(task!);
      for (let i = 1; onText && i <= JSON_LINE.length; i++) {
        written = JSON_LINE.slice(0, i);
        onText(written);
        await new Promise((r) => setImmediate(r));
      }
      if (o.fail) throw o.fail;
      return { output: o.output ?? LINE, usage: { input: 1, output: 1 } };
    };
    return { said, saidWhen, tasks, cfg: { ask, voiceFetch, voiceKey: "k" } };
  }
  const post = async (db: Db, cfg: InterviewConfig, body: Record<string, unknown> = { setup: SPOKEN, turns: [], spoken: true }) =>
    (await handleInterview(req("POST", INTERVIEW_PATH, await token(), body), db, cfg))!;
  const framesOf = async (res: Response) => {
    const all = new Uint8Array(await res.arrayBuffer());
    const frames: string[] = [];
    for (let at = 0; at < all.length; ) {
      const n = new DataView(all.buffer).getUint32(at);
      frames.push(new TextDecoder().decode(all.slice(at + 4, at + 4 + n)));
      at += 4 + n;
    }
    return frames;
  };
  const characters = (raw: ReturnType<typeof sqlite>["raw"]) =>
    (raw.prepare("SELECT SUM(characters) AS n FROM interview_voice_usage").get() as { n: number | null }).n ?? 0;

  it("reads the message out of a turn half written", () => {
    assert.equal(messageSoFar(""), null);
    assert.equal(messageSoFar('{"mess'), null);
    assert.equal(messageSoFar('{"questionNumber":1,"message":"Hi'), null, "only where it comes first");
    assert.deepEqual(messageSoFar('{"message":"'), { text: "", whole: false });
    assert.deepEqual(messageSoFar('{ "message": "Say \\'), { text: "Say ", whole: false }, "half an escape");
    assert.deepEqual(messageSoFar('{"message":"caf\\u00e'), { text: "caf", whole: false });
    assert.deepEqual(messageSoFar('{"message":"a \\"b\\" caf\\u00e9","q'), { text: 'a "b" café', whole: true });
  });

  it("begins at a sentence that has ended and is long enough", () => {
    assert.equal(firstPiece(FIRST), 0, "it may go on");
    assert.equal(firstPiece(`${FIRST} W`), FIRST.length);
    assert.equal(firstPiece("Thank you. What would"), 0, "too short to say alone");
    const joined = "Thank you. What would you do first?";
    assert.equal(firstPiece(`${joined} And`), joined.length);
    assert.equal(firstPiece("Your fuel at the alternate is 3.5 tonnes"), 0);
    assert.equal(firstPiece("You are flying today with Capt. Jones"), 0);
  });

  it("asks for the first sentence while the rest is written, and sends the turn, then its sound", async () => {
    const { db, raw } = sqlite();
    const s = services();
    const res = await post(db, config(s.cfg));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), SPOKEN_TYPE);
    const [turn, ...sound] = await framesOf(res);
    assert.equal((JSON.parse(turn) as TurnResponse).turn.message, MESSAGE);
    assert.equal(sound.pop(), "", "all of it came");
    assert.equal(sound.join(""), `<${FIRST}>< When did you last "speak up"?>`);
    assert.ok(s.saidWhen[0].length < JSON_LINE.length, "before Claude had finished");
    assert.ok(s.said[0].url.pathname.endsWith(`/${DEFAULT_VOICE}/stream`));
    assert.equal(s.said[0].url.searchParams.get("output_format"), "pcm_24000");
    assert.equal(characters(raw), MESSAGE.length);
    assert.equal(s.tasks[0], LIVE_ACKNOWLEDGED);
  });

  it("is told that a word has been said, and only then", async () => {
    assert.notEqual(LIVE_ACKNOWLEDGED.system, LIVE.system);
    assert.match(LIVE_ACKNOWLEDGED.system, /already been said/);
    const { db } = sqlite();
    const s = services();
    const res = await post(db, config(s.cfg), { setup: SPOKEN, turns: [] });
    assert.match(res.headers.get("content-type")!, /json/, "an app from before it");
    assert.equal(s.tasks[0], LIVE);
    const written = await post(db, config(s.cfg), { setup: SETUP, turns: [], spoken: true });
    assert.match(written.headers.get("content-type")!, /json/, "not in the written interview");
    assert.equal(s.tasks[1], WRITTEN);
    assert.equal(s.said.length, 0);
    const mute = await post(db, config({ ...s.cfg, voiceKey: undefined }));
    assert.match(mute.headers.get("content-type")!, /json/, "no voice to give");
  });

  it("gives the turn though the voice fails, cut short and not charged", async () => {
    for (const voice of [
      () => Response.json({ detail: { code: "busy" } }, { status: 429 }),
      (n: number) => (n === 1 ? new Response("ok") : new Response(null, { status: 500 })),
      () => new Response(new Uint8Array(0)),
    ]) {
      const { db, raw } = sqlite();
      const frames = await framesOf(await post(db, config(services({ voice }).cfg)));
      assert.equal((JSON.parse(frames[0]) as TurnResponse).turn.message, MESSAGE);
      assert.notEqual(frames[frames.length - 1], "", "no end to it");
      assert.equal(characters(raw), 0);
    }
  });

  it("stops at the day's characters", async () => {
    const { db, raw } = sqlite();
    const s = services();
    const frames = await framesOf(await post(db, config({ ...s.cfg, dailyVoiceChars: FIRST.length })));
    assert.deepEqual(s.said.map((x) => x.text), [FIRST]);
    assert.notEqual(frames[frames.length - 1], "");
    assert.equal(characters(raw), 0);
  });

  it("says nothing of a line that was changed after it was begun", async () => {
    const { db, raw } = sqlite();
    const frames = await framesOf(await post(db, config(services({ output: { ...LINE, message: "Shall we go on?" } }).cfg)));
    assert.equal(frames.length, 1, "the turn alone");
    assert.equal(characters(raw), 0);
  });

  it("answers a turn that failed as before, the voice given back", async () => {
    const { db, raw } = sqlite();
    const res = await post(db, config(services({ fail: new ModelError("busy", "The interviewer is busy.", 503) }).cfg));
    assert.equal(res.status, 503);
    assert.equal(characters(raw), 0);
  });

  it("streams the request to Claude", async () => {
    const events = [
      { type: "message_start", message: { id: "m", type: "message", role: "assistant", model: INTERVIEW_MODEL, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 5, output_tokens: 0 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: JSON_LINE.slice(0, 20) } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: JSON_LINE.slice(20) } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 9 } },
      { type: "message_stop" },
    ];
    let sent: Record<string, unknown> = {};
    const modelFetch = (async (_: RequestInfo | URL, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
    }) as typeof fetch;
    const heard: string[] = [];
    const reply = await askInterviewer(messagesOf(SPOKEN, []), { apiKey: "k", fetch: modelFetch, task: LIVE, onText: (t) => heard.push(t) });
    assert.equal(sent.stream, true);
    assert.deepEqual(heard, [JSON_LINE.slice(0, 20), JSON_LINE]);
    assert.deepEqual(reply, { output: LINE, usage: { input: 5, output: 9 } });
  });
});
