# Live command interview: design

22 Dec 2026. Approved by the user in the conversation ("Yeah do it. Coaching at the end").

## Why

The written interview lets a pilot compose an answer. A real panel does not. The user wants a voice-to-voice interview, "so there is no time to think much about the answers", closer to the real thing.

## What the pilot meets

- The start screen offers **Written** (as it is today) and **Live**. Live shows only as a choice where the phone can listen on the device: iPhone and iPad, in a build with the speech module.
- Live shows the fleet manager, a sign (speaking, listening, one moment) and the question number. The question is not written out and there is no field.
- Listening starts as soon as the question ends. About **5 seconds** to begin; then the fleet manager prompts once; about 5 seconds more and it counts as no answer and moves on.
- About **2 seconds** of silence ends the answer (a little longer when the last word plainly leads on: "and", "because"; since 23 Dec 2026 1.4 seconds where the words end a sentence). **Done** ends it sooner. No editing, no second try.
- "Could you repeat the question?" works, as at a real panel.
- No coaching during the interview. At the end: the verdict, then the transcript with the coach's word on every answer, kept with the other interviews.
- The pilot's voice never leaves the phone; only the text goes, as now.

## Approaches

1. **The pieces the app has (chosen).** Apple's recognition on the device, Claude for the turn, ElevenLabs for the voice, joined by a turn-taking engine in the app. No new native code, no new data shared. Trade-off: half duplex, no talking over the fleet manager.
2. **ElevenLabs Agents.** Lower latency and barge-in. But the pilot's voice goes to ElevenLabs (new consent, privacy policy and App Privacy answers), a new native build, and a higher cost a minute.
3. **The chat with Listen and the microphone automatic.** Smallest change, but the question and the answer stay on the screen to read and edit, which is what the user wants gone.

## How it works

- `InterviewSetup.mode`: `written` or `live`. Absent reads as `written` (older apps, interviews already kept).
- **A turn, live:** the model writes only the fleet manager's line, the question number and whether it is over. No feedback to wait for.
- **The coach, live:** `POST /api/interview/coach`, `part: "feedback"` for one answer, asked in the background as soon as the answer is given and kept off the screen; `part: "verdict"` once the interview is over and the answers are judged. So the results are nearly ready when the fleet manager stops speaking.
- What the coach still owes (`InterviewEntry.due`) is kept with the interview, so a failure is asked again from the review.
- Coach requests count against the day's turns (no new table): a full live interview takes about 25 of the 80.
- **No answer** is sent as fixed words the server knows (`NO_ANSWER`).
- **One audio session** for the voice and the microphone through the interview, so neither takes it from the other.
- The voice failing or used up: the question is shown in writing for that turn and the interview goes on, with reading time before the clock starts.
- The app leaving the front pauses it; Carry on asks the current question again. The screen stays awake.
- Without the microphone or speech permission: say so, and offer to carry on in writing.

## Not in this

Talking over the fleet manager, a video avatar, Android and the web (the web has the development demo only), other languages.

## Left to the builder

Written stays the default on the start screen: the voice plan covers only so many interviews a month, shared by all testers.

## A quicker reply (23 Dec 2026)

The user: "expedite the agent response to make it feel more natural". On the live interviews of 22 and 23 Dec the Worker's logs put about 4.6 s (the median) between the answer sent and the whole of the voice ready, after 2 s of silence: Claude's line (3.0 s), then ElevenLabs' whole recording (2.2 s), one after the other.

- **The turn and its voice in one answer.** The app sends `spoken: true` with a live turn; the Worker streams Claude's line, asks ElevenLabs for the first sentence as soon as it is written and for the rest once the line is, and answers with frames: the turn's JSON, then the sound as it is made (`server/interview/spoken.ts`, the shape at `SPOKEN_TYPE` in `protocol.ts`). The app plays it as it comes (`spokenTurn.ts`, `VoicePlayer.playLive`) and keeps the whole as a recording. Where the sound fails, the voice is asked for apart, as before. An older app gets JSON from a new Worker, and a new app works with an older Worker, so either can go first.
- **A word at the answer's end** ("Right.", "I see."), from recordings got ready as the interview begins, while the next line is on its way; with `spoken` the fleet manager's brief leaves its own out.
- **A shorter silence after a finished sentence**, `ENDED_MS`. A full stop the recogniser adds late no longer starts the silence again.
- The Worker logs each spoken turn's times (to the first sentence, the turn, the first sound; numbers only), to compare with the figures above.
- Not done: Claude's thinking turned off for the live line (it would shorten its 3 s, at a cost in the questions' quality that has not been judged), and sending the answer before the silence is over (more turns and characters of the day's).
