// The live interview's turn-taking (components/interview/live.ts): who
// speaks, when the pilot has said nothing or finished, the coach asked in
// the background, and what happens when something fails or the app leaves.
// The voice, the microphone and the server are stand-ins, the clock is
// driven by hand.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newEntry, newSetup, NO_ANSWER, overallOf, ratingsOf, coachOwes, type Feedback, type InterviewEntry, type InterviewerTurn, type Overall, type TurnReply } from "../interview/interview";
import { ACKNOWLEDGEMENTS, askOwed, END_MS, ENDED_MS, LiveInterview, NOISE_MS, PROMPT_LINE, silence, START_MS, TRAILING_MS, type LiveDeps, type LiveState } from "../interview/live";

const line = (n: number, extra: Partial<InterviewerTurn> = {}): InterviewerTurn => ({
  role: "interviewer",
  feedback: null,
  message: `Question ${n}?`,
  questionNumber: n,
  finished: false,
  overall: null,
  ...extra,
});
const GOOD: Feedback = { rating: "good", assessment: "Sound.", betterAnswer: "I would…", english: null };
const VERDICT: Overall = { verdict: "recommend", summary: "Ready.", strengths: [], workOn: [] };
const entryOf = (...turns: InterviewEntry["turns"]): InterviewEntry => ({
  ...newEntry(newSetup({ focus: "mixed", length: "short", aircraft: "A320", mode: "live" }, null, () => 0.5), new Date("2026-12-22T10:00:00Z"), () => 0.5),
  turns,
});

// Lets every promise that is ready run.
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

type Pending<T> = { args: unknown[]; resolve: (v: T) => void; reject: (e: Error) => void };

// The interview on a stand-in phone: each request waits for the test.
function phone(entry: InterviewEntry) {
  let now = 1000;
  const asks: Pending<TurnReply>[] = [];
  const feedbacks: Pending<Feedback | null>[] = [];
  const verdicts: Pending<Overall>[] = [];
  const says: (Pending<void> & { text: string; onStart: () => void })[] = [];
  const listens: string[] = [];
  const saved: InterviewEntry[] = [];
  const words: { text: string; over: () => void }[] = [];
  let hushed = 0;
  let last = "";
  const wait = <T,>(list: Pending<T>[], ...args: unknown[]) => new Promise<T>((resolve, reject) => list.push({ args, resolve, reject }));
  let state!: LiveState;
  const deps: LiveDeps = {
    ask: (e) => wait(asks, e),
    feedback: (e, i) => wait(feedbacks, e, i),
    verdict: (e) => wait(verdicts, e),
    say: (text, onStart) => new Promise<void>((resolve, reject) => says.push({ args: [], text, onStart, resolve, reject })),
    prepare: () => {},
    acknowledge: (text) => (p.slow ? new Promise<void>((over) => words.push({ text, over })) : Promise.resolve(void words.push({ text, over: () => {} }))),
    listen: (before) => void listens.push(before),
    finish: async () => last,
    hush: () => void (hushed += 1),
    save: (e) => void saved.push(e),
    onState: (s) => {
      state = s;
    },
    now: () => now,
  };
  const live = new LiveInterview(entry, deps);
  state = live.state;
  const p = {
    slow: false, // the acknowledgement lasts until the test ends it
    words,
    live,
    asks,
    feedbacks,
    verdicts,
    says,
    listens,
    saved,
    get state() {
      return state;
    },
    get hushed() {
      return hushed;
    },
    // The clock on by `ms`, the engine looking every 100.
    async pass(ms: number) {
      for (let t = 0; t < ms; t += 100) {
        now += 100;
        live.tick();
        await settle();
      }
    },
    async reply(turn: InterviewerTurn) {
      asks[asks.length - 1].resolve({ turn, questions: 5, remainingToday: 60 });
      await settle();
    },
    // The fleet manager says what they are to say, and the microphone opens.
    async speak() {
      const s = says[says.length - 1];
      s.onStart();
      await settle();
      assert.equal(state.phase, "speaking", s.text);
      s.resolve();
      await settle();
      if (p.state.phase === "listening") live.listening();
    },
    hear(words: string) {
      last = words;
      live.heard(words);
    },
  };
  return p;
}

