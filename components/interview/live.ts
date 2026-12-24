// The live interview's turn-taking (22 Dec 2026, the user: voice to voice,
// "so there is no time to think much about the answers", the coaching at the
// end): the fleet manager asks aloud, the microphone opens as they stop, and
// the pilot has START_MS to begin; one prompt, as long again, and it counts
// as no answer. END_MS without a word ends the answer, which goes as it was
// said, and a word from them ("Right.") covers the wait for their next line
// (23 Dec 2026, the user: "more natural"). The coach is asked about each answer in the background, its word
// kept with the interview but not shown; the verdict comes once every answer
// is judged. No React and no phone in here: the hook (useLive.ts) gives it
// the voice, the microphone and the clock; tested in
// components/__tests__/liveInterview.test.ts.
import {
  canSpeak,
  isFinished,
  isLive,
  MAX_ANSWER,
  nextStep,
  NO_ANSWER,
  verdictDue,
  withDue,
  withFeedback,
  withOverall,
  type Feedback,
  type InterviewEntry,
  type Overall,
  type TurnReply,
} from "./interview";

// Silence before the first word: to the prompt, and again to no answer.
export const START_MS = 5000;
// Silence after the last word that ends the answer; less where the words
// end a sentence (23 Dec 2026: the recogniser writes the full stops), more
// where the last plainly leads on ("and", "because", "the").
export const END_MS = 2000;
export const ENDED_MS = 1400;
export const TRAILING_MS = 3500;
// How long a voice (or a noise) without words may hold either back: the
// recogniser's words come a little after the voice, and a noisy room never
// falls quiet.
export const NOISE_MS = 2000;
// A level that is a voice's (dictation.ts levelOf, 0 to 1), and how lately.
export const LOUD = 0.25;
const LOUD_MS = 300;
// Reading a question the voice could not say.
const READ_MS_PER_WORD = 300;
// The microphone opening, should it never say that it has.
const OPENING_MS = 1500;
// It stopping at once this many times running is a fault, not a pause.
const QUICK_MS = 500;
const QUICK_STOPS = 4;

export const PROMPT_LINE = "I'll need an answer from you, please.";

// What the fleet manager says as an answer ends, one after another: neutral,
// as the brief has them (server/interview/prompt.ts), and few, their
// recordings being kept on the device.
export const ACKNOWLEDGEMENTS = ["Right.", "I see.", "Okay, thank you.", "All right."] as const;

