// The controller drawn on the Game controller page
// (components/flightgame/controls/pad): what its labels say, what moves,
// and that no label or line runs over another. Every button and stick has a
// part of the model (pad.data.ts) to move.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ACTIONS, assignAxis, assignButton, NO_SETUP, type Pad } from "../flightgame/controls/joystick";
import { PAD_PARTS } from "../flightgame/controls/pad/pad.data";
import { AT_REST, dragged, ease, fitted, homeOf, inUse, isTurned, lineHeight, lineStart, padLabels, type PadLabel, padLayout, padLive, type Placed, shownPad, STICK_PIVOT, travelOf, turnToward, VIEW_TILT, wordLines, wordsWidth } from "../flightgame/controls/pad/padModel";

const pad = (id: string, over: Partial<Pad> = {}): Pad => ({ id, standard: true, axes: [0, 0, 0, 0], buttons: Array<boolean>(18).fill(false), ...over });
const PS5 = pad("DualSense");
const labelsOf = (own = NO_SETUP, p = PS5) => {
  const shown = shownPad(own, [p])!;
  return padLabels(shown.setup, shown.pad);
};
const said = (labels: PadLabel[]) => Object.fromEntries(labels.map((l) => [l.key, l.text]));

describe("what each control does", () => {
  it("names the standard setup", () => {
    assert.deepEqual(said(labelsOf()), {
      "Left stick": "Pitch and roll", "Right stick": "Rudder", "×": "AP disconnect", "○": "Brakes", "□": "Speedbrake", "△": "Landing gear",
      R1: "Max reverse", L2: "Thrust down", R2: "Thrust up", "↑": "Flaps in", "↓": "Flaps out",
    });
  });
  it("an Xbox controller's by its own letters", () => {
    const s = said(labelsOf(NO_SETUP, pad("Xbox Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)")));
    assert.equal(s.A, "AP disconnect");
    assert.equal(s.RT, "Thrust up");
  });
  it("follows the pilot's own", () => {
    let own = assignButton(NO_SETUP, "gear", { pad: "DualSense", index: 4 });
    own = assignButton(own, "arm", { pad: "DualSense", index: 11 });
    own = assignAxis(own, "thrust", { pad: "DualSense", index: 3, flip: true });
    const labels = labelsOf(own);
    const s = said(labels);
    assert.equal(s.L1, "Landing gear");
    assert.equal(s["△"], undefined, "it does nothing now");
    assert.equal(s["Right stick"], "Rudder, thrust");
    assert.equal(labels.find((l) => l.part === "right")!.press, "Arm spoilers");
  });
});

describe("which controller is drawn", () => {
  it("one at rest while none is connected, with the pilot's own setup of theirs", () => {
    const none = shownPad(NO_SETUP, [])!;
    assert.equal(none.live, false);
    assert.equal(said(padLabels(none.setup, none.pad))["×"], "AP disconnect");
    const xbox = "Xbox Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)";
    const theirs = shownPad(assignButton(NO_SETUP, "gear", { pad: xbox, index: 4 }), [])!;
    assert.equal(said(padLabels(theirs.setup, theirs.pad)).LB, "Landing gear");
  });
  it("the one in use of two, and never a joystick", () => {
    const two = [PS5, pad("DualSense (2)", { buttons: PS5.buttons.map((_, i) => i === 3) })];
    assert.equal(shownPad(NO_SETUP, two)!.pad.id, "DualSense (2)");
    assert.equal(shownPad(NO_SETUP, [{ ...PS5, id: "T.16000M", standard: false }]), null);
  });
});

