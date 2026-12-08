// The UNRELIABLE SPEED INDICATION drill (PRO-ABN-34 p.303-307; QRH 34.01A
// p.71-73; FCTM AO-034 p.273-280), flown through the game's own step with
// scripted crews: on radar vectors in cloud, descending in V/S on AP1, CONF
// 1, the speedbrakes out, the captain's and the first officer's pitot
// probes ice up. The player flies from the F/O's seat (AP2, PFD 2 on ADR
// 2) unless their Profile says captain. Hands off, the A/THR chases the
// PF's side's falling speed
// into a thrust lock, the true speed runs past VFE and the aircraft goes
// below the MSA; the memory items (AP/FD and A/THR off, 10°/CLB, the
// configuration kept, then the level off) keep it within the limits; a crew
// that follows the false OVERSPEED meets the stall warning.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { THR_LK_CHIME_S } from "../../aircraft/fwc";
import { verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { characteristicSpeeds } from "../../aircraft/speeds";
import { speedLimit } from "../../aircraft/warnings";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { efisFdCommands } from "../../headless/scenarios";
import { FT_TO_M, M_TO_FT, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../../units";
import { isa, tasToCas } from "../../world/atmosphere";
import {
  ADR_AGREE_KT,
  adrsSplit,
  airDataCautions,
  airDataEcam,
  airDataPlanOf,
  casOfQc,
  PF_DROP_KT,
  PM_DROP_KT,
  pfKtOf,
  levelOffFor,
  probeStep,
  qcOfCas,
  SPEED_ALT_FT,
  SPEED_CAS_KT,
  SPEED_MSA_FT,
  SPEED_VS_FPM,
  speedAutoflight,
  speedStartState,
} from "../airdata";
import { DRILLS, drillPlan, rng } from "../catalog";
import { memoryPitchThrust, thrustKind } from "../engine";
import type { CalloutId } from "../types";
import { fly, type Crew, type CrewView, type Flight } from "./fly";

const drill = DRILLS.UNRELIABLE_SPEED;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// The controls as the start leaves them: the levers in CL (the A/THR
// active), the speedbrakes half out, the gear up.
const neutral = (v: CrewView) => ({
  stickX: 0,
  stickY: 0,
  thrust: P.leverCl,
  flapsLever: v.s.flapsLever,
  gearDown: v.s.gearDown,
  speedbrakeLever: 0.5,
  spoilersArmed: false,
});

const handsOff: Crew = (v) => ({ controls: neutral(v) });

// A pitch held by the stick (a pilot's on the attitude), wings level.
const pitchTo = (v: CrewView, deg: number) => {
  const err = deg - v.s.theta * R2D;
  const q = (v.s.pitchRate ?? 0) * R2D;
  return { stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1), stickY: clamp(0.25 * err - 0.12 * q, -1, 1) };
};

// The memory items `reactS` after the alert: the call; the FDs off (AP1
// is already off); the levers out of CL and back (the thrust lock gone,
// the thrust CLB, by hand); the speedbrakes in; the nose to 10°. Then, at
// `levelAfterS`, the level off: the flight path held level on the
// autopilot's inputs (as a pilot flies the FPV), the levers at the
// QRH's N1. `followOs`: the false OVERSPEED followed (the levers to idle,
// the nose up to 15°) until the stall warning, then the push and CL.
function memoryItemsCrew(
  o: { reactS?: number; levelAfterS?: number; call?: CalloutId; followOs?: boolean; keepSpeedbrakes?: boolean } = {},
): Crew {
  const { reactS = 2, levelAfterS = 20, call = "UNRELIABLE_SPEED", followOs = false, keepSpeedbrakes = false } = o;
  let alertT: number | null = null;
  let called = false;
  let fdsOff = false;
  return (v) => {
    const run = v.world.failure;
    if (alertT === null && run?.onsetT != null) alertT = v.t;
    if (alertT === null || v.t - alertT < reactS) return { controls: neutral(v) };
    const since = v.t - alertT - reactS;
    const af = v.world.af.af;
    const taps: CalloutId[] = [];
    const commands: Command[] = [];
    if (!called && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    if (!fdsOff && since >= 1 && (af.fd1 || af.fd2)) {
      fdsOff = true;
      commands.push(...efisFdCommands(af));
    }
    const sp = run?.speed;
    if (followOs && sp?.falseOs) {
      const stall = sp.stallWarn;
      return {
        taps,
        commands,
        controls: {
          ...neutral(v),
          ...(stall ? { stickX: 0, stickY: -0.6 } : pitchTo(v, 15)),
          thrust: stall ? P.leverCl : 0,
          speedbrakeLever: 0,
        },
      };
    }
    const level = v.t - alertT >= levelAfterS;
    // The levers moved out of CL for a second, then back: CLB.
    const lever = since < 1 ? P.leverCl : since < 2 ? P.leverCl - 0.05 : level ? 0.33 : P.leverCl;
    const nz = Math.cos(v.s.gamma) + (v.s.vTAS / PHYS.g) * 0.4 * (0 - v.s.gamma);
    return {
      taps,
      commands,
      controls: {
        ...neutral(v),
        ...(since >= 2 && !level ? pitchTo(v, 10) : { stickX: 0, stickY: 0 }),
        thrust: lever,
        speedbrakeLever: since >= 3 && !keepSpeedbrakes ? 0 : 0.5,
        ...(level ? { ap: { nz, rollRate: -0.5 * v.s.phi } } : {}),
      },
    };
  };
}

const flyIt = (crew: Crew, seed = 1, seconds = 200): Flight => fly(drill.start, drillPlan("UNRELIABLE_SPEED", { seed }), crew, seconds);
const item = (f: Flight, label: string) => f.report!.items.find((i) => i.label.startsWith(label));

describe("UNRELIABLE SPEED: the air data", () => {
  it("reads the pitot's pressure as the ADRs do, both ways", () => {
    for (const kt of [0, 120, 220, 300, 350]) assert.ok(Math.abs(casOfQc(qcOfCas(kt)) - kt) < 1e-6, `${kt} kt`);
  });

  it("a trapped probe reads higher climbing and lower descending, by tens of knots a thousand feet", () => {
    const ice = { onsetS: 0, dropKt: 20, rampS: 2 };
    const altM = SPEED_ALT_FT * FT_TO_M;
    const p0 = isa(altM).p;
    // Ramped down and trapped at 7,000 ft: 200 kt read.
    const trapped = probeStep(ice, { trappedPa: null }, 2, 220, p0, 0);
    assert.ok(trapped.probe.trappedPa !== null);
    assert.ok(Math.abs(trapped.kt - 200) < 1.5);
    const at = (ft: number) => probeStep(ice, trapped.probe, 3, 220, isa(ft * FT_TO_M).p, 0).kt;
    const up = at(SPEED_ALT_FT + 1000) - at(SPEED_ALT_FT);
    const down = at(SPEED_ALT_FT) - at(SPEED_ALT_FT - 1000);
    assert.ok(up > 25 && up < 70, `+1,000 ft: ${up.toFixed(1)} kt`);
    assert.ok(down > 25 && down < 70, `−1,000 ft: ${down.toFixed(1)} kt`);
    // Whatever the speed is now: the reading is the altitude's.
    assert.equal(probeStep(ice, trapped.probe, 3, 150, p0, 0).kt, probeStep(ice, trapped.probe, 3, 300, p0, 0).kt);
  });

  it("votes the ADRs: lost only when no two agree", () => {
    assert.equal(adrsSplit([220, 220, 220]), false);
    assert.equal(adrsSplit([210, 160, 220]), false, "ADR 1 and 3 agree");
    assert.equal(adrsSplit([200, 200 - ADR_AGREE_KT - 1, 200 + ADR_AGREE_KT + 1]), true);
    assert.equal(adrsSplit([195, 160, 220]), true);
  });

  it("draws icing that always splits the ADRs and gives NAV IAS DISCREPANCY", () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = airDataPlanOf(rng(seed));
      assert.equal(a.pfSide, 2, "the F/O's seat by default");
      assert.ok(a.pm.onsetS > a.pf.onsetS, `seed ${seed}: the PM's after the PF's`);
      assert.ok(a.pf.dropKt >= PF_DROP_KT[0] && a.pf.dropKt <= PF_DROP_KT[1]);
      assert.ok(a.pm.dropKt >= PM_DROP_KT[0] && a.pm.dropKt <= PM_DROP_KT[1]);
      assert.ok(a.pf.dropKt > ADR_AGREE_KT && a.pm.dropKt - a.pf.dropKt > ADR_AGREE_KT, `seed ${seed}`);
    }
  });

  it("gives the memory pitch and thrust for where the alert comes", () => {
    assert.deepEqual(memoryPitchThrust(800, 900), { pitchDeg: 15, thrust: "TOGA" });
    assert.deepEqual(memoryPitchThrust(6900, 7000), { pitchDeg: 10, thrust: "CLB" });
    assert.deepEqual(memoryPitchThrust(14_000, 14_000), { pitchDeg: 5, thrust: "CLB" });
    assert.equal(thrustKind(P, 1), "TOGA");
    assert.equal(thrustKind(P, P.leverCl), "CLB");
    assert.equal(thrustKind(P, 0), "IDLE");
    assert.equal(thrustKind(P, 0.5), "OTHER");
  });

  it("gives the QRH's level off for the start's configuration and weight", () => {
    const s = speedStartState();
    assert.deepEqual(levelOffFor(s), { conf: "CONF 1", speed: "S", pitchDeg: 7.5, n1Pct: 55.8 });
    assert.equal(levelOffFor({ ...s, flapsLever: 0 }).conf, "CLEAN");
    assert.equal(levelOffFor({ ...s, flapsLever: 3 }).conf, "CONF 3");
    assert.equal(levelOffFor({ ...s, mass: 70_000 }).n1Pct, 60.2);
  });

  it("lists the E/WD's lines: the thrust lock's action first, then ALTN LAW, NAV ADR DISAGREE's ADR CHECK PROC, NAV IAS DISCREPANCY", () => {
    const lines = airDataEcam({ adrKt: [200, 160, 220], pfSide: 2, pfRateKtS: 0, altLaw: true, thrLk: true, discrepancy: true });
    assert.deepEqual(
      lines.map((l) => (l.value ? `${l.text}...${l.value}` : l.text)),
      [
        "ENG THRUST LOCKED",
        "-THR LEVERS...MOVE",
        "AUTO FLT A/THR OFF",
        "F/CTL ALTN LAW",
        "(PROT LOST)",
        "NAV ADR DISAGREE",
        "IF SPD DISAGREE:",
        "-ADR CHECK PROC...APPLY",
        "NAV IAS DISCREPANCY",
      ],
    );
    assert.deepEqual(airDataCautions({ adrKt: [200, 160, 220], pfSide: 2, pfRateKtS: 0, altLaw: true, thrLk: false, discrepancy: true }), [
      "F/CTL ALTN LAW",
      "NAV ADR DISAGREE",
      "NAV IAS DISCREPANCY",
    ]);
    assert.deepEqual(airDataEcam({ adrKt: [220, 220, 220], pfSide: 2, pfRateKtS: 0, altLaw: false, thrLk: false, discrepancy: false }), []);
  });

  it("names the speed limit: VFE in CONF 1, VMO clean", () => {
    const s = speedStartState();
    assert.deepEqual(speedLimit(P, s), { name: "VFE", kt: characteristicSpeeds(P, s).vfeKt });
    assert.equal(speedLimit(P, { ...s, flapsLever: 0, confPos: 0, confTarget: 0 }).name, "VMO");
  });
});

