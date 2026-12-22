// The invitations' daily totals (server/ranking/invites.ts): no account,
// nothing kept but the day, the step and how many.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { INVITE_EVENTS } from "../../components/community/counts";
import { handleInvites } from "../ranking/invites";
import worker from "../worker";
import { d1Over, ISSUER, req, sqlite } from "./fixtures";

const now = new Date("2026-12-21T23:59:00Z");

describe("invitations counted", () => {
  it("adds one to the day's total for the step, without a sign-in", async () => {
    const { db } = sqlite();
    for (const event of ["opened", "opened", "flown"]) {
      const r = await handleInvites(req("POST", "/api/invites/" + event), db, now);
      assert.equal(r!.status, 200);
      assert.equal(r!.headers.get("access-control-allow-origin"), "*"); // the site is on another address
    }
    await handleInvites(req("POST", "/api/invites/opened"), db, new Date("2026-12-22T00:01:00Z"));
    assert.deepEqual((await db.all("SELECT day, event, n FROM invite_counts ORDER BY day, event")).map((r) => ({ ...r })), [
      { day: "2026-12-21", event: "flown", n: 1 },
      { day: "2026-12-21", event: "opened", n: 2 },
      { day: "2026-12-22", event: "opened", n: 1 },
    ]);
  });
  it("takes every step the app counts and no other", async () => {
    const { db } = sqlite();
    for (const event of INVITE_EVENTS) assert.equal((await handleInvites(req("POST", "/api/invites/" + event), db, now))!.status, 200, event);
    assert.equal((await handleInvites(req("POST", "/api/invites/nonsense"), db, now))!.status, 404);
    assert.equal((await handleInvites(req("GET", "/api/invites/opened"), db, now))!.status, 405);
    assert.equal((await db.all("SELECT * FROM invite_counts")).length, INVITE_EVENTS.length);
  });
  it("stops at a ceiling, so a script cannot run a day's total away", async () => {
    const { db } = sqlite();
    await db.run("INSERT INTO invite_counts(day, event, n) VALUES('2026-12-21', 'get', 100000)");
    assert.equal((await handleInvites(req("POST", "/api/invites/get"), db, now))!.status, 200);
    assert.equal((await db.first<{ n: number }>("SELECT n FROM invite_counts"))!.n, 100000);
  });
  it("leaves other addresses alone and is served by the Worker", async () => {
    const { db, raw } = sqlite();
    assert.equal(await handleInvites(req("GET", "/api/community/board"), db, now), null);
    const r = await worker.fetch(req("POST", "/api/invites/sent"), { DB: d1Over(raw), CLERK_ISSUER: ISSUER });
    assert.equal(r.status, 200);
  });
});