describe("what moves", () => {
  it("every button and both sticks have a part of the model, all in it", () => {
    const names = Object.keys(PAD_PARTS);
    for (let i = 0; i < 18; i++) if (i !== 10 && i !== 11) assert.ok(names.includes(`b${i}`), `button ${i}`);
    for (const side of ["left", "right"] as const) {
      assert.ok(names.includes(side));
      assert.equal(Math.sign(STICK_PIVOT[side][0]), side === "left" ? -1 : 1);
    }
    for (const [name, { p, i }] of Object.entries(PAD_PARTS)) {
      const at = Buffer.from(p, "base64"), index = Buffer.from(i, "base64");
      for (let k = 0; k < index.length; k += 2) assert.ok(index.readUInt16LE(k) < at.length / 6, name);
    }
  });
  it("each button moves when pressed", () => {
    for (let i = 0; i < 18; i++) {
      const { by, turn = 0 } = travelOf(i);
      assert.ok(turn !== 0 || by.some((v) => v !== 0), `button ${i}`);
    }
  });
  it("reads the sticks without their play, and their press as theirs", () => {
    const live = padLive({ ...PS5, axes: [0.03, -0.5, 1.4, -0.02], buttons: PS5.buttons.map((_, i) => i === 10 || i === 7) });
    assert.deepEqual(live, { sticks: [0, -0.5, 1, 0], pressed: [7, 10] });
    assert.ok(inUse(live, "left") && inUse(live, "right") && inUse(live, 7) && !inUse(live, 6));
    assert.ok(!inUse(padLive(PS5), "left"));
  });
  it("a quick tap shows at once, and all of it settles", () => {
    assert.ok(ease(0, 1, 16) > 0.6);
    let at = 1;
    for (let i = 0; i < 60; i++) at = ease(at, 0, 16);
    assert.equal(at, 0);
  });
});

function box(l: Placed, font: number) {
  const w = wordsWidth(l, font);
  const left = l.align === "left" ? l.x : l.align === "right" ? l.x - w : l.x - w / 2;
  return { left, right: left + w, top: l.y - font * 0.6, bottom: l.y + font * 0.6 + (wordLines(l).length - 1) * lineHeight(font) };
}
type P = [number, number];
const side = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = (a: P, b: P, c: P, d: P) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const segments = (line: P[]) => line.slice(1).map((p, i) => [line[i], p] as const);

describe("the labels", () => {
  let own = assignAxis(NO_SETUP, "thrust", { pad: "DualSense", index: 3, flip: true });
  own = assignButton(assignButton(own, "arm", { pad: "DualSense", index: 11 }), "gear", { pad: "DualSense", index: 10 });
  const sets: [string, PadLabel[]][] = [
    ["thrust on a stick, and both pressed", labelsOf(own)],
    ["the standard setup", labelsOf()],
    // Every button at once: more than there are things to do.
    ["every control", Array.from({ length: 18 }, (_, i) => i).filter((i) => i !== 10 && i !== 11).map((part): PadLabel => ({ part, key: "L1", text: "Brakes" }))],
    // The longest words on the two that stand closest.
    ["long words", [6, 7, 15, 2].map((part): PadLabel => ({ part, key: "L2", text: "AP disconnect" }))],
  ];
  const clear = (labels: PadLabel[], width: number, setup: string) => {
    const { labels: placed, height, font } = padLayout(width, labels);
    assert.equal(placed.length, labels.length);
    const boxes = placed.map((l) => box(l, font));
    boxes.forEach((b, i) => {
      const who = `${setup}, ${width} px: ${placed[i].text} (${placed[i].part})`;
      assert.ok(b.left >= -1 && b.right <= width + 1 && b.top >= 0 && b.bottom <= height, `${who} is on the page`);
      boxes.slice(i + 1).forEach((o, j) =>
        assert.ok(b.right <= o.left || o.right <= b.left || b.bottom <= o.top || o.bottom <= b.top, `${who} and ${placed[i + 1 + j].part}`));
      placed.forEach((o, j) => {
        if (i === j) return;
        for (const [p, q] of segments(o.line)) {
          for (const [r, s] of segments(placed[i].line)) assert.ok(!cross(p, q, r, s), `the lines of ${who} and ${o.part}`);
          const corners: [P, P][] = [[[b.left, b.top], [b.right, b.bottom]], [[b.left, b.bottom], [b.right, b.top]]];
          for (const [r, s] of corners) assert.ok(!cross(p, q, r, s), `the line of ${o.part} over ${who}`);
        }
      });
    });
  };
  for (const [name, labels] of sets)
    it(`${name}: nothing over anything else`, () => { for (const width of [335, 350, 680]) clear(labels, width, name); });
  it("any one control given to any one button", () => {
    for (const action of ACTIONS)
      for (let index = 0; index < 18; index++)
        for (const width of [335, 353, 680]) clear(labelsOf(assignButton(NO_SETUP, action, { pad: "DualSense", index })), width, `${action} on ${index}`);
  });
});

