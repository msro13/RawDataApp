// The pilot monitoring's voice in the engine failure practice: which of
// their calls (sim/efato/calls.ts) is heard when. One mouth: a call waits
// for the one before it. A question stops once it is answered (or is not
// asked at all, where the answer came first); until then it is heard, however
// long it waited, and again from the start if something cut it short. What
// cannot wait (ROTATE, a deviation) comes first, and what else has waited
// too long is left to the strip. Pure, in real seconds; useEfatoSound.ts plays it, and
// components/__tests__/efatoVoice.test.ts tests it.
import { ASKS, AT_ONCE, type PmCall } from "@/sim/efato/calls";

import { CREW_CLIPS } from "./crewVoice.data";

const BETWEEN_S = 0.12; // a breath
const STALE_S = 5;
const CUT_S = 0.3; // less than this left to say is said

export type CrewVoice = {
  saying: { call: PmCall; until: number } | null;
  waiting: readonly { call: PmCall; at: number }[];
};
export const SILENT: CrewVoice = { saying: null, waiting: [] };

// `calls`: said since the last step; `asking`: the question on the table
// (game.ts's questionOf). `play`: a call to start now, whatever is still
// heard cut short.
export function voiceStep(v: CrewVoice, calls: readonly PmCall[], asking: PmCall | null, now: number): { voice: CrewVoice; play: PmCall | null } {
  const answered = (c: PmCall) => ASKS.includes(c) && c !== asking;
  const urgent = calls.filter((c) => AT_ONCE.includes(c));
  const rest = calls.filter((c) => !AT_ONCE.includes(c));
  const still = v.saying !== null && now < v.saying.until + BETWEEN_S;
  const cut = v.saying !== null && v.saying.until - now > CUT_S && (urgent.length > 0 || answered(v.saying.call));
  const again = cut && v.saying?.call === asking ? [v.saying.call] : [];
  const waiting = [
    ...[...urgent, ...again].map((call) => ({ call, at: now })),
    ...v.waiting.filter((x) => (x.call === asking || now - x.at < STALE_S) && !answered(x.call)),
    ...rest.map((call) => ({ call, at: now })),
  ];
  if (waiting.length === 0 || (still && !cut)) return { voice: { saying: v.saying, waiting }, play: null };
  const [next, ...left] = waiting;
  return { voice: { saying: { call: next.call, until: now + CREW_CLIPS[next.call][1] }, waiting: left }, play: next.call };
}
