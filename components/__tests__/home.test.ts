// Home's approach card (components/home/profileView.ts): the approach
// drawn from the side, in a box.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { heroHeight, homeLayout, WIDE_MAX_WIDTH } from "../home/columns";
import { drawsTabPill, TAB_BAR_ROOM, tabPillRoom } from "../tabs/pill";
import { glideslopeFt, INTERCEPT_NM, PAD, profileFt, profileView, RANGE_NM } from "../home/profileView";
import { CHALLENGE_BRIEFING, dailyLine, FIRST_LANDING, nextHomeRefresh, resetText, todayStatus } from "../home/today";
import { gameStartPlan } from "../../sim/headless/scenarios";

const W = 353;
const H = 162;

describe("Home's approach profile", () => {
  it("meets the glideslope at 3,000 ft (2,995 ft over Malé's threshold) a little over 9 NM out", () => {
    assert.ok(INTERCEPT_NM > 9.1 && INTERCEPT_NM < 9.4, `${INTERCEPT_NM} NM`);
    assert.ok(Math.abs(glideslopeFt(INTERCEPT_NM) - 2995) < 1);
    assert.ok(Math.abs(profileFt(15) - 2995) < 1);
    assert.ok(profileFt(2) < 700);
  });

  it("flies level to the glideslope, then down to the threshold", () => {
    const v = profileView({ dist: 6, angle: 60, ceilingFt: null }, W, H);
    assert.equal(v.path.length, 3);
    assert.equal(v.path[0].y, v.path[1].y);
    assert.ok(v.path[0].x < v.path[1].x && v.path[1].x < v.path[2].x);
    assert.equal(v.path[2].x, v.thresholdX);
    assert.ok(v.path[2].y < v.groundY); // the threshold crossing height
    assert.deepEqual(v.aircraft, v.path[0]);
    assert.equal(v.cloudY, null);
  });

  it("spans 8 NM, 4 NM to the middle, so a 2 NM final takes a quarter of it (8 Dec 2026, the user)", () => {
    const v = profileView({ dist: 2, ceilingFt: null }, W, H);
    const w = W - PAD.left - PAD.right;
    assert.deepEqual(v.ticks.map((t) => t.nm), [2, 4, 6, 8]);
    assert.ok(Math.abs(v.ticks[1].x - (PAD.left + w / 2)) < 1e-9);
    assert.ok(Math.abs(v.thresholdX - v.aircraft.x - w / 4) < 1e-9);
  });

  it("starts an approach from beyond 8 NM at the picture's edge, on the glideslope", () => {
    const v = profileView({ dist: 15, ceilingFt: null }, W, H);
    assert.equal(v.aircraft.x, PAD.left);
    assert.equal(v.path.length, 2);
    assert.ok(Math.abs(v.aircraft.y - (PAD.top + (H - PAD.top - PAD.bottom) * (1 - profileFt(8) / 3500))) < 1e-9);
  });

  it("draws the altitude lines every 1,000 ft, the 3,000 ft one at or over the start", () => {
    const v = profileView({ dist: 12, ceilingFt: null }, W, H);
    assert.deepEqual(v.levels.map((l) => l.ft), [1000, 2000, 3000]);
    const ys = v.levels.map((l) => l.y);
    assert.ok(ys[0] < v.groundY && ys[0] > ys[1] && ys[1] > ys[2] && ys[2] >= PAD.top);
    assert.ok(Math.abs(ys[1] - ys[0] - (ys[2] - ys[1])) < 1e-9); // evenly spaced
    assert.ok(ys[2] <= v.path[0].y); // 8 NM out on the glideslope is under 3,000 ft
    assert.ok(ys[2] - 16 > 30); // its label clears the header's line
  });

  it("starts on the glideslope close in", () => {
    const v = profileView({ dist: 4, ceilingFt: 200 }, W, H);
    assert.equal(v.path.length, 2);
    assert.ok(v.path[0].y > PAD.top && v.path[0].y < v.groundY);
    assert.ok(v.cloudY !== null && v.cloudY < v.groundY && v.cloudY > v.path[0].y); // the aircraft is in the cloud
  });

  it("joining at an angle: level from the start, lower, to the glideslope where the game meets it", () => {
    // 5 NM, 20°: it joins the localizer at 3.1 NM and meets the glideslope
    // 10 s later, at 2.7 NM, so it starts at about 900 ft.
    const v = profileView({ dist: 5, angle: 20, ceilingFt: null }, W, H);
    const straight = profileView({ dist: 5, ceilingFt: null }, W, H);
    assert.equal(v.path.length, 3);
    assert.equal(v.path[0].x, straight.path[0].x); // the same distance out
    assert.equal(v.path[0].y, v.path[1].y); // level
    assert.ok(v.path[0].y > straight.path[0].y); // lower than on the glideslope
    assert.equal(straight.path.length, 2);
    const plan = gameStartPlan({ distNm: 5, angleDeg: 20, side: "R" });
    const x = (nm: number) => PAD.left + (W - PAD.left - PAD.right) * (1 - nm / RANGE_NM);
    assert.ok(Math.abs(v.path[1].x - x(plan.captureNm)) < 1e-6, "where the game meets the glideslope");
    assert.ok(plan.captureNm < plan.joinNm);
  });

  it("keeps everything in the box at the sliders' ends", () => {
    for (const dist of [2, 15]) {
      for (const [ceilingFt, angle] of [[100, 0], [3000, 90], [null, 30]] as const) {
        const v = profileView({ dist, angle, ceilingFt }, W, H);
        for (const p of v.path) {
          assert.ok(p.x >= PAD.left && p.x <= W - PAD.right, `x at ${dist} NM`);
          assert.ok(p.y >= PAD.top && p.y <= H - PAD.bottom, `y at ${dist} NM`);
        }
        if (v.cloudY !== null) assert.ok(v.cloudY >= PAD.top && v.cloudY <= v.groundY);
      }
    }
  });
});