describe("turned by a finger", () => {
  const layout = padLayout(350, labelsOf());
  const { scale } = layout;
  it("as the page opens, every line starts on its control", () => {
    for (const { part, line } of layout.labels) {
      const { x, y, shown } = lineStart(layout, part, AT_REST);
      assert.ok(Math.hypot(x - line[0][0], y - line[0][1]) < 1e-6 && shown === 1, `${part}`);
    }
  });
  it("goes with the finger, across and down", () => {
    const [was, across, down] = [AT_REST, dragged(AT_REST, 20, 0, scale), dragged(AT_REST, 0, 20, scale)].map((t) => lineStart(layout, 17, t));
    assert.ok(across.x > was.x + 5, "to the right");
    assert.ok(down.y > was.y + 5, "down");
  });
  it("round the back, a control's line goes, and a full turn brings it back", () => {
    assert.equal(lineStart(layout, 0, { yaw: Math.PI, pitch: 0 }).shown, 0);
    const round = lineStart(layout, 0, { yaw: 2 * Math.PI, pitch: 0 });
    const was = lineStart(layout, 0, AT_REST);
    assert.ok(Math.hypot(round.x - was.x, round.y - was.y) < 1e-6);
  });
  it("tilts so far and no further", () => {
    assert.equal(dragged(AT_REST, 0, 1e5, scale).pitch, dragged(AT_REST, 0, 2e5, scale).pitch);
    assert.equal(dragged(AT_REST, 0, -1e5, scale).pitch, dragged(AT_REST, 0, -2e5, scale).pitch);
  });
  it("stays within the page however it is turned", () => {
    const { p } = PAD_PARTS.body;
    const all = [p, PAD_PARTS.plates.p].flatMap((part) => {
      const raw = Buffer.from(part, "base64");
      return Array.from({ length: raw.length / 6 }, (_, i) => [0, 2, 4].map((o) => raw.readInt16LE(i * 6 + o) / 100));
    });
    assert.ok(fitted(AT_REST) > 0.99);
    for (let yaw = 0; yaw < 6.3; yaw += 0.1) {
      const near = ([, y, z]: number[]) => (y - 16) * Math.cos(VIEW_TILT) - z * Math.sin(VIEW_TILT);
      const most = Math.max(...all.map((v) => Math.abs(v[0] * Math.cos(yaw) + near(v) * Math.sin(yaw))));
      assert.ok(most * fitted({ yaw, pitch: 0.3 }) < 69.6, `${yaw.toFixed(1)}: ${most * fitted({ yaw, pitch: 0.3 })} mm`);
    }
  });
  it("turns back the short way", () => {
    assert.deepEqual(homeOf({ yaw: 6, pitch: 0.4 }), { yaw: 2 * Math.PI, pitch: 0 });
    assert.ok(isTurned({ yaw: Math.PI, pitch: 0 }) && !isTurned(homeOf({ yaw: 6, pitch: 0.4 })));
  });
  it("gets where the finger has it, and stops there", () => {
    const to = { yaw: 1, pitch: -0.5 };
    for (const held of [true, false]) {
      let at = AT_REST;
      for (let i = 0; i < 90; i++) at = turnToward(at, to, held, 16);
      assert.equal(at, to);
    }
  });
});