describe("UNRELIABLE SPEED: the start and the failure", () => {
  const f = flyIt(handsOff);
  const run = f.run!;
  const sp = run.speed!;
  const plan = run.plan.airData!;

  it("starts on the AP, descending at 1,500 fpm at 220 kt, until the probes ice", () => {
    for (const smp of f.samples) {
      if (smp.t < 2 || smp.t >= plan.pf.onsetS) continue;
      const cas = tasToCas(smp.s.vTAS, -smp.s.z) * MS_TO_KT;
      const vs = verticalSpeed(smp.s) * MS_TO_FPM;
      assert.ok(Math.abs(cas - SPEED_CAS_KT) < 4, `t ${smp.t.toFixed(1)}: ${cas.toFixed(1)} kt`);
      assert.ok(Math.abs(vs - SPEED_VS_FPM) < 250, `t ${smp.t.toFixed(1)}: ${vs.toFixed(0)} fpm`);
      assert.deepEqual(smp.out?.airData?.adrKt.map((k) => Math.round(k)), [Math.round(cas), Math.round(cas), Math.round(cas)]);
    }
  });

  it("the A/THR chases the PF's side's falling speed, then the AP and A/THR drop out, the thrust locked", () => {
    const at = (t: number) => f.samples.find((smp) => smp.t >= t)!;
    const before = at(plan.pf.onsetS).s;
    const lostT = run.onsetT!;
    assert.ok(lostT > plan.pm.onsetS && lostT < plan.pm.onsetS + plan.pm.rampS + 3, `lost at ${lostT.toFixed(1)} s`);
    const atLoss = at(lostT).s;
    assert.ok(atLoss.thrustPct > before.thrustPct + 0.05, `thrust ${before.thrustPct.toFixed(2)} → ${atLoss.thrustPct.toFixed(2)}`);
    assert.equal(sp.lost, true);
    assert.equal(f.world.af.af.ap1 || f.world.af.af.ap2, false);
    assert.equal(f.world.af.af.athr, "OFF");
    assert.ok(sp.thrLk !== null && Math.abs(sp.thrLk - atLoss.thrustPct) < 0.02, "THR LK where the thrust was");
    // The lock holds: the levers stay in CL, the thrust where it was.
    const late = at(lostT + 30).s;
    assert.ok(Math.abs(late.thrustPct - sp.thrLk!) < 0.01);
    const ad = at(lostT + 2).out!.airData!;
    assert.equal(ad.altLaw, true);
    assert.equal(ad.thrLk, true);
    assert.equal(ad.discrepancy, true);
  });

  it("the standby (ADR 3) stays true; the F/O's (ADR 2, the PF's) follows the altitude, not the speed", () => {
    const smp = f.samples.find((x) => x.t >= run.onsetT! + 20)!;
    const ad = smp.out!.airData!;
    const cas = tasToCas(smp.s.vTAS, -smp.s.z) * MS_TO_KT;
    assert.ok(Math.abs(ad.adrKt[2] - cas) < 1e-9);
    // Descending, faster: the PF's reads slower and slower, the PM's
    // (ADR 1) slower still.
    assert.ok(cas > SPEED_CAS_KT + 20, `${cas.toFixed(0)} kt`);
    assert.equal(pfKtOf(ad), ad.adrKt[1]);
    assert.ok(ad.adrKt[1] < SPEED_CAS_KT - 40, `ADR 2 ${ad.adrKt[1].toFixed(0)} kt`);
    assert.ok(ad.adrKt[0] < ad.adrKt[1] - ADR_AGREE_KT);
  });

  it("warns: the cavalry charge, a single chime and MASTER CAUT for the cautions, THR LK's chime every 5 s", () => {
    const lostI = f.samples.findIndex((x) => x.out?.airData?.altLaw);
    const near = f.samples.slice(lostI - 2, lostI + 4);
    assert.ok(near.some((x) => x.fwc.sounds.cavalry === "CONT"), "the AP's cavalry charge, continuous");
    assert.ok(near.some((x) => x.fwc.sounds.singleChime), "a single chime");
    assert.ok(f.samples[lostI + 10].fwc.caut, "MASTER CAUT");
    const t0 = f.samples[lostI].t;
    const chimes = f.samples.filter((x) => x.t > t0 + 1 && x.t <= t0 + 1 + 4 * THR_LK_CHIME_S && x.fwc.sounds.singleChime);
    assert.ok(chimes.length >= 3 && chimes.length <= 5, `${chimes.length} chimes in ${4 * THR_LK_CHIME_S} s`);
  });

  it("hands off: VFE exceeded, below the MSA, an unsafe debrief", () => {
    assert.equal(run.done, true);
    assert.ok(sp.minAltFt < SPEED_MSA_FT);
    assert.equal(sp.overLimit, "VFE");
    assert.ok(sp.overTrueKt > 30, `VFE + ${sp.overTrueKt.toFixed(0)} kt`);
    const r = f.report!;
    assert.equal(r.failure, "UNRELIABLE_SPEED");
    assert.ok(r.score < 30, `score ${r.score}`);
    assert.equal(item(f, "Speed (standby)")!.verdict, "poor");
    assert.equal(item(f, "MSA")!.verdict, "poor");
    assert.equal(item(f, "PITCH/THRUST")!.verdict, "poor");
    assert.equal(item(f, "A/THR")!.value, "thrust left locked");
    assert.equal(item(f, "FLAPS")!.verdict, "good");
  });
});

