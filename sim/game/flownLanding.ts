// A landing flown headless, for the tests of what is made of one: the
// Challenge's start, a plain flare with the levers to idle, to the report.
import { A320CEO_CFM56 as P } from "../aircraft/profiles/a320ceo-cfm56";
import { GAME_ILS } from "../world/runways";
import { CALM, windInit } from "../world/wind";
import { landingGameAutoflight, landingGameStart, RECORD_INIT, reportDue, type LandingRecord } from "./landing";
import { REPLAY_INIT, replayStep, replayTrack, type ReplayRecord, type ReplayTrack } from "./replay";
import { gameTick, type GameWorld } from "./tick";

const DT = 1 / 60;

export function flownLanding(): { record: LandingRecord; track: ReplayTrack } {
  const { af, ctx } = landingGameAutoflight();
  const flight = { p: P, wind: CALM, ctx, vappKt: ctx.perf.vappKt };
  let film: ReplayRecord = REPLAY_INIT;
  let w: GameWorld = { s: landingGameStart(P), af: { af }, weather: windInit(1), record: RECORD_INIT, failure: null };
  for (let t = 0; t < 90 && !reportDue(w.record); t += DT) {
    const ft = (-w.s.z - (GAME_ILS.thresholdElevation_m ?? 0)) / 0.3048;
    const hands = { stickX: 0, stickY: ft < 45 && !w.s.onGround ? 0.25 : 0, thrust: ft < 35 ? 0 : P.leverCl };
    const r = gameTick(w, { ...hands, flapsLever: 4, gearDown: true, speedbrakeLever: 0, spoilersArmed: true }, [], [], flight, DT);
    film = replayStep(film, r.before, r.world.s, DT, { p: P, ils: GAME_ILS });
    w = r.world;
  }
  const track = replayTrack(film, 5);
  if (!track) throw new Error("It never landed");
  return { record: w.record, track };
}
