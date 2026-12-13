// The command upgrade interview's app side (components/interview): the
// setup, where the interview is, what the server's answer and the saved
// file read as, and the list kept on the device.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CONSENT_COPY, CONSENT_VERSION, interviewAllowed, NO_CONSENT, parseConsent, voiceAllowed, withInterview, withVoice } from "../interview/consent";

import {
  answerProblem,
  canSpeak,
  currentQuestion,
  interviewAircraftOf,
  isFinished,
  MAX_ANSWER,
  MAX_KEPT,
  newEntry,
  newSetup,
  nextStep,
  overallOf,
  parseEntries,
  parseTurn,
  parseTurnReply,
  ratingsLine,
  ratingsOf,
  voiceFileName,
  tileLine,
  withEntry,
  type InterviewEntry,
  type InterviewerTurn,
  type Turn,
} from "../interview/interview";
import { demoTurn } from "../interview/demo";

const asked = (n: number, extra: Partial<InterviewerTurn> = {}): InterviewerTurn => ({
  role: "interviewer",
  feedback: null,
  message: `Question ${n}?`,
  questionNumber: n,
  finished: false,
  overall: null,
  ...extra,
});
const answer = (text = "My answer."): Turn => ({ role: "candidate", text });
const fb = (rating: "strong" | "good" | "fair" | "weak") => ({ rating, assessment: "Why.", betterAnswer: "Better.", english: null });

const setup = newSetup({ focus: "mixed", length: "short", aircraft: "A320" }, "Miguel", () => 0.5);
const entryOf = (turns: Turn[]): InterviewEntry => ({ ...newEntry(setup, new Date("2026-12-10T10:00:00Z"), () => 0.25), turns });

describe("interview setup", () => {
  it("names the pilot by a usable username only", () => {
    assert.equal(setup.name, "Miguel");
    assert.equal(setup.seed, Math.floor(0.5 * 0xffffffff));
    assert.equal(newSetup({ focus: "mixed", length: "short", aircraft: "A320" }, "Pilot").name, null);
    assert.equal(newSetup({ focus: "mixed", length: "short", aircraft: "A320" }, null).name, null);
    assert.equal(newSetup({ focus: "mixed", length: "short", aircraft: "A320" }, "Bad name!").name, null);
  });

  it("takes the pilot's type, else the A320", () => {
    assert.equal(interviewAircraftOf("A350"), "A350");
    assert.equal(interviewAircraftOf("B737"), "A320");
    assert.equal(interviewAircraftOf(undefined), "A320");
  });

  it("starts an entry with the plan's length and no turns", () => {
    const e = entryOf([]);
    assert.equal(e.questions, 5);
    assert.equal(e.at, "2026-12-10T10:00:00.000Z");
    assert.deepEqual(e.turns, []);
  });
});

describe("where the interview is", () => {
  it("waits for the fleet manager, then the pilot, then is over", () => {
    assert.equal(nextStep(entryOf([])), "ask");
    assert.equal(nextStep(entryOf([asked(1)])), "answer");
    assert.equal(nextStep(entryOf([asked(1), answer()])), "ask");
    const over = entryOf([asked(1), answer(), asked(1, { finished: true, feedback: fb("good"), overall: { verdict: "recommend", summary: "Ready.", strengths: [], workOn: [] } })]);
    assert.equal(nextStep(over), "over");
    assert.equal(isFinished(over), true);
    assert.equal(overallOf(over)?.verdict, "recommend");
  });

  it("reads the question being asked and the ratings so far", () => {
    const e = entryOf([asked(1), answer(), asked(2, { feedback: fb("fair") }), answer(), asked(2, { feedback: fb("strong") }), answer(), asked(3, { feedback: fb("fair") })]);
    assert.equal(currentQuestion(e), 3);
    assert.deepEqual(ratingsOf(e), ["fair", "strong", "fair"]);
    assert.equal(ratingsLine(e), "1 strong · 2 fair");
    assert.equal(ratingsLine(entryOf([asked(1)])), "No answers yet");
    assert.equal(overallOf(e), null);
  });

  it("checks an answer before it goes", () => {
    assert.equal(answerProblem("  "), "Type your answer first");
    assert.equal(answerProblem(" Because I am ready. "), null);
    assert.match(answerProblem("x".repeat(MAX_ANSWER + 1)) ?? "", /At most/);
  });
});

describe("what comes back", () => {
  it("reads the server's reply", () => {
    const reply = parseTurnReply({
      turn: { feedback: fb("weak"), message: "Next.", questionNumber: 2, finished: false, overall: { verdict: "recommend", summary: "x", strengths: [], workOn: [] } },
      questions: 10,
      remainingToday: 41,
    });
    assert.ok(reply);
    assert.equal(reply.turn.role, "interviewer");
    assert.equal(reply.turn.feedback?.rating, "weak");
    assert.equal(reply.turn.overall, null, "no verdict before the end");
    assert.equal(reply.questions, 10);
    assert.equal(reply.remainingToday, 41);
  });

  it("refuses what does not read", () => {
    assert.equal(parseTurnReply(null), null);
    assert.equal(parseTurnReply({ turn: { message: 3 } }), null);
    assert.equal(parseTurn({ role: "candidate" }), null);
    assert.equal(parseTurn({ role: "judge", text: "x" }), null);
    // A feedback that does not read is dropped, the turn kept.
    const t = parseTurn({ role: "interviewer", feedback: { rating: "great" }, message: "Hi.", questionNumber: 1 });
    assert.ok(t && t.role === "interviewer");
    assert.equal(t.feedback, null);
    assert.equal(t.finished, false);
  });

  it("reads the saved file back as it was written", () => {
    const e = entryOf([asked(1), answer("Why command?"), asked(2, { feedback: { ...fb("good"), english: "Say 'since', not 'for'." } })]);
    assert.deepEqual(parseEntries(JSON.stringify([e])), [e]);
    assert.equal(parseEntries("not json"), null);
    assert.equal(parseEntries(null), null);
    assert.deepEqual(parseEntries(JSON.stringify([{ v: 2 }, { ...e, setup: { ...e.setup, focus: "golf" } }])), []);
  });
});

