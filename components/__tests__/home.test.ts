// Home's approach card (components/home/profileView.ts): the approach
// drawn from the side, in a box.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { homeLayout, WIDE_MAX_WIDTH } from "../home/columns";
import { drawsTabPill, TAB_BAR_ROOM, tabPillRoom } from "../tabs/pill";
import { BLOOMS, bloomSize, energyOf, LIGHTS, placeBloom, placeLight, STRETCH, travelOf, wrap } from "../home/bloomField";
import { DETENTS, detentTops, OPENS, rubberBand, snapIndex, wheelStep } from "../home/detents";
import { glideslopeFt, INTERCEPT_NM, PAD, profileFt, profileView, RANGE_NM } from "../home/profileView";
import { CHALLENGE_BRIEFING, FIRST_LANDING, homeCurrency, nextHomeRefresh, resetText, todayStatus } from "../home/today";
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

// Home's sheet (components/home/detents.ts): its three heights and where
// a drag leaves it. An iPhone 15 Pro's page: 852 pt, insets 59 and 34.
describe("Home's sheet", () => {
  const { tops, full } = detentTops(852, 59, 34);
  const [top, middle, low] = tops;

  it("rests full, in the middle or low, and opens in the middle", () => {
    assert.deepEqual(DETENTS, ["full", "middle", "low"]);
    assert.equal(DETENTS[DETENTS.indexOf(OPENS)], "middle");
    assert.equal(top, full);
    assert.equal(top, 67); // under the status bar
    assert.equal(middle, 288); // a third of the way down: the aircraft shows above it
    assert.equal(low, 852 - 218 - 34); // the greeting, the rank and the Challenge over the tab bar
  });

  it("puts the middle where the user left it on their iPhone 13 (285 pt of 844)", () => {
    const [, m] = detentTops(844, 47, 34).tops;
    assert.equal(m, 285);
  });

  it("keeps the three apart on a short page (a phone turned)", () => {
    const [f, m, l] = detentTops(390, 0, 21).tops;
    assert.ok(f < m && m < l, `${f} ${m} ${l}`);
    assert.ok(m - f >= (l - f) / 4 - 0.5 && l - m >= (l - f) / 4 - 0.5);
  });

  it("goes to the next height from a quarter of the way, unless flung back", () => {
    const up = middle - top;
    const down = low - middle;
    assert.equal(snapIndex(tops, top, top + 0.2 * up, 0), 0); // a fifth: back up
    assert.equal(snapIndex(tops, top, top + 0.3 * up, 0), 1); // over a quarter: the middle
    assert.equal(snapIndex(tops, top, top + 0.3 * up, -800), 0); // flung back up
    assert.equal(snapIndex(tops, middle, middle + 0.3 * down, 0), 2); // down to low
    assert.equal(snapIndex(tops, middle, middle + 0.2 * down, 0), 1);
    assert.equal(snapIndex(tops, middle, middle - 0.3 * up, 0), 0); // up to full
    assert.equal(snapIndex(tops, low, low - 0.3 * down, 0), 1); // up from low
    assert.equal(snapIndex(tops, low, low - 0.1 * down, 0), 2);
  });

  it("follows a fling: a short quick flick is enough", () => {
    assert.equal(snapIndex(tops, top, top + 40, 1500), 1);
    assert.equal(snapIndex(tops, middle, middle + 40, 1500), 2);
    assert.equal(snapIndex(tops, middle, middle - 40, -1500), 0);
    assert.equal(snapIndex(tops, low, low - 40, -1500), 1);
  });

  it("carries a fling at most one height past where it is let go", () => {
    assert.equal(snapIndex(tops, top, top + 40, 6000), 1); // from full: the middle, not low
    assert.equal(snapIndex(tops, low, low - 40, -6000), 1);
    assert.equal(snapIndex(tops, top, middle + 10, 1500), 2); // dragged to the middle, flung on: low
    assert.equal(snapIndex(tops, top, low - 10, 0), 2); // dragged all the way: where it is
  });

  it("goes a height at a time with the web's wheel, and down from full only from the content's top", () => {
    assert.equal(wheelStep(1, 3, 100, true), 0);
    assert.equal(wheelStep(0, 3, 100, true), 0); // full: the content scrolls
    assert.equal(wheelStep(0, 3, -100, false), 0); // scrolling back up
    assert.equal(wheelStep(0, 3, -100, true), 1);
    assert.equal(wheelStep(1, 3, -100, false), 2);
    assert.equal(wheelStep(2, 3, -100, true), 2);
    assert.equal(wheelStep(1, 3, 1, true), 1); // a touch of the pad
  });

  it("follows a drag less and less past either end", () => {
    assert.equal(rubberBand(300, top, low), 300);
    assert.ok(rubberBand(top - 100, top, low) > top - 100 && rubberBand(top - 100, top, low) < top);
    assert.ok(rubberBand(low + 100, top, low) < low + 100 && rubberBand(low + 100, top, low) > low);
  });
});

