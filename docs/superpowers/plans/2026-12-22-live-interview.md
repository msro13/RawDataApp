# Live Command Interview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** A spoken command interview: the fleet manager asks aloud, the pilot answers aloud against the clock, the coaching comes at the end.

**Architecture:** The server's turn gets a live form (the fleet manager's line alone) and a second endpoint for the coach. In the app a React-free engine (`live.ts`) takes the turns: ask, say, listen, judge the silence, save, coach in the background; a hook gives it the phone's voice and microphone, and a screen shows it.

**Tech Stack:** TypeScript, React Native (Expo SDK 58), Cloudflare Worker, `@anthropic-ai/sdk`, ElevenLabs over fetch, `expo-speech-recognition`, `react-native-audio-api`, `node:test` through `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-22-live-interview-design.md`

## Global Constraints

- The written interview's brief, schema and request to Claude stay as they are, byte for byte (it is cached and tested in production).
- `mode` absent reads as `written`, on the server and in the saved file.
- Speech recognition stays on the device (`requiresOnDeviceRecognition: true`).
- Nothing goes to Anthropic or ElevenLabs without its consent (`consent.ts`).
- Native controls only: `PillButton`, `RoundButton`, `TextLink`, `Chips`; colours from `INK`.
- No build, update publish or Worker deploy without the user's word.

## Review Focus

- The pilot pauses to think mid-answer: not cut off while words are still coming in, nor at a word that leads on.
- A noisy room (the level never falls): the answer still ends.
- The recogniser stops by itself while the pilot is silent: it listens again and the clock goes on.
- The app goes to the background, or a call comes, at any phase: it pauses, nothing is sent, and Carry on asks again.
- The connection or the day's limit fails during the coaching: the transcript is kept and the coach can be asked again.

---

### Task 1: The server's live turn and coach

**Files:** Modify `server/interview/protocol.ts`, `prompt.ts`, `model.ts`, `handlers.ts`, `server/worker/index.ts` (comment). Test `server/__tests__/interview.test.ts`.

**Interfaces (produces):**
- `MODES = ["written", "live"]`, `type Mode`, `InterviewSetup.mode: Mode`; `COACH_PATH = "/api/interview/coach"`; `NO_ANSWER: string`
- `type CoachRequest = { setup; turns: Turn[]; part: "feedback" | "verdict" }`, `type CoachResponse = { feedback: Feedback | null } | { overall: Overall }`
- `type Task = { system: string; schema: object; maxTokens?: number }`; `WRITTEN`, `LIVE`, `COACH`, `VERDICT` tasks in `prompt.ts`; `ModelOptions.task?: Task`
- `coachMessages(setup, turns, part): PromptMessage[]`

- [x] Tests first: a live turn asks with the live brief and schema and returns no feedback and no verdict even if the model writes one; the live conversation leaves the coach's words out; a setup without `mode` is written and the written request is unchanged; the coach judges the last answer; the verdict needs a finished interview and carries the ratings; both count as turns, are given back on failure, and are refused signed out; a non-answer's feedback is null.
- [x] Run `npx tsx --test server/__tests__/interview.test.ts`: the new ones fail.
- [x] Implement; all pass. Commit.

### Task 2: The interview's data and API in the app

**Files:** Modify `components/interview/interview.ts`, `api.ts`, `demo.ts`, `consent.ts`. Test `components/__tests__/interview.test.ts`.

**Interfaces (produces):**
- `SetupChoice.mode: Mode`; `InterviewEntry.due?: number[]` (turn indexes of answers the coach has not judged)
- `withFeedback(e, answer: number, f: Feedback | null): InterviewEntry` (sets it on the turn after the answer and clears `due`), `withOverall(e, o)`, `verdictDue(e): boolean`, `coachOwes(e): boolean`, `asWritten(e): InterviewEntry`, `isNoAnswer(text): boolean`
- `askFeedback(e, answer, getToken, demo): Promise<Feedback | null>`, `askVerdict(e, getToken, demo): Promise<Overall>`; `demoFeedback`, `demoVerdict`

- [x] Tests first (the functions above, the saved file with `mode` and `due` read back, an old file read as written); fail; implement; pass. Commit.

### Task 3: The turn-taking

**Files:** Create `components/interview/live.ts`. Test `components/__tests__/liveInterview.test.ts`.

**Interfaces (produces):**
- `START_MS = 5000`, `END_MS = 2000`, `TRAILING_MS = 3500`, `PROMPT_LINE: string`
- `silence(l: Listening, now: number): "wait" | "prompt" | "none" | "done"`
- `class LiveInterview { constructor(entry, deps: LiveDeps); start(); pause(); resume(); done(); heard(text); level(v); listening(); stopped(problem: string | null); retry(); close(); state: LiveState }`
- `LiveDeps = { ask, feedback, verdict, say, prepare, listen, hush, save, onState, now, every }`

- [x] Tests first, with stand-ins and a hand-driven clock: the whole interview to the verdict; the prompt once, then no answer; the Review Focus cases; feedback arriving before and after the next turn; a failed turn retried; the voice failing shows the words and gives reading time; pause and resume.
- [x] Fail; implement; pass. Commit.

### Task 4: The phone's voice and microphone, and the screen

**Files:** Modify `voicePlayer.ts` (`hold`: the one session kept between turns), `useDictation.ts` (`live` option: the same session, the words' time), `chat.tsx`, `index.tsx`, `consent.tsx`, `review.tsx`, `Conversation.tsx`, `ChatBits.tsx`, `askVoiceConsent.ts`; create `components/interview/useLive.ts`, `LiveStage.tsx`, `app/interview/live.tsx`. Add `expo-keep-awake` (already in every build through `expo`).

- [x] Screen, hook and start screen; the review shows the verdict first and asks the coach again where it owes.
- [x] `npx tsc --noEmit`, `npx expo lint`, `npm run test:app`; then the whole flow in the web preview with `demo=1`, with screenshots. Commit.

### Task 5: What the app says, and the project's notes

**Files:** `app/privacy.tsx`, `docs/store/app-privacy.md`, `app.json` (the microphone's purpose string, for the next build), `CLAUDE.md`, `PROJECT_STATE.md`, `docs/plans/a320-sim-session.md`.

- [x] Say that a live interview listens after each question, and that every line of the fleet manager's goes to ElevenLabs. Run all the tests. Commit, push, draft pull request.
