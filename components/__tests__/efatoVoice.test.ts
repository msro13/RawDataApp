// The two pilots' voices in the engine failure practice: every call has its
// piece of its voice's recording (assets/sound/crew.mp3 and pf.mp3), none runs
// into the next, and what is heard keeps up with what is said
// (components/efato/voice).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { clipOf, SILENT, voiceStep, type CrewVoice } from "@/components/efato/voice/crewVoice";
import { CREW_CLIPS, PF_CLIPS } from "@/components/efato/voice/crewVoice.data";
import { ASKS, AT_ONCE, PF_CALLS, PM_CALLS, type CrewCall, type PmCall } from "@/sim/efato/calls";
import { EFATO_KINDS, type EfatoAircraft } from "@/sim/efato/technique";
import { questionOf, type EfatoWorld, type Tap } from "@/sim/efato/game";
import { fly } from "@/sim/efato/__tests__/pilot";

const SOUND = join(__dirname, "..", "..", "assets", "sound");
const VOICES = [
  { who: "the pilot monitoring", file: join(SOUND, "crew.mp3"), clips: CREW_CLIPS, calls: PM_CALLS, max: 900_000 },
  { who: "the pilot flying", file: join(SOUND, "pf.mp3"), clips: PF_CLIPS, calls: PF_CALLS, max: 500_000 },
];

// An MP3's length from its frames' headers (MPEG 2, layer III).
function mp3Seconds(path: string): number {
  const b = readFileSync(path);
  const KBPS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let at = b.toString("ascii", 0, 3) === "ID3" ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
  let frames = 0;
  while (at + 4 <= b.length && b[at] === 0xff) {
    assert.equal(b[at + 1] & 0xfe, 0xf2, "MPEG 2, layer III");
    assert.equal((b[at + 2] >> 2) & 3, 1, "24 kHz");
    assert.equal(b[at + 3] >> 6, 3, "mono");
    at += Math.floor((72 * KBPS[b[at + 2] >> 4] * 1000) / 24000) + ((b[at + 2] >> 1) & 1);
    frames++;
  }
  return (frames * 576) / 24000;
}

for (const { who, file, clips, calls, max } of VOICES) describe(`${who}'s recording`, () => {
  it("has every call, one after the other, with a silence between them", () => {
    assert.deepEqual(Object.keys(clips).sort(), Object.keys(calls).sort());
    const all = Object.entries(clips).sort((a, b) => a[1][0] - b[1][0]);
    all.forEach(([name, [from, length]], i) => {
      assert.ok(length > 0.4 && length < 4.6, `${name}: ${length} s`);
      const next = all[i + 1];
      if (next) assert.ok(next[1][0] - (from + length) > 0.1, `${name} runs into ${next[0]}`);
    });
    const [, [from, length]] = all[all.length - 1];
    assert.ok(from + length < mp3Seconds(file));
  });

  it("is a small download", () => {
    assert.ok(readFileSync(file).length < max);
  });
});

// The calls as heard, and when, from what is said at each moment, and the
// question on the table from then on.
type Said = { at: number; calls: CrewCall[]; asking?: PmCall | null };
function hear(said: readonly Said[], endS: number): { call: CrewCall; at: number }[] {
  let v: CrewVoice = SILENT;
  let asking: PmCall | null = null;
  const heard: { call: CrewCall; at: number }[] = [];
  let i = 0;
  for (let t = 0; t < endS; t += 0.05) {
    const calls: CrewCall[] = [];
    for (; i < said.length && said[i].at <= t; i++) {
      calls.push(...said[i].calls);
      asking = said[i].asking ?? null;
    }
    const step = voiceStep(v, calls, asking, t);
    v = step.voice;
    if (step.play) heard.push({ call: step.play, at: t });
  }
  return heard;
}