describe("UNRELIABLE SPEED: the memory items", () => {
  for (const seed of [1, 2, 3]) {
    it(`flown promptly and level for troubleshooting: within the limits, every item good (seed ${seed})`, () => {
      const f = flyIt(memoryItemsCrew(), seed);
      const sp = f.run!.speed!;
      const r = f.report!;
      assert.equal(f.run!.done, true);
      assert.equal(f.run!.crashed, false);
      assert.equal(sp.thrLk, null, "the thrust lock cleared by the levers");
      assert.ok(sp.ptT !== null && sp.ptT < 10, `10°/CLB at ${sp.ptT?.toFixed(1)} s`);
      assert.ok(sp.level !== null && sp.level.altFt > SPEED_MSA_FT);
      assert.ok(sp.minAltFt > SPEED_MSA_FT);
      for (const it of r.items) assert.notEqual(it.verdict, "poor", `${it.label}: ${it.value}`);
      assert.ok(r.score >= 90, `score ${r.score}: ${r.items.map((i) => `${i.label} ${i.value} ${i.lost}`).join("; ")}`);
      assert.equal(item(f, "Speed (standby)")!.verdict, "good");
      assert.equal(item(f, "STALL WARNING")!.value, "not triggered");
    });
  }

  it("flying 10°/CLB too long climbs into the false OVERSPEED: ignored, it costs nothing", () => {
    const f = flyIt(memoryItemsCrew({ levelAfterS: 45 }));
    const sp = f.run!.speed!;
    assert.ok(sp.falseOs !== null, "OVERSPEED on ADR 2");
    assert.equal(sp.falseOs.followed, false);
    // The FWC's repetitive chime on ADR 2's speed, the true one well under VFE.
    const os = f.samples.find((x) => x.fwc.sounds.crc)!;
    assert.ok(os, "the repetitive chime");
    const cas = tasToCas(os.s.vTAS, -os.s.z) * MS_TO_KT;
    assert.ok(cas < speedLimit(P, os.s).kt, `true ${cas.toFixed(0)} kt`);
    assert.equal(item(f, "False OVERSPEED")!.verdict, "good");
    // The level off came late: fair at best.
    assert.notEqual(item(f, "LEVEL OFF")!.verdict, "good");
  });

  it("following the false OVERSPEED (idle, nose up) brings the stall warning, and costs points", () => {
    const f = flyIt(memoryItemsCrew({ levelAfterS: 60, followOs: true }));
    const sp = f.run!.speed!;
    assert.equal(sp.falseOs?.followed, true);
    assert.ok(sp.stallFirstT !== null, "the stall warning");
    assert.equal(item(f, "False OVERSPEED")!.verdict, "poor");
    assert.notEqual(item(f, "STALL WARNING")!.value, "not triggered");
    assert.ok(f.report!.score < 85, `score ${f.report!.score}`);
  });

  it("the wrong call, the speedbrakes left out: those items lost", () => {
    const f = flyIt(memoryItemsCrew({ call: "STALL_I_HAVE_CONTROL", keepSpeedbrakes: true }));
    assert.equal(item(f, '"UNRELIABLE SPEED"')!.verdict, "poor");
    assert.equal(item(f, "SPEEDBRAKES")!.verdict, "poor");
  });

  it("the levers left in CL: the thrust stays locked, A/THR OFF not done", () => {
    const base = memoryItemsCrew();
    const crew: Crew = (v) => {
      const a = base(v);
      return { ...a, controls: { ...a.controls, thrust: P.leverCl } };
    };
    const f = flyIt(crew, 1, 80);
    const sp = f.run!.speed!;
    assert.ok(sp.thrLk !== null);
    assert.equal(sp.ptT, null, "never the memory thrust");
    assert.equal(sp.pitchThrust, "LOCKED");
    assert.equal(item(f, "A/THR")!.verdict, "poor");
  });

  it("the A/THR cannot come back while the speeds disagree", () => {
    const base = memoryItemsCrew();
    let pressed = false;
    const crew: Crew = (v) => {
      const a = base(v);
      const run = v.world.failure;
      if (!pressed && run?.onsetT != null && v.t - run.onsetT > 8) {
        pressed = true;
        return { ...a, commands: [...(a.commands ?? []), { press: AF_CONTROLS.ATHR }, { press: AF_CONTROLS.AP1 }] };
      }
      return a;
    };
    const f = flyIt(crew, 1, 60);
    const later = f.samples.filter((x) => x.t > f.run!.onsetT! + 9);
    assert.ok(later.length > 0);
    assert.equal(f.world.af.af.athr, "OFF");
    assert.equal(f.world.af.af.ap1 || f.world.af.af.ap2, false);
  });
});