// Home on an iPad (components/home/columns.ts; 8 Dec 2026, the user, on a
// screenshot of Home on an iPad): the Challenge and the approach side by
// side, the cards above the tab bar; every phone as it was.
// The colour blooms behind Home (components/home/bloomField.ts; 23 Dec 2026, the
// user): they answer the sheet's and the content's travel.
describe("Home's blooms", () => {
  const pages: [string, number, number][] = [
    ["iPhone SE", 375, 667],
    ["iPhone 15 Pro", 393, 852],
    ["iPhone turned", 844, 390],
    ["iPad Pro 13", 1032, 1376],
  ];

  it("stand where they are drawn as Home opens", () => {
    for (const b of BLOOMS.filter((b) => b.y <= 1)) {
      const p = placeBloom(b, 0, 0, 393, 852);
      assert.ok(Math.abs(p.x - b.x * 393) < 1e-6 && Math.abs(p.y - b.y * 852) < 1e-6, b.hue);
      assert.equal(p.opacity, b.alpha);
      assert.equal(p.scaleY, 1);
    }
  });

  it("make one travel of the sheet's rise and the content's scroll", () => {
    assert.equal(travelOf(-1, 0, 288), 0); // before the page is measured
    assert.equal(travelOf(288, 0, 288), 0);
    assert.equal(travelOf(600, 0, 288), -312); // lowered
    assert.equal(travelOf(67, 0, 288), 221); // full
    assert.equal(travelOf(67, 500, 288), 721); // and scrolled
  });

  it("go the content's way, slower than it", () => {
    for (const b of BLOOMS) {
      const a = placeBloom(b, 0, 0, 393, 852).y;
      const c = placeBloom(b, 10, 0, 393, 852).y;
      assert.ok(c < a && a - c < 10, b.hue);
    }
  });

  for (const [name, w, h] of pages) {
    it(`come round only out of sight, small on a page mostly black: ${name}`, () => {
      for (const lag of [0, 0.2 * h, h, -h]) {
        const before = BLOOMS.map((b) => placeBloom(b, -h, lag, w, h));
        for (let t = -h; t < 3000; t += 4) { // beyond Home's last card
          let lit = 0; // of the page, each bloom's bright half
          BLOOMS.forEach((b, i) => {
            const p = placeBloom(b, t, lag, w, h);
            const half = (bloomSize(b, w, h) / 2) * p.scaleY;
            if (Math.abs(p.y - before[i].y) > h / 2) {
              for (const y of [p.y, before[i].y]) assert.ok(y + half <= 3 || y - half >= h - 3, `${b.hue} jumps in sight at ${t}`);
            }
            if (p.y > -half / 2 && p.y < h + half / 2) lit += (Math.PI * (bloomSize(b, w, h) / 4) ** 2 * p.scaleX * p.scaleY) / (w * h);
            assert.ok(p.opacity > 0 && p.opacity <= 1);
            before[i] = p;
          });
assert.ok(lit <= 0.35, `${lit} of the page lit at ${t}`);
          if (lag === 0) assert.ok(lit <= 0.25, `${lit} of the page lit at rest, at ${t}`);
        }
      }
    });
  }

  it("stretch and brighten with a flick, either way, and never past their most", () => {
    assert.equal(energyOf(0, 852), 0);
    assert.equal(energyOf(-5000, 852), 1);
    const b = BLOOMS[0];
    const rest = placeBloom(b, 0, 0, 393, 852);
    for (const lag of [200, -200, 9000]) {
      const p = placeBloom(b, 0, lag, 393, 852);
      assert.ok(p.scaleY > rest.scaleY && p.scaleY <= 1 + STRETCH && p.opacity > rest.opacity);
    }
  });

  it("strew the lights over the page, streaks in a flick, dots at rest", () => {
    for (const l of LIGHTS) {
      assert.ok(l.x >= 0 && l.x < 1);
      assert.equal(placeLight(l, 0, 0, 393, 852).scaleY, 1);
      assert.ok(placeLight(l, 0, 852, 393, 852).scaleY > 5);
    }
    for (const half of [0, 0.5]) assert.ok(LIGHTS.filter((l) => l.x >= half && l.x < half + 0.5).length >= 8);
  });

  it("bring a place round into the page and its margins", () => {
    assert.equal(wrap(10, 100, 20), 10);
    assert.equal(wrap(-30, 100, 20), 110);
    assert.equal(wrap(120, 100, 20), -20);
  });
});

describe("Home on an iPad", () => {
  it("puts the Challenge and the approach side by side on an iPad, upright or turned", () => {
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

describe("Home's Today row and progress line (today.ts)", () => {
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

  it("asks for today's flight while the run is still open", () => {
    assert.equal(homeCurrency({ days: 0, today: false }), "Fly today");
    assert.equal(homeCurrency({ days: 1, today: true }), "1 day");
    assert.equal(homeCurrency({ days: 5, today: false }), "5 days · fly today");
  });

  it("briefs the Challenge in the user's own words", () => {
    assert.deepEqual(CHALLENGE_BRIEFING, { approach: "ILS Z RWY 35", checklist: "Landing checklist complete", clearance: "Cleared to land" });
  });

  it("promises a new pilot a short first landing", () => {
    assert.match(FIRST_LANDING, /35 seconds/);
  });
});
