// What is outside the 3D cockpit in Unity (27 Dec 2026, the user): both sides
// agree on the message, Unity's camera is renderCockpit's, and the deck's
// windows keep with the land behind them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { Euler, Matrix4, Quaternion, Vector3 } from "three";

import { type Aim, AimTrack, headCsv } from "../flightgame/cockpit/aim";

const cs = readFileSync(join(__dirname, "../../unity/Windshield/Assets/Scripts/Windshield.cs"), "utf8");
const D2R = Math.PI / 180;
const ahead: Aim = { view: "Flight", yaw: 0, pitch: -10, fov: 60 };
const near = (a: number, b: number, within: number) => assert.ok(Math.abs(a - b) <= within, `${a} is not ${b}`);

// Unity's Quaternion.Euler: about z, then x, then y, in its left-handed axes.
const unity = (x: number, y: number, z: number) => {
  const about = (axis: Vector3, deg: number) => new Quaternion().setFromAxisAngle(axis, deg * D2R);
  return about(new Vector3(0, 1, 0), y).multiply(about(new Vector3(1, 0, 0), x)).multiply(about(new Vector3(0, 0, 1), z));
};

describe("the view outside the 3D cockpit", () => {
  it("is asked for as Windshield.cs reads it", () => {
    assert.equal(headCsv({ ...ahead, yaw: 12.3456 }, 0.53), "12.346,-10.000,60.000,0.530");
    const read = cs.match(/void OnHead\(string csv\)[\s\S]*?\n {4}\}/)![0];
    assert.match(read, /headYaw = v\[0\];\s*headPitch = v\[1\];\s*headFov = .*v\[2\].*;\s*headX = v\[3\];/);
    assert.match(cs, /\\"cockpit\\":1/);
    assert.match(cs, /\\"event\\":\\"cockpit\\"/);
  });

  it("is seen by the camera the deck is drawn for", () => {
    assert.ok(cs.includes("aircraft = Quaternion.Euler(-v[4], v[3], -v[5]);"));
    assert.ok(cs.includes("aircraft * Quaternion.Euler(-headPitch, headYaw, 0f)"));
    for (const [hdg, pitch, bank, yaw, up] of [[350, 3, 0, 0, -12], [20, -2, 25, 70, 10], [181, 8, -30, -120, -40]]) {
      // Windshield3D.renderCockpit's.
      const own = new Quaternion().setFromEuler(new Euler(pitch * D2R, -hdg * D2R, -bank * D2R, "YXZ"))
        .multiply(new Quaternion().setFromEuler(new Euler(up * D2R, -yaw * D2R, 0, "YXZ")));
      const theirs = unity(-pitch, hdg, -bank).multiply(unity(-up, yaw, 0));
      // Unity looks along +z, x to the right; Three.js along -z.
      const m = new Matrix4().makeRotationFromQuaternion(own);
      const u = new Matrix4().makeRotationFromQuaternion(theirs);
      for (const v of [new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)]) {
        const a = v.clone().applyMatrix4(u);
        const b = new Vector3(v.x, v.y, -v.z).applyMatrix4(m);
        near(a.x, b.x, 1e-9);
        near(a.y, b.y, 1e-9);
        near(a.z, -b.z, 1e-9);
      }
    }
  });

  it("tells Unity only when the pilot looks elsewhere", () => {
    const track = new AimTrack();
    assert.equal(track.push(ahead, 0), true);
    assert.equal(track.push({ ...ahead }, 16), false);
    assert.equal(track.push({ ...ahead, yaw: 1 }, 32), true);
    assert.equal(track.push({ ...ahead, yaw: 1, view: "Captain" }, 48), true);
  });

  it("draws the deck as late as Unity hears of the look, and still once it is", () => {
    const track = new AimTrack();
    for (let k = 0; k < 200; k++) track.timed(40);
    near(track.lateMs, 30, 0.1);
    let t = 0;
    for (; t <= 320; t += 16) track.push({ ...ahead, yaw: t / 10 }, t); // 100° a second
    near(track.at(320).yaw, 29, 0.05);
    for (; t <= 480; t += 16) track.push({ ...ahead, yaw: 32 }, t);
    assert.equal(track.at(480).yaw, 32);
  });

  it("goes from seat to seat at once, and never waits long on a busy phone", () => {
    const track = new AimTrack();
    for (let t = 0; t < 160; t += 16) track.push(ahead, t);
    track.push({ view: "Captain", yaw: 40, pitch: 0, fov: 50 }, 160);
    assert.deepEqual(track.at(165), ahead);
    track.push({ view: "Captain", yaw: 40, pitch: 0, fov: 50 }, 176);
    assert.equal(track.at(250).view, "Captain");
    for (let k = 0; k < 200; k++) track.timed(2000);
    assert.equal(track.lateMs, 80);
  });
});