describe("UNRELIABLE SPEED: the drill", () => {
  it("is on the list, with its callout among distractors", () => {
    assert.equal(drill.callout, "UNRELIABLE_SPEED");
    assert.ok(drill.speedStart);
    assert.ok(drill.items.some((i) => i.id === "pitchThrust"));
    assert.ok(drill.items.some((i) => i.id === "level"));
    const plan = drillPlan("UNRELIABLE_SPEED", { seed: 7 });
    assert.ok(plan.airData);
    assert.equal(plan.altLaw, undefined, "alternate law comes from the failure, not the plan");
  });

  it("follows the seat: a captain flies AP1 with PFD 1 on ADR 1, the F/O AP2 with ADR 2", () => {
    assert.equal(speedAutoflight(2).af.ap2, true);
    assert.equal(speedAutoflight(2).af.ap1, false);
    assert.equal(speedAutoflight(1).af.ap1, true);
    assert.equal(speedAutoflight(1).af.ap2, false);
    const plan = drillPlan("UNRELIABLE_SPEED", { seed: 3, pfSide: 1 });
    assert.equal(plan.airData!.pfSide, 1);
    const f = fly(drill.start, plan, memoryItemsCrew(), 200);
    const ad = f.samples.find((x) => x.t >= f.run!.onsetT! + 10)!.out!.airData!;
    assert.equal(pfKtOf(ad), ad.adrKt[0], "the captain's PFD on ADR 1");
    assert.ok(ad.adrKt[1] < ad.adrKt[0] - ADR_AGREE_KT, "the F/O's (the PM's) iced further");
    assert.ok(f.report!.score >= 90, `score ${f.report!.score}`);
    assert.ok(f.report!.items.every((i) => !i.label.startsWith("False OVERSPEED") || i.label.endsWith("(ADR 1)")));
  });

  it("the start is the drill's own: 7,000 ft, CONF 1, the speedbrakes out, the gear up", () => {
    const s = speedStartState();
    assert.ok(Math.abs(-s.z * M_TO_FT - SPEED_ALT_FT) < 1);
    assert.equal(s.flapsLever, 1);
    assert.equal(s.gearDown, false);
    assert.ok(s.speedbrakeLever > 0.4);
  });
});
