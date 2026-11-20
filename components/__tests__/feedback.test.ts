// The testers' feedback (components/feedback/questions.ts): the email it
// makes, and what is kept on the device.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EMPTY_FEEDBACK, feedbackEmail, hasAnswers, mailtoUrl, parseSent, serializeSent } from "../feedback/questions";

const CTX = { username: "ana.pilot", seat: "A320 · First Officer", appVersion: "1.6.0", platform: "ios 26.1", date: new Date("2026-11-13T10:00:00Z") };

describe("the feedback", () => {
  it("needs an answer to be sent", () => {
    assert.equal(hasAnswers(EMPTY_FEEDBACK), false);
    assert.equal(hasAnswers({ ...EMPTY_FEEDBACK, other: "   " }), false);
    assert.equal(hasAnswers({ ...EMPTY_FEEDBACK, rating: 4 }), true);
  });

  it("makes a readable email with the tester and the version", () => {
    const { subject, body } = feedbackEmail(
      { ...EMPTY_FEEDBACK, rating: 4, improve: ["controls", "sound"], features: ["failures"], screens: " Bigger ND ", usage: "checks", recommend: "yes", contact: false },
      CTX
    );
    assert.equal(subject, "Raw Data Flight feedback: ana.pilot (1.6.0)");
    assert.match(body, /HOW USEFUL \(1-5\)\n4 \/ 5/);
    assert.match(body, /IMPROVE FIRST\n- Sidestick & levers\n- Sound & callouts/);
    assert.match(body, /ADD NEXT\n- Failures & abnormal procedures/);
    assert.match(body, /CHANGE IN THE SCREENS\nBigger ND\n/);
    assert.match(body, /HOW I USE IT\nPreparing for sim checks/);
    assert.match(body, /ANYTHING ELSE\n–/);
    assert.match(body, /Tester: ana\.pilot \(A320 · First Officer\)\nMay contact: no/);
    const url = mailtoUrl("a@b.c", subject, body);
    assert.ok(url.startsWith("mailto:a@b.c?subject=Raw%20Data%20Flight"));
    assert.ok(!url.includes("\n"));
  });

  it("carries the quiz questions flagged as possibly incorrect, when there are any", () => {
    const flag = { at: "2026-11-20T15:00:00Z", id: "pre-12", phase: "Preliminary cockpit preparation", section: "Overhead", action: "All IR MODE selectors", value: "OFF then NAV", answer: "CM1" as const, note: "CM2 in our SOP" };
    const { body } = feedbackEmail({ ...EMPTY_FEEDBACK }, CTX, [flag]);
    assert.match(
      body,
      /QUIZ QUESTIONS THAT MAY BE WRONG\n- Preliminary cockpit preparation \/ Overhead: All IR MODE selectors OFF then NAV \(the app says CM1; pre-12\)\n  "CM2 in our SOP"\n/
    );
    assert.doesNotMatch(feedbackEmail({ ...EMPTY_FEEDBACK, rating: 3 }, CTX).body, /QUIZ QUESTIONS/);
  });

  it("keeps what was sent, and reads anything else as none", () => {
    const sent = [{ at: "2026-11-13T10:00:00Z", feedback: { ...EMPTY_FEEDBACK, rating: 5 } }];
    assert.deepEqual(parseSent(serializeSent(sent)), sent);
    assert.equal(parseSent("{nope"), null);
    assert.equal(parseSent(null), null);
  });
});