// At the first question, listening.
async function asked() {
  const p = phone(entryOf());
  p.live.start();
  await p.reply(line(1));
  await p.speak();
  assert.equal(p.state.phase, "listening");
  return p;
}

describe("the silence", () => {
  const l = { from: 0, heardAt: null, loudAt: null, words: "", prompted: false };
  it("gives five seconds to begin, a prompt, then five more", () => {
    assert.equal(START_MS, 5000);
    assert.equal(silence(l, START_MS - 1), "wait");
    assert.equal(silence(l, START_MS), "prompt");
    assert.equal(silence({ ...l, prompted: true }, START_MS), "none");
  });
  it("ends an answer after two seconds without a word", () => {
    assert.equal(END_MS, 2000);
    const said = { ...l, words: "I would divert", heardAt: 9000 };
    assert.equal(silence(said, 9000 + END_MS - 1), "wait");
    assert.equal(silence(said, 9000 + END_MS), "done");
  });
  it("ends it sooner where the words end a sentence", () => {
    for (const words of ["I would divert.", "Could you repeat that?", 'He said "go around."']) {
      const said = { ...l, words, heardAt: 9000 };
      assert.equal(silence(said, 9000 + ENDED_MS - 1), "wait", words);
      assert.equal(silence(said, 9000 + ENDED_MS), "done", words);
    }
  });
  it("waits longer at a word that leads on", () => {
    for (const words of ["I would divert, and", "because", "First I'd call the, uh", "It depends on the"]) {
      const said = { ...l, words, heardAt: 9000 };
      assert.equal(silence(said, 9000 + END_MS), "wait", words);
      assert.equal(silence(said, 9000 + TRAILING_MS), "done", words);
    }
    assert.equal(silence({ ...l, words: "That was the brand", heardAt: 0 }, END_MS), "done", "not a word that ends in one");
  });
  it("hears a voice before its words, but ends in a noisy room", () => {
    // Begun at the last moment: the recogniser is still catching up.
    assert.equal(silence({ ...l, loudAt: START_MS - 100 }, START_MS), "wait");
    assert.equal(silence({ ...l, loudAt: START_MS + NOISE_MS }, START_MS + NOISE_MS), "prompt");
    // Still sounding after the last word: waits, then no longer.
    const said = { ...l, words: "I would divert.", heardAt: 9000 };
    assert.equal(silence({ ...said, loudAt: 10_500 }, 9000 + END_MS), "wait");
    assert.equal(silence({ ...said, loudAt: 60_000 }, 9000 + NOISE_MS + END_MS), "done");
  });
  it("stops an answer at the longest the server takes", () => {
    assert.equal(silence({ ...l, words: "x".repeat(2000), heardAt: 0 }, 0), "done");
  });
});

