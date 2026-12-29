// Home on an iPad (8 Dec 2026, the user, on a screenshot of Home on an
// iPad): its cards side by side; since 29 Dec 2026 what to continue beside
// the ranking, under the page's head.
// The cards ending above the tab bar (the same day) went with the system's
// flat bar: since 9 Dec 2026 an iPad floats the app's pill over them as an
// iPhone floats its glass bar (components/tabs).
// Pure (no React Native), so the tests can run it.

// An iPad's window: at least this both ways (the game's TABLET_MIN, in
// FlightGameScreen.tsx). An iPhone turned is under it, so iPhones keep one
// column.
export const TABLET_MIN = 600;
// Two columns from this window width: an iPad mini upright (744 pt) has
// them; an iPad's window in Split View or Slide Over keeps one column.
export const TWO_COLUMNS_MIN = 700;
// The content with two columns: an iPad Pro 13" upright is about this wide
// (one column keeps the page's own, 720: components/tester/Sheet.tsx).
export const WIDE_MAX_WIDTH = 960;

export type HomeLayout = {
  columns: 1 | 2;
  maxWidth?: number; // the content's, when it differs from one column's
};

const PHONE: HomeLayout = { columns: 1 };

// `ipadPreview`: `ipad=1` on Home's web address lays a large browser window
// out as an iPad's (as on the game's); the web is a phone's otherwise.
export function homeLayout(platform: string, width: number, height: number, ipadPreview = false): HomeLayout {
  const ios = platform === "ios" || (platform === "web" && ipadPreview);
  if (!ios || Math.min(width, height) < TABLET_MIN) return PHONE;
  if (width < TWO_COLUMNS_MIN) return PHONE;
  return { columns: 2, maxWidth: WIDE_MAX_WIDTH };
}

// The page's head, the aircraft and the Challenge (HomeHero.tsx): about two
// thirds of the page, so that what comes under it shows as Home opens; on a
// short page its words and an aircraft no less than a small phone's.
const HERO_MIN = 400; // under the status bar
const HERO_MAX = 640;
export function heroHeight(width: number, height: number, top: number): number {
  const wide = width >= TWO_COLUMNS_MIN;
  return Math.round(Math.min(HERO_MAX, Math.max(HERO_MIN + top, height * (wide ? 0.54 : 0.7))));
}
