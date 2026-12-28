// The replay's scenery on an iPhone (27 Dec 2026, the user: "the same as on
// the windshield"): Unity films it from what the app sends, so both sides
// must agree on the fields' order, the messages and the aircraft's parts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { models, OUT } from "../../scripts/aircraft/unity";
import { landing, lines, SHOTS } from "../../scripts/scenery/replay-shots";
import { endOf, NO_LOOK, startOf } from "../flightgame/replay/shot";
import { Director } from "../flightgame/replay/director";
import { ReplayGestures } from "../flightgame/replay/gestures";
import { LIVERY_INFO } from "../aircraft/choice";
import { filmCsv, replayCsv } from "../flightgame/outside/unity/filmCsv";
import { Film, MAX_SMOKE } from "../flightgame/replay/film";

const unity = (path: string) => readFileSync(join(__dirname, "../../unity/Windshield/Assets", path), "utf8");
const cs = unity("Scripts/Replay.cs");
const FIELDS = cs.match(/enum F\s*\{([^}]*)\}/)![1].replace(/\/\/.*/g, "").split(",").map((s) => s.trim()).filter(Boolean);
const near = (a: number, b: number, within: number) => assert.ok(Math.abs(a - b) <= within, `${a} is not ${b}`);
const track = landing();
const film = new Film(track, "A320", { visibilityM: 10_000 });
const send = (t: number, ghost = false) => {
  const v = filmCsv(film, t, NO_LOOK, 0.5, "follow", ghost ? track : null).csv.split(",").map(Number);
  return { v, of: (name: string) => v[FIELDS.indexOf(name)] };
};

describe("the replay in Unity", () => {
  it("sends each field where Replay.cs reads it", () => {
    assert.equal(FIELDS.at(-1), "Count");
    const { v, of } = send(0, true);
    const f = track.frames.reduce((a, b) => (Math.abs(b.t) < Math.abs(a.t) ? b : a));
    assert.equal(v.every(Number.isFinite), true);
    near(of("X"), f.e, 0.5);
    near(of("Z"), f.n, 0.5);
    near(of("Heading"), f.hdg, 0.05);
    near(of("Pitch"), f.pitch, 0.5);
    assert.equal(of("Gear"), 1);
    assert.ok(of("Conf") > 3);
    assert.equal(of("Time"), 0);
    assert.ok(of("Speed") > 100);
    assert.equal(of("Ghost"), 1);
    // Its own film as the best: over it, but for where the film lines them up.
    near(of("GhostX"), of("X"), 0.05);
    near(of("GhostHeading"), of("Heading"), 0.05);
    assert.equal(send(0).of("Ghost"), 0);
  });

  it("counts the traffic and the smoke that follow, never more than Unity's mesh holds", () => {
    assert.equal(Number(cs.match(/MaxSmoke = (\d+)/)![1]), MAX_SMOKE);
    let most = 0;
    for (let t = startOf(track); t <= endOf(track); t += 0.05) {
      const { v } = send(t);
      const jets = v[FIELDS.length - 1];
      const puffs = v[FIELDS.length + 3 * jets];
      assert.equal(jets, 3);
      assert.equal(v.length, FIELDS.length - 1 + 1 + 3 * jets + 1 + 6 * puffs);
      most = Math.max(most, puffs);
    }
    assert.ok(most > 0);
    assert.ok(most <= MAX_SMOKE);
  });

  it("points the camera at the aircraft from above the ground all through", () => {
    for (let t = startOf(track); t <= endOf(track); t += 0.25) {
      const { of } = send(t);
      assert.ok(of("EyeY") > 0.5);
      assert.ok(Math.hypot(of("AtX") - of("X"), of("AtZ") - of("Z")) < 20);
      assert.ok(of("Fov") > 5);
      assert.ok(of("Fov") < 90);
    }
  });

  it("starts with a livery Unity builds, the smoke's colour and whether it is lit", () => {
    const build = unity("Editor/WindshieldBuild.cs");
    for (const livery of Object.keys(LIVERY_INFO) as (keyof typeof LIVERY_INFO)[]) {
      assert.ok(build.includes(`"${livery}"`), `"${livery}"`);
      assert.match(replayCsv(livery, { visibilityM: 10_000 }), new RegExp(`^${livery},\\d+,1$`));
    }
    assert.match(replayCsv("delta", { visibilityM: 5000, rain: "heavy" }), /,0$/);
  });

  it("keeps the messages' names on both sides", () => {
    for (const m of ["OnReplay", "OnFilm", "OnClip"]) assert.ok(cs.includes(`public void ${m}(string`), m);
    assert.ok(unity("Scripts/Windshield.cs").includes('\\"replay\\":1'), '\\"replay\\":1');
  });

  // Stale after a change of three/a320.ts or a350.ts:
  // npx tsx scripts/aircraft/unity.ts
  it("draws the aircraft the web view's replay draws", () => {
    for (const [name, bytes] of Object.entries(models())) {
      assert.ok(bytes.equals(readFileSync(join(__dirname, "../..", OUT, name + ".bytes"))), name);
    }
  });

  // Stale after a change of filmCsv.ts, film.ts or shot.ts:
  // npx tsx scripts/scenery/replay-shots.ts
  it("draws the preview's pictures from what the app sends now", () => {
    const kept = unity("Editor/ReplayShots.txt").trim().split(/\r?\n/);
    assert.equal(kept.length, SHOTS.length);
    assert.deepEqual(kept, lines(track));
  });
});

describe("the replay's clock and camera", () => {
  const start = () => {
    const said: { t: number; playing: boolean }[] = [];
    const gestures = new ReplayGestures();
    return { said, gestures, d: new Director(track, gestures, (t, playing) => said.push({ t, playing })) };
  };

  it("draws a paused film again only when something moves it", () => {
    const { d, gestures, said } = start();
    d.play(0, true);
    near(d.step(16)!.t, startOf(track), 0.05);
    d.pause(500);
    assert.equal(said.at(-1)!.playing, false);
    d.step(520);
    assert.equal(d.step(540), null);
    gestures.down({ pointerId: 1, clientX: 0, clientY: 0 });
    gestures.move({ pointerId: 1, clientX: 40, clientY: 0 });
    assert.notEqual(d.step(560)!.look.yawDeg, 0);
    d.seek(580, 0);
    assert.equal(d.step(600)!.t, 0);
    d.redraw();
    assert.notEqual(d.step(620), null);
  });

  it("plays the clip's own film through, without the finger's camera, and goes back", () => {
    const { d, gestures } = start();
    d.play(0, true);
    gestures.down({ pointerId: 1, clientX: 0, clientY: 0 });
    gestures.move({ pointerId: 1, clientX: 40, clientY: 0 });
    d.seek(100, 2);
    d.startClip(1000);
    let last = 0;
    let at = 1000;
    for (; !d.clipOver && at < 30_000; at += 33) {
      const m = d.step(at);
      assert.equal(m!.look, NO_LOOK);
      last = m!.t;
    }
    near(last, 3, 5e-06);
    d.endClip(at);
    assert.equal(d.clipOver, false);
    assert.equal(d.step(at + 16)!.t, 2);
  });
});