describe("a live interview", () => {
  it("runs to the verdict: asked, said, heard, the coach never shown on the way", async () => {
    const p = phone(entryOf());
    p.live.start();
    assert.equal(p.state.phase, "thinking");
    await p.reply(line(1));
    assert.equal(p.says[0].text, "Question 1?");
    assert.equal(p.state.phase, "thinking", "until the voice is heard");
    await p.speak();
    assert.equal(p.state.phase, "listening");
    assert.deepEqual(p.listens, [""]);

    p.hear("Because I am ready");
    assert.equal(p.state.heard, true);
    await p.pass(1500);
    p.hear("Because I am ready for command.");
    await p.pass(ENDED_MS - 100);
    assert.equal(p.state.phase, "listening", "the words reset the silence");
    await p.pass(100);
    assert.equal(p.state.phase, "thinking");
    assert.deepEqual(p.state.entry.turns[1], { role: "candidate", text: "Because I am ready for command." });
    assert.equal(p.asks.length, 2);
    assert.equal(p.feedbacks.length, 1, "the coach asked at once, in the background");
    assert.equal(p.feedbacks[0].args[1], 1);

    // The coach's word may come before the next line, or after it.
    p.feedbacks[0].resolve(GOOD);
    await settle();
    assert.deepEqual(ratingsOf(p.state.entry), [], "nowhere to put it yet");
    await p.reply(line(2));
    assert.deepEqual(ratingsOf(p.state.entry), ["good"]);
    await p.speak();
    p.hear("Fuel policy.");
    await p.pass(END_MS);
    await p.reply(line(2, { finished: true, message: "Thank you." }));
    assert.equal(p.verdicts.length, 0, "not before every answer is judged");
    p.feedbacks[1].resolve({ ...GOOD, rating: "weak" });
    await settle();
    assert.equal(p.verdicts.length, 1);
    assert.deepEqual(ratingsOf(p.verdicts[0].args[0] as InterviewEntry), ["good", "weak"]);
    await p.speak();
    assert.equal(p.state.phase, "judging");
    p.verdicts[0].resolve(VERDICT);
    await settle();
    assert.equal(p.state.phase, "over");
    assert.equal(overallOf(p.state.entry)?.verdict, "recommend");
    assert.equal(coachOwes(p.state.entry), false);
    assert.deepEqual(p.saved[p.saved.length - 1], p.state.entry);
  });

  it("lets the goodbye finish though the verdict is already in", async () => {
    const p = await asked();
    p.hear("Yes.");
    await p.pass(END_MS);
    p.feedbacks[0].resolve(GOOD);
    await p.reply(line(1, { finished: true, message: "Thank you." }));
    p.verdicts[0].resolve(VERDICT);
    await settle();
    assert.notEqual(p.state.phase, "over");
    await p.speak();
    assert.equal(p.state.phase, "over");
  });

  it("prompts a silent pilot once, then moves on without an answer", async () => {
    const p = await asked();
    await p.pass(START_MS);
    assert.equal(p.says[1].text, PROMPT_LINE);
    assert.ok(p.hushed > 0, "the microphone is closed while they speak");
    await p.speak();
    assert.equal(p.state.phase, "listening");
    assert.equal(p.state.entry.turns.length, 1, "the prompt is not part of the interview");
    await p.pass(START_MS);
    assert.deepEqual(p.state.entry.turns[1], { role: "candidate", text: NO_ANSWER });
    assert.equal(p.asks.length, 2);
    await p.reply(line(2));
    await p.speak();
    await p.pass(START_MS);
    assert.equal(p.says[p.says.length - 1].text, PROMPT_LINE, "each question its own prompt");
  });

  it("takes an answer begun after the prompt", async () => {
    const p = await asked();
    await p.pass(START_MS);
    await p.speak();
    p.hear("Sorry, yes.");
    await p.pass(END_MS);
    assert.deepEqual(p.state.entry.turns[1], { role: "candidate", text: "Sorry, yes." });
  });

  it("ends at Done, with the last words in, and only once there are some", async () => {
    const p = await asked();
    p.live.done();
    await settle();
    assert.equal(p.state.phase, "listening", "nothing said yet");
    p.hear("I would divert to Gatwick");
    p.live.done();
    assert.equal(p.state.phase, "thinking", "at once");
    p.live.done();
    await settle();
    assert.deepEqual(p.state.entry.turns.slice(1), [{ role: "candidate", text: "I would divert to Gatwick" }]);
    assert.equal(p.asks.length, 2);
  });

  it("listens again when the recogniser stops by itself, the clock going on", async () => {
    const p = await asked();
    await p.pass(3000);
    p.live.stopped(null);
    assert.deepEqual(p.listens, ["", ""]);
    p.live.listening();
    await p.pass(2000);
    assert.equal(p.says[1]?.text, PROMPT_LINE, "five seconds in all");
    await p.speak();
    p.hear("I would");
    p.live.stopped(null);
    assert.equal(p.listens[p.listens.length - 1], "I would", "what was said is kept");
  });

  it("gives up on a microphone that keeps stopping, or that is not allowed", async () => {
    const p = await asked();
    for (let i = 0; i < 5; i++) p.live.stopped(null);
    assert.equal(p.state.phase, "failed");
    assert.equal(p.state.problem?.code, "microphone");
    const q = await asked();
    q.live.stopped("Speaking needs the microphone.");
    assert.equal(q.state.phase, "failed");
    assert.equal(q.state.problem?.message, "Speaking needs the microphone.");
    q.live.retry();
    assert.equal(q.says[1].text, "Question 1?", "the question asked again");
  });

  it("shows the question where the voice fails, with time to read it", async () => {
    const p = phone(entryOf());
    p.live.start();
    const words = "What would you do if your first officer arrived late for the briefing today?"; // 14 words
    await p.reply(line(1, { message: words }));
    p.says[0].reject(new Error("The voice is used up."));
    await settle();
    assert.equal(p.state.phase, "listening");
    assert.equal(p.state.shown, words);
    p.live.listening();
    await p.pass(START_MS);
    assert.equal(p.says.length, 1, "still reading");
    await p.pass(14 * 300);
    assert.equal(p.says[1].text, PROMPT_LINE);
    p.says[1].reject(new Error("The voice is used up."));
    await settle();
    assert.equal(p.state.phase, "listening");
    assert.equal(p.state.shown, words, "still there");
    p.hear("I would ask why.");
    await p.pass(END_MS);
    assert.equal(p.state.shown, null);
  });

  it("asks again after a failed turn, the answer kept", async () => {
    const p = await asked();
    p.hear("Yes.");
    await p.pass(END_MS);
    p.asks[1].reject(Object.assign(new Error("No connection."), { code: "offline" }));
    await settle();
    assert.equal(p.state.phase, "failed");
    assert.deepEqual(p.state.problem, { message: "No connection.", code: "offline" });
    assert.equal(p.state.entry.turns.length, 2);
    p.live.retry();
    assert.equal(p.state.phase, "thinking");
    assert.equal(p.asks.length, 3);
    await p.reply(line(2));
    assert.equal(p.says[1].text, "Question 2?");
  });

  it("stops where the coach fails, asks it again at the end, and keeps what is still owed", async () => {
    const p = await asked();
    p.hear("Yes.");
    await p.pass(END_MS);
    p.feedbacks[0].reject(new Error("busy"));
    await settle();
    assert.equal(p.state.phase, "thinking", "the interview goes on");
    await p.reply(line(1, { finished: true, message: "Thank you." }));
    assert.equal(p.feedbacks.length, 2, "asked once more");
    p.feedbacks[1].reject(new Error("The day's turns are used up."));
    await settle();
    p.verdicts[0].reject(new Error("The day's turns are used up."));
    await settle();
    await p.speak();
    assert.equal(p.state.phase, "over", "the transcript is there to read");
    assert.deepEqual(p.state.entry.due, [1]);
    assert.equal(coachOwes(p.state.entry), true);
  });
});

