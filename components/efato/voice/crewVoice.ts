// The two pilots' voices in the engine failure practice: which of their
// calls (sim/efato/calls.ts) is heard when. The two never talk over each
// other: a call waits for the one before it, whoever said it. A question
// stops once it is answered (or is not asked at all, where the answer came
// first); until then it is heard, however long it waited, and again from the
// start if something cut it short. What cannot wait (ROTATE, a deviation)
// comes first, and what else has waited too long is left to the strip,
// sooner once the pilot flying speaks again: an order just tapped is not to
// be heard behind old ones. Pure, in real seconds; useEfatoSound.ts plays it,
// and components/__tests__/efatoVoice.test.ts tests it.
import { ASKS, AT_ONCE, type CrewCall, type PmCall } from "@/sim/efato/calls";

import { CREW_CLIPS, PF_CLIPS } from "./crewVoice.data";

// Every call's clip, each in its own voice's recording.
const CLIPS = { ...CREW_CLIPS, ...PF_CLIPS };
export const clipOf = (call: CrewCall) => ({ voice: call in PF_CLIPS ? ("PF" as const) : ("PM" as const), clip: CLIPS[call] });

const BETWEEN_S = 0.12; // a breath
const STALE_S = 5;
const BEHIND_S = 3; // the same, once the pilot flying has something new to say
const CUT_S = 0.3; // less than this left to say is said

const isAsk = (c: CrewCall) => (ASKS as readonly CrewCall[]).includes(c);
const isUrgent = (c: CrewCall) => (AT_ONCE as readonly CrewCall[]).includes(c);

export type CrewVoice = {
  saying: { call: CrewCall; until: number } | null;
  waiting: readonly { call: CrewCall; at: number }[];
};
export const SILENT: CrewVoice = { saying: null, waiting: [] };

// `calls`: said since the last step; `asking`: the question on the table
// (game.ts's questionOf). `play`: a call to start now, whatever is still
// heard cut short.
export function voiceStep(v: CrewVoice, calls: readonly CrewCall[], asking: PmCall | null, now: number): { voice: CrewVoice; play: CrewCall | null } {
  const answered = (c: CrewCall) => isAsk(c) && c !== asking;
  const urgent = calls.filter(isUrgent);
  const rest = calls.filter((c) => !isUrgent(c));
  const still = v.saying !== null && now < v.saying.until + BETWEEN_S;
  const cut = v.saying !== null && v.saying.until - now > CUT_S && (urgent.length > 0 || answered(v.saying.call));
  const again = cut && v.saying?.call === asking ? [v.saying.call] : [];
  const stale = rest.some((c) => c in PF_CLIPS) ? BEHIND_S : STALE_S;
  const waiting = [
    ...[...urgent, ...again].map((call) => ({ call, at: now })),
    ...v.waiting.filter((x) => (x.call === asking || now - x.at < stale) && !answered(x.call)),
    ...rest.map((call) => ({ call, at: now })),
  ];
  if (waiting.length === 0 || (still && !cut)) return { voice: { saying: v.saying, waiting }, play: null };
  const [next, ...left] = waiting;
  return { voice: { saying: { call: next.call, until: now + CLIPS[next.call][1] }, waiting: left }, play: next.call };
}
