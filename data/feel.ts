// The Challenge's feel, its numbers in one place (13 Dec 2026, the plan's
// "Fun and progression" row: tuning in data, not in the screens, after the
// game-developer skill). Read by components/flightgame/feel.ts.

// Stars are out of five everywhere: a landing's, a Career level's.
export const MAX_STARS = 5;
export type StarScores = readonly [number, number, number, number, number];

export type CrowdSound = "cheering_for_the_best" | "cheers" | "boo" | "hard" | "scream";

export const FEEL = {
  // The windshield's jolt as the main wheels touch: the eye drops with the
  // gear's stroke and bounces back, a damped swing of the eye height (ft),
  // larger the harder the touchdown. The PFD is not moved: only the view.
  jolt: {
    ftPer100Fpm: 0.09, // 200 fpm: 0.18 ft; 600 fpm: 0.54 ft
    minFt: 0.04,
    maxFt: 0.9,
    hz: 6,
    tauS: 0.14,
    lastS: 0.7, // nothing after this
  },
  // The touchdown's word by its load factor, the ranking's figure, softest
  // first (sim/aircraft/gear.ts: 200 fpm peaks near 1.3 g, 360 fpm 1.7 g,
  // 600 fpm about 2.5 g; Airbus's hard-landing inspection near 2.6 g).
  words: [
    { maxG: 1.1, word: "Greaser" },
    { maxG: 1.3, word: "Soft" },
    { maxG: 1.6, word: "Positive" },
    { maxG: 2.0, word: "Firm" },
    { maxG: Infinity, word: "Hard landing" },
  ],
  // The report's stars, the scores for one to five (27 Dec 2026, the user:
  // "there should be a total of 5 stars"; 40, 75 and 90 for three before, so
  // that no landing already flown has fewer than it had).
  stars: [40, 60, 75, 85, 95] as StarScores,
  // The cabin's reaction by the touchdown's word, the landing's load (15 Dec
  // 2026, the user: "Depending on the landing load I need a different
  // sounds"): their recordings, shaped by scripts/sound/crowd.py into
  // assets/sound/crowd_<sound>.wav; a Positive touchdown hears nothing.
  crowd: {
    Greaser: "cheering_for_the_best",
    Soft: "cheers",
    Positive: null,
    Firm: "boo",
    "Hard landing": "hard",
    Bounced: "boo",
    "Tail strike": "boo", // however soft (28 Dec 2026)
    Crash: "scream",
  } as Record<string, CrowdSound | null>,
  // The report's celebration by the landing (15 Dec 2026, the user: "no
  // confetti on a hard landing, different animations for different
  // landings"; components/flightgame/landing/celebration.ts): how many
  // pieces of confetti a Butter bursts out, how many fall for a Smooth
  // landing's new best or award, and the glints round the figure.
  celebration: {
    burst: 46,
    rain: 22,
    glints: { butter: 12, smooth: 8, firm: 5 },
  },
} as const;