describe("the word at an answer's end", () => {
  it("is said at once, another each time, and the next line waits for it", async () => {
    const p = await asked();
    p.slow = true;
    p.hear("Yes.");
    await p.pass(ENDED_MS);
    assert.deepEqual(p.words.map((w) => w.text), [ACKNOWLEDGEMENTS[0]]);
    assert.equal(p.asks.length, 2, "the next line asked for meanwhile");
    await p.reply(line(2));
    assert.equal(p.says.length, 1, "not over the word");
    p.words[0].over();
    await settle();
    assert.equal(p.says[1].text, "Question 2?");
    await p.speak();
    p.hear("No.");
    await p.pass(ENDED_MS);
    assert.equal(p.words[1].text, ACKNOWLEDGEMENTS[1]);
  });

  it("is not said to silence", async () => {
    const p = await asked();
    await p.pass(START_MS);
    await p.speak();
    await p.pass(START_MS);
    assert.equal(p.state.entry.turns.length, 2);
    assert.deepEqual(p.words, []);
  });

  it("says the next line once, paused and carried on meanwhile", async () => {
    const p = await asked();
    p.slow = true;
    p.hear("Yes.");
    await p.pass(ENDED_MS);
    await p.reply(line(2));
    p.live.pause();
    p.live.resume();
    p.words[0].over(); // hushed
    await settle();
    assert.deepEqual(p.says.map((s) => s.text), ["Question 1?", "Question 2?"]);
  });

  it("does not take a late full stop for a word", async () => {
    const p = await asked();
    p.hear("I would divert");
    await p.pass(1000);
    p.hear("I would divert.");
    await p.pass(ENDED_MS - 1000);
    assert.equal(p.state.phase, "thinking");
  });
});