// Home on an iPad (components/home/columns.ts; 8 Dec 2026, the user, on a
// screenshot of Home on an iPad): its cards side by side; every phone as it
// was.
describe("Home on an iPad", () => {
  it("puts the cards side by side on an iPad, upright or turned", () => {
    for (const [w, h] of [
      [1024, 1366], // iPad Pro 13", the user's screenshot
      [1366, 1024],
      [834, 1194], // iPad Pro 11"
      [744, 1133], // iPad mini
    ]) {
      const l = homeLayout("ios", w, h);
      assert.equal(l.columns, 2, `${w}×${h}`);
      assert.equal(l.maxWidth, WIDE_MAX_WIDTH);
    }
  });

  it("keeps every iPhone as it was, upright or turned", () => {
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [440, 956], // the largest
      [956, 440],
    ]) {
      assert.deepEqual(homeLayout("ios", w, h), { columns: 1 }, `${w}×${h}`);
    }
  });

  it("keeps one column in a narrow iPad window", () => {
    assert.deepEqual(homeLayout("ios", 678, 1024), { columns: 1 }); // Split View, half
    assert.deepEqual(homeLayout("ios", 375, 1366), { columns: 1 }); // a third: a phone's
  });

  it("leaves Android and the web as they were, unless the web asks for the iPad's (ipad=1)", () => {
    assert.equal(homeLayout("android", 1280, 800).columns, 1);
    assert.equal(homeLayout("web", 1440, 900).columns, 1);
    assert.equal(homeLayout("web", 1024, 1366, true).columns, 2);
  });
});