describe("what is heard", () => {
  it("one call at a time, in the order they are said", () => {
    const heard = hear([{ at: 0, calls: ["SPEED_CHECKED"] }, { at: 0.2, calls: ["FLAPS_1"] }], 5);
    assert.deepEqual(heard.map((h) => h.call), ["SPEED_CHECKED", "FLAPS_1"]);
    assert.ok(heard[1].at >= CREW_CLIPS.SPEED_CHECKED[1]);
  });

  it("an order just tapped is not heard behind old lines", () => {
    const heard = hear([{ at: 0, calls: ["PF_CLEARANCE", "PF_MAYDAY_FAILURE", "CHECKED"] }, { at: 3.2, calls: ["PF_ECAM"] }], 12);
    assert.deepEqual(heard.map((h) => h.call), ["PF_CLEARANCE", "PF_MAYDAY_FAILURE", "PF_ECAM"]);
  });

  it("the two pilots never talk over each other", () => {
    const heard = hear([{ at: 0, calls: ["PF_FLAPS_1", "SPEED_CHECKED"] }, { at: 1, calls: ["FLAPS_1"] }], 5);
    assert.deepEqual(heard.map((h) => [h.call, clipOf(h.call).voice]), [["PF_FLAPS_1", "PF"], ["SPEED_CHECKED", "PM"], ["FLAPS_1", "PM"]]);
    heard.slice(1).forEach((h, i) => assert.ok(h.at >= heard[i].at + clipOf(heard[i].call).clip[1]));
  });

  it("a question stops once it is answered", () => {
    const heard = hear([{ at: 0, calls: ["FIRE_PB_1"], asking: "FIRE_PB_1" }, { at: 0.6, calls: ["PUSHED"] }], 5);
    assert.deepEqual(heard.map((h) => [h.call, Math.round(h.at * 10) / 10]), [["FIRE_PB_1", 0], ["PUSHED", 0.6]]);
    // But not for something else said meanwhile.
    const kept = hear([{ at: 0, calls: ["CLEAR_ENG"], asking: "CLEAR_ENG" }, { at: 0.2, calls: ["CHECKED"], asking: "CLEAR_ENG" }], 5);
    assert.ok(kept[1].call === "CHECKED" && kept[1].at >= CREW_CLIPS.CLEAR_ENG[1]);
  });

  it("a question answered before it could be asked is not asked", () => {
    const heard = hear([{ at: 0, calls: ["CONFIRM", "MASTER_1"], asking: "MASTER_1" }, { at: 0.3, calls: ["OFF"] }], 5);
    assert.deepEqual(heard.map((h) => h.call), ["CONFIRM", "OFF"]);
  });

  it("a deviation does not wait", () => {
    const heard = hear(
      [
        { at: 0, calls: ["AP_MIN", "CHECKED"] },
        { at: 0.5, calls: ["BANK"] },
      ],
      5
    );
    assert.deepEqual(
      heard.map((h) => h.call),
      ["AP_MIN", "BANK", "CHECKED"]
    );
    assert.ok(heard[1].at < 0.6);
  });

  it("a question a deviation cut short is asked again, and one kept waiting is still asked", () => {
    const cut = hear(
      [
        { at: 0, calls: ["ANY_DAMAGE"], asking: "ANY_DAMAGE" },
        { at: 0.3, calls: ["PITCH"], asking: "ANY_DAMAGE" },
      ],
      5
    );
    assert.deepEqual(
      cut.map((h) => h.call),
      ["ANY_DAMAGE", "PITCH", "ANY_DAMAGE"]
    );
    const calls: PmCall[] = ["AP_MIN", "RELIGHT", "AGENT1_WAIT", "TCAS", "ANY_DAMAGE"];
    const late = hear([{ at: 0, calls, asking: "ANY_DAMAGE" }], 15);
    assert.equal(late.at(-1)?.call, "ANY_DAMAGE");
    assert.ok(late.at(-1)!.at > 5);
    // Answered while it waited: not asked.
    assert.ok(
      !hear(
        [
          { at: 0, calls, asking: "ANY_DAMAGE" },
          { at: 1, calls: [] },
        ],
        15
      ).some((h) => h.call === "ANY_DAMAGE")
    );
  });

  it("what waited too long is left to the strip", () => {
    const heard = hear([{ at: 0, calls: ["AP_MIN", "RELIGHT", "TCAS"] }], 12);
    assert.deepEqual(
      heard.map((h) => h.call),
      ["AP_MIN", "RELIGHT"]
    );
  });

  it("a whole flight is heard, every call of it, and soon", () => {
    for (const aircraft of ["A320", "A350"] as EfatoAircraft[]) {
      for (const kind of EFATO_KINDS) {
        const said: Said[] = [];
        let next = 0;
        let asked: PmCall | null = null;
        // A pilot who hears each question out before answering it.
        const taps = (x: EfatoWorld, usual: Tap[]) => (questionOf(x) && x.f.t - x.ecam.since < 2.5 ? [] : usual);
        const w = fly({ aircraft, kind, secondAgent: true }, { taps, each: (x) => {
          const calls = x.lines.flatMap((l): CrewCall[] => (l.call && l.id >= next ? [l.call] : []));
          for (const l of x.lines) if (l.who === "PM" || l.who === "PF") assert.ok(l.call, `"${l.text}" has no voice`);
          next = x.nextLine;
          const asking = questionOf(x)?.call ?? null;
          if (calls.length > 0 || asking !== asked) said.push({ at: x.f.t, calls, asking });
          asked = asking;
        } });
        const heard = hear(said, w.f.t);
        if (kind !== "FIRE") {
          assert.ok(heard.some((h) => h.call === "ENGINE_FAILURE"));
          assert.ok(heard.some((h) => h.call === "ANY_DAMAGE"));
        }
        const left = [...heard];
        for (const { at, calls } of said) {
          for (const call of calls) {
            // Only a question answered at once may go unasked.
            if (left[0]?.call !== call) {
              assert.ok((ASKS as readonly CrewCall[]).includes(call), `${aircraft} ${kind}: ${call} is not heard`);
              continue;
            }
            const late = left.shift()!.at - at;
            assert.ok(late < 3.5, `${aircraft} ${kind}: ${call} ${late.toFixed(1)} s late`);
            if ((AT_ONCE as readonly CrewCall[]).includes(call)) assert.ok(late < 0.1, `${call} at once`);
          }
        }
        assert.equal(left.length, 0);
      }
    }
  });

  it("the questions are those the exercise waits on", () => {
    for (const c of ASKS) assert.match(PM_CALLS[c], /\?$|IDLE$/);
  });
});