describe("a live interview paused", () => {
  it("sends nothing while it is away, and asks the question again", async () => {
    const p = await asked();
    p.hear("Because I");
    p.live.pause();
    assert.equal(p.state.phase, "paused");
    assert.ok(p.hushed > 0);
    p.live.stopped(null);
    p.hear("Because I am");
    await p.pass(60_000);
    assert.equal(p.state.phase, "paused");
    assert.equal(p.asks.length, 1);
    assert.equal(p.listens.length, 1);
    p.live.resume();
    assert.equal(p.says[1].text, "Question 1?");
    await p.speak();
    await p.pass(START_MS);
    assert.equal(p.says[2].text, PROMPT_LINE, "what was half said does not count");
  });

  it("is not carried on by the voice that was cut off", async () => {
    const p = phone(entryOf());
    p.live.start();
    await p.reply(line(1));
    p.says[0].onStart();
    p.live.pause();
    p.says[0].resolve(); // hushed: it ends
    await settle();
    assert.equal(p.state.phase, "paused");
    assert.equal(p.listens.length, 0);
  });

  it("keeps the line that came in the meantime, and asks for it once", async () => {
    const p = phone(entryOf());
    p.live.start();
    p.live.pause();
    p.live.resume();
    assert.equal(p.state.phase, "thinking");
    assert.equal(p.asks.length, 1);
    p.live.pause();
    await p.reply(line(1));
    assert.equal(p.state.phase, "paused");
    assert.equal(p.says.length, 0);
    p.live.resume();
    assert.equal(p.says[0].text, "Question 1?");
    assert.equal(p.asks.length, 1);
  });

  it("says nothing more once its screen has closed", async () => {
    const p = await asked();
    p.hear("Yes.");
    await p.pass(END_MS);
    const saved = p.saved.length;
    p.live.close();
    p.feedbacks[0].resolve(GOOD);
    await p.reply(line(2));
    assert.equal(p.saved.length, saved);
    assert.equal(p.says.length, 1);
  });

  it("is carried on from where it was left, the coach caught up", async () => {
    const left = { ...entryOf(line(1), { role: "candidate", text: "Because." }, line(2)), due: [1] };
    const p = phone(left);
    p.live.start();
    assert.equal(p.says[0].text, "Question 2?");
    assert.equal(p.asks.length, 0);
    assert.equal(p.feedbacks.length, 1);
    p.feedbacks[0].resolve(GOOD);
    await settle();
    assert.deepEqual(ratingsOf(p.state.entry), ["good"]);
  });
});

describe("what the coach still owes", () => {
  it("is asked for, each word kept as it comes, the first failure told", async () => {
    const closing = line(2, { finished: true });
    const e = { ...entryOf(line(1), { role: "candidate", text: "A." }, line(2), { role: "candidate", text: "B." }, closing), due: [1, 3] };
    const seen: InterviewEntry[] = [];
    await assert.rejects(
      askOwed(
        e,
        {
          feedback: async (_, i) => {
            if (i === 1) throw new Error("busy");
            return GOOD;
          },
          verdict: async () => VERDICT,
        },
        (x) => void seen.push(x)
      ),
      /busy/
    );
    const last = seen[seen.length - 1];
    assert.deepEqual(last.due, [1]);
    assert.equal(overallOf(last)?.verdict, "recommend");
  });
});