// The page's head (29 Dec 2026): the aircraft and the Challenge first, and
// what comes under them in sight as Home opens.
describe("Home's head", () => {
  it("leaves the next section's title in sight over the tab bar, on every iPhone", () => {
    for (const [w, h, top] of [[375, 667, 20], [390, 844, 47], [393, 852, 59], [440, 956, 62]]) {
      const head = heroHeight(w, h, top);
      assert.ok(head >= 400 + top || head === 640, `${head} pt on ${w}×${h}`);
      assert.ok(head + 40 <= h - TAB_BAR_ROOM, `${head} pt on ${w}×${h}`);
    }
  });

  it("takes about half of an iPad", () => {
    assert.ok(heroHeight(834, 1194, 24) <= 0.55 * 1194);
    assert.ok(heroHeight(1366, 1024, 24) <= 0.55 * 1024);
  });
});

// The tab bar on an iPad (components/tabs; 9 Dec 2026, the user, on a
// screenshot of Home on an iPad on iPadOS 16: "like it shows up on an
// iPhone"): the app's floating pill, as on the web; an iPhone and Android
// keep the system's bar.
describe("The floating tab bar", () => {
  it("is drawn by the app on an iPad and the web only", () => {
    assert.equal(drawsTabPill("ios", true), true);
    assert.equal(drawsTabPill("web", false), true);
    assert.equal(drawsTabPill("ios", false), false);
    assert.equal(drawsTabPill("android", false), false);
  });

  it("takes the web's 86 pt at the foot, more over a home indicator's inset", () => {
    assert.equal(tabPillRoom(0), 86); // an iPad with a home button, the web
    assert.equal(tabPillRoom(20), 86); // an iPad with Face ID: the pill over the indicator, as on an iPhone
    assert.equal(tabPillRoom(34), 100);
  });

  it("leaves the pages' room under their last card", () => {
    for (const inset of [0, 20]) assert.ok(tabPillRoom(inset) + 12 <= inset + TAB_BAR_ROOM, `${inset}`);
  });
});

describe("Home's words (today.ts)", () => {
  it("says the time to the next Daily Challenge in hours, then minutes", () => {
    assert.equal(resetText(6.5 * 3_600_000), "6 h");
    assert.equal(resetText(40 * 60_000 + 5_000), "40 min");
    assert.equal(resetText(20_000), "under a minute");
  });

  it("refreshes the countdown and changes days on both sides of UTC midnight", () => {
    assert.equal(nextHomeRefresh(new Date("2026-12-26T23:59:58.000Z")), 2000);
    assert.equal(nextHomeRefresh(new Date("2026-12-27T00:00:00.000Z")), 100);
    assert.equal(nextHomeRefresh(new Date("2026-12-27T23:46:50.000Z")), 10100);
    assert.equal(nextHomeRefresh(new Date(2026, 11, 26, 23, 59, 59)), 1000);
  });

  it("puts the place on today's board first, then the day's best, then not flown", () => {
    assert.equal(todayStatus({ place: { position: 12, total: 48 }, bestG: 1.12 }), "12th of 48 today");
    assert.equal(todayStatus({ place: null, bestG: 1.124 }), "Your best today 1.12 g");
    assert.equal(todayStatus({ place: null, bestG: null }), "Not flown today");
  });

  it("asks for today's flight only while it would keep a run going", () => {
    assert.equal(dailyLine("Not flown today", { days: 0, today: false }, "6 h"), "Not flown today · ends in 6 h");
    assert.equal(dailyLine("Not flown today", { days: 1, today: false }, "6 h"), "Not flown today · ends in 6 h");
    assert.equal(dailyLine("Not flown today", { days: 5, today: false }, "6 h"), "Fly today to keep your 5-day run");
    assert.equal(dailyLine("12th of 48 today", { days: 5, today: true }, "6 h"), "12th of 48 today · ends in 6 h");
  });

  it("briefs the Challenge in the user's own words", () => {
    assert.deepEqual(CHALLENGE_BRIEFING, { approach: "ILS Z RWY 35", checklist: "Landing checklist complete", clearance: "Cleared to land" });
  });

  it("promises a new pilot a short first landing", () => {
    assert.match(FIRST_LANDING, /35 seconds/);
  });
});