const ENDED = /[.?!]["'”’)]*\s*$/;
// The words without what the recogniser adds or changes as it thinks again.
const bare = (words: string) => words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const LEADS_ON = /(?:^|[\s,])(?:and|or|but|so|because|then|if|when|that|the|an?|to|of|with|for|on|in|at|as|my|our|is|would|uh|um|erm?)[\s,.…]*$/i;

export type Listening = {
  from: number; // when the pilot could begin
  heardAt: number | null; // when the words last changed
  loudAt: number | null; // when a voice was last heard
  words: string;
  prompted: boolean; // already, on this question
};

// What the silence says: go on listening, prompt, no answer, or the end of
// one.
export function silence(l: Listening, now: number): "wait" | "prompt" | "none" | "done" {
  const loud = l.loudAt !== null && now - l.loudAt < LOUD_MS;
  if (l.heardAt === null) {
    const quiet = now - l.from;
    if (quiet < START_MS || (loud && quiet < START_MS + NOISE_MS)) return "wait";
    return l.prompted ? "none" : "prompt";
  }
  if (l.words.length >= MAX_ANSWER) return "done";
  const last = Math.max(l.heardAt, Math.min(l.loudAt ?? 0, l.heardAt + NOISE_MS));
  const end = LEADS_ON.test(l.words) ? TRAILING_MS : ENDED.test(l.words) ? ENDED_MS : END_MS;
  return now - last < end ? "wait" : "done";
}

type Coach = {
  // The word on the answer at that place in the turns; null: not an answer.
  feedback: (entry: InterviewEntry, answer: number) => Promise<Feedback | null>;
  verdict: (entry: InterviewEntry) => Promise<Overall>;
};

// Asks the coach for all it still owes (interview.ts coachOwes), the verdict
// last; `onEntry` has the interview with each word as it comes. Throws the
// first failure once the rest is in.
export async function askOwed(entry: InterviewEntry, coach: Coach, onEntry: (e: InterviewEntry) => void): Promise<void> {
  let e = entry;
  const failures: unknown[] = [];
  await Promise.all(
    (entry.due ?? []).map(async (i) => {
      try {
        const feedback = await coach.feedback(entry, i);
        e = withFeedback(e, i, feedback);
        onEntry(e);
      } catch (err) {
        failures.push(err);
      }
    })
  );
  if (verdictDue(e)) {
    try {
      e = withOverall(e, await coach.verdict(e));
      onEntry(e);
    } catch (err) {
      failures.push(err);
    }
  }
  if (failures.length) throw failures[0];
}

export type LivePhase =
  | "thinking" // the fleet manager's next line on its way
  | "speaking"
  | "listening"
  | "paused"
  | "failed"
  | "judging" // over, the verdict on its way
  | "over";

export type LiveState = {
  entry: InterviewEntry;
  phase: LivePhase;
  shown: string | null; // the question in writing, where the voice failed
  heard: boolean; // the pilot has begun: Done can end the answer
  problem: { message: string; code: string } | null; // why it failed
};

export type LiveDeps = Coach & {
  ask: (entry: InterviewEntry) => Promise<TurnReply>;
  // Says it to the end (or until hushed); `onStart` once it is heard.
  say: (text: string, onStart: () => void) => Promise<void>;
  // Gets a line's voice ready, to be said without a wait.
  prepare: (text: string) => void;
  // Says it if it is ready, else nothing; over once it is said, or hushed.
  acknowledge: (text: string) => Promise<void>;
  // Opens the microphone, the words going after `before`; `listening`,
  // `heard`, `level` and `stopped` tell the interview the rest.
  listen: (before: string) => void;
  // Closes it, giving the words with the last ones in.
  finish: () => Promise<string | null>;
  // The voice and the microphone off at once.
  hush: () => void;
  save: (entry: InterviewEntry) => void;
  onState: (state: LiveState) => void;
  now: () => number;
};

const problemOf = (e: unknown) => {
  const { message, code } = (e ?? {}) as { message?: unknown; code?: unknown };
  return { message: typeof message === "string" && message ? message : "Something went wrong. Try again.", code: typeof code === "string" ? code : "unknown" };
};

export class LiveInterview {
  state: LiveState;
  // Moved on by whatever ends the present moment (a pause, an answer), so
  // that what was waiting in it is dropped.
  private run = 0;
  private closed = false;
  private asking = false;
  private said = false; // the goodbye
  private judging: Promise<void> | null = null;
  private listeningTo: Listening | null = null;
  private grace = 0;
  private openedAt = 0;
  private quickStops = 0;
  // The word at the answer's end, while it is said: the next line waits.
  private acknowledging: Promise<void> = Promise.resolve();
  // The coach at work, by answer; and its words that came before the turn
  // they go on.
  private readonly coaching = new Map<number, Promise<void>>();
  private readonly early = new Map<number, Feedback | null>();

  constructor(
    entry: InterviewEntry,
    private readonly deps: LiveDeps
  ) {
    this.state = { entry, phase: "thinking", shown: null, heard: false, problem: null };
  }

  // Begins, or carries on from wherever the interview was left.
  start(): void {
    [PROMPT_LINE, ...ACKNOWLEDGEMENTS].forEach((l) => this.deps.prepare(l));
    (this.state.entry.due ?? []).forEach((i) => this.coach(i));
    this.go();
  }

  // It cannot begin: the microphone is not allowed.
  refuse(problem: string): void {
    this.fail({ message: problem, code: "microphone" });
  }

  // The app has left the front: silence, and nothing sent.
  pause(): void {
    if (this.closed || !["thinking", "speaking", "listening"].includes(this.state.phase)) return;
    this.stop();
    this.set({ phase: "paused" });
  }

  resume(): void {
    if (this.state.phase === "paused") this.go();
  }

  retry(): void {
    if (this.state.phase === "failed") this.go();
  }

  // The screen has closed: nothing more is said, sent or saved.
  close(): void {
    this.stop();
    this.closed = true;
  }

  // The pilot ends the answer.
  done(): void {
    const words = this.listeningTo?.words ?? "";
    if (this.state.phase !== "listening" || !words) return;
    const mine = ++this.run;
    this.listeningTo = null;
    this.set({ phase: "thinking" });
    void this.deps.finish().then((text) => {
      if (this.run === mine) this.answer(text?.trim() || words);
    });
  }

  // --- What the microphone tells it ---

  // It is open: the pilot's time runs from here.
  listening(): void {
    const l = this.listeningTo;
    this.openedAt = this.deps.now();
    if (l && this.grace >= 0) l.from = this.openedAt + this.grace;
    this.grace = -1; // once a question: a microphone opened again gives no new time
  }

  heard(words: string): void {
    const l = this.listeningTo;
    if (!l || words === l.words || !words.trim()) return;
    // A full stop come late is no new word.
    if (l.heardAt === null || bare(words) !== bare(l.words)) l.heardAt = this.deps.now();
    l.words = words;
    if (!this.state.heard) this.set({ heard: true });
  }

  level(v: number): void {
    if (this.listeningTo && v >= LOUD) this.listeningTo.loudAt = this.deps.now();
  }

  // It has stopped by itself: opened again, unless something is wrong with it.
  stopped(problem: string | null): void {
    const l = this.listeningTo;
    if (!l) return;
    this.quickStops = this.deps.now() - this.openedAt < QUICK_MS ? this.quickStops + 1 : 0;
    if (problem !== null || this.quickStops >= QUICK_STOPS) {
      this.stop();
      this.fail({ message: problem ?? "The microphone keeps stopping. Try again.", code: "microphone" });
      return;
    }
    this.openedAt = this.deps.now();
    this.deps.listen(l.words);
  }

  // The clock (every 100 ms or so).
  tick(): void {
    const l = this.listeningTo;
    if (!l) return;
    switch (silence(l, this.deps.now())) {
      case "prompt":
        this.stop();
        return this.say(PROMPT_LINE, () => this.listen(true, 0));
      case "none":
        return this.answer(NO_ANSWER);
      case "done":
        return this.answer(l.words);
    }
  }

  // --- The interview ---

  private set(change: Partial<LiveState>): void {
    if (this.closed) return;
    this.state = { ...this.state, ...change };
    this.deps.onState(this.state);
  }

  private keep(entry: InterviewEntry): void {
    if (this.closed) return;
    this.deps.save(entry);
    this.set({ entry });
  }

  private fail(problem: { message: string; code: string }): void {
    this.set({ phase: "failed", problem });
  }

  private stop(): void {
    this.run += 1;
    this.listeningTo = null;
    this.deps.hush();
  }

  private go(): void {
    this.set({ phase: "thinking", problem: null, shown: null, heard: false });
    this.quickStops = 0;
    if (nextStep(this.state.entry) === "ask") void this.ask();
    else if (this.said) this.settle();
    else this.sayLast();
  }

  private async ask(): Promise<void> {
    if (this.asking) return; // already on its way
    this.asking = true;
    // A line that comes in while paused is kept, and said on resuming.
    const waiting = () => !this.closed && this.state.phase === "thinking";
    try {
      const reply = await this.deps.ask(this.state.entry);
      this.asking = false;
      const e = this.state.entry;
      const answer = e.turns.length - 1;
      let next: InterviewEntry = { ...e, questions: reply.questions || e.questions, turns: [...e.turns, reply.turn] };
      const word = this.early.get(answer);
      if (word !== undefined) next = withFeedback(next, answer, word);
      this.early.delete(answer);
      this.keep(next);
      const mine = this.run;
      await this.acknowledging;
      if (this.run === mine && waiting()) this.sayLast();
    } catch (err) {
      this.asking = false;
      if (waiting()) this.fail(problemOf(err));
    }
  }

  // The fleet manager's last line, then the pilot's turn, or the end.
  private sayLast(): void {
    const { entry } = this.state;
    const last = entry.turns[entry.turns.length - 1];
    if (last?.role !== "interviewer") return;
    const over = isFinished(entry);
    if (over) this.judging ??= this.judge();
    this.say(
      last.message,
      (voiced) => {
        if (over) {
          this.said = true;
          this.settle();
        } else this.listen(false, voiced ? 0 : last.message.split(/\s+/).length * READ_MS_PER_WORD);
      },
      last.message
    );
  }

  // Said aloud; where it cannot be, `written` is shown instead.
  private say(text: string, then: (voiced: boolean) => void, written?: string): void {
    const mine = ++this.run;
    const current = () => this.run === mine && !this.closed;
    this.set({ phase: "thinking" });
    const voice = canSpeak(text) ? this.deps.say(text, () => current() && this.set({ phase: "speaking" })) : Promise.reject(new Error("Too long to say"));
    voice.then(
      () => current() && then(true),
      () => {
        if (!current()) return;
        if (written) this.set({ shown: written });
        then(false);
      }
    );
  }

  private listen(prompted: boolean, grace: number): void {
    const now = this.deps.now();
    this.grace = grace;
    this.openedAt = now;
    this.listeningTo = { from: now + OPENING_MS + grace, heardAt: null, loudAt: null, words: "", prompted };
    this.set({ phase: "listening", heard: false });
    this.deps.listen("");
  }

  private answer(text: string): void {
    this.stop();
    const { entry } = this.state;
    const i = entry.turns.length;
    this.keep(withDue({ ...entry, turns: [...entry.turns, { role: "candidate", text: text.trim().slice(0, MAX_ANSWER) }] }, [...(entry.due ?? []), i]));
    this.set({ phase: "thinking", shown: null, heard: false });
    if (text !== NO_ANSWER) this.acknowledging = this.deps.acknowledge(ACKNOWLEDGEMENTS[((i - 1) / 2) % ACKNOWLEDGEMENTS.length]).catch(() => {});
    this.coach(i);
    void this.ask();
  }

  // The coach on one answer, while the interview goes on. A failure leaves
  // it owed, asked again at the end.
  private coach(answer: number): void {
    if (this.coaching.has(answer) || !isLive(this.state.entry)) return;
    const work = this.deps
      .feedback(this.state.entry, answer)
      .then((feedback) => {
        if (this.closed) return;
        const { entry } = this.state;
        if (entry.turns[answer + 1]) this.keep(withFeedback(entry, answer, feedback));
        else this.early.set(answer, feedback);
      })
      .catch(() => {})
      .finally(() => this.coaching.delete(answer));
    this.coaching.set(answer, work);
  }

  // Once over: what the coach is at work on, what it still owes, and the
  // verdict. What fails stays owed, for the review to ask again.
  private async judge(): Promise<void> {
    await Promise.all(this.coaching.values());
    if (this.closed) return;
    await askOwed(this.state.entry, this.deps, (e) => this.keep(e)).catch(() => {});
    this.judged = true;
    this.settle();
  }
  private judged = false;

  private settle(): void {
    if (!this.said || this.state.phase === "paused") return;
    this.set({ phase: this.judged ? "over" : "judging" });
  }
}