describe("the interviews kept", () => {
  it("updates one in place and keeps the newest", () => {
    const a = { ...entryOf([]), id: "a", at: "2026-12-01T00:00:00Z" };
    const b = { ...entryOf([]), id: "b", at: "2026-12-02T00:00:00Z" };
    let list = withEntry(withEntry([], b), a);
    assert.deepEqual(list.map((e) => e.id), ["a", "b"]);
    list = withEntry(list, { ...a, turns: [asked(1)] });
    assert.equal(list.length, 2);
    assert.equal(list[0].turns.length, 1);
    for (let i = 0; i < MAX_KEPT + 5; i++) list = withEntry(list, { ...a, id: `n${i}`, at: `2026-12-03T00:00:${String(i).padStart(2, "0")}Z` });
    assert.equal(list.length, MAX_KEPT);
    assert.equal(list[list.length - 1].id, `n${MAX_KEPT + 4}`);
  });

  it("says on Home's tile what the pilot has done", () => {
    assert.match(tileLine([]), /Practise/);
    assert.equal(tileLine([entryOf([asked(1)])]), "An interview to carry on");
    const over = entryOf([asked(1), answer(), asked(1, { finished: true, overall: { verdict: "borderline", summary: "x", strengths: [], workOn: [] } })]);
    assert.equal(tileLine([over]), "1 interview · Last: Borderline");
  });
});

describe("the demo interview", () => {
  it("plays through to a verdict, each turn reading as the server's would", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    let e = entryOf([]);
    for (let i = 0; i < 10 && nextStep(e) !== "over"; i++) {
      if (nextStep(e) === "answer") {
        e = { ...e, turns: [...e.turns, answer()] };
        continue;
      }
      const pending = demoTurn(e);
      t.mock.timers.tick(1000);
      const reply = await pending;
      assert.ok(parseTurnReply(JSON.parse(JSON.stringify(reply))), `turn ${i}`);
      e = { ...e, turns: [...e.turns, reply.turn] };
    }
    assert.equal(nextStep(e), "over");
    assert.ok(overallOf(e));
  });
});

describe("the fleet manager's voice", () => {
  it("keeps each message's recording under its own name", () => {
    const name = voiceFileName("Why command?");
    assert.match(name, /^interview-voice-[0-9a-f]{16}\.mp3$/);
    assert.equal(voiceFileName("Why command?"), name);
    const others = ["Why command", "why command?", "", "Tell me about fuel."].map(voiceFileName);
    assert.equal(new Set([name, ...others]).size, 5);
  });

  it("speaks what the server would take", () => {
    assert.equal(canSpeak("Good morning."), true);
    assert.equal(canSpeak("  "), false);
    assert.equal(canSpeak("x".repeat(2001)), false);
  });
});

// The pilot's permission for the outside AI (consent.ts, 13 Dec 2026, App
// Store guideline 5.1.2(i)): nothing given until agreed, each choice on its
// own, an older version's permission no permission, a bad file none.
describe("interview consent", () => {
  const at = new Date("2026-12-13T20:00:00Z");

  it("allows nothing until the pilot agrees", () => {
    assert.equal(interviewAllowed(NO_CONSENT), false);
    assert.equal(voiceAllowed(NO_CONSENT), false);
    assert.equal(interviewAllowed(null), false);
    assert.equal(voiceAllowed(undefined), false);
  });

  it("keeps the interview and the voice apart", () => {
    const interview = withInterview(NO_CONSENT, true, at);
    assert.equal(interviewAllowed(interview), true);
    assert.equal(voiceAllowed(interview), false);
    assert.equal(interview.interview, at.toISOString());
    const both = withVoice(interview, true, at);
    assert.equal(voiceAllowed(both), true);
    const voiceOff = withVoice(both, false);
    assert.equal(voiceAllowed(voiceOff), false);
    assert.equal(interviewAllowed(voiceOff), true);
    assert.equal(interviewAllowed(withInterview(both, false)), false);
  });

  it("reads back what it saved, and nothing else", () => {
    const both = withVoice(withInterview(NO_CONSENT, true, at), true, at);
    assert.deepEqual(parseConsent(JSON.stringify(both)), both);
    assert.equal(parseConsent(null), null);
    assert.equal(parseConsent("not json"), null);
    assert.equal(parseConsent(JSON.stringify({ ...both, version: CONSENT_VERSION - 1 })), null);
    assert.deepEqual(parseConsent(JSON.stringify({ version: CONSENT_VERSION, interview: "yes", voice: 3 })), NO_CONSENT);
  });

  it("names both providers in what the pilot reads", () => {
    assert.match(CONSENT_COPY.where, /Anthropic/);
    assert.match(CONSENT_COPY.voiceDetail, /ElevenLabs/);
    assert.match(CONSENT_COPY.voiceAskMessage, /ElevenLabs/);
    assert.match(CONSENT_COPY.revoke, /Profile/);
  });
});
