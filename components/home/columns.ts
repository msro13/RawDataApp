// Home on an iPad (8 Dec 2026, the user, on a screenshot of Home on an
// iPad): the Challenge and the approach side by side, each a card of its
// own height, the Challenge's Fly Now and Ranking only as wide as its card.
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
// The sheet's content with two columns: an iPad Pro 13" upright, its sheet
// inset, is about this wide (one column keeps SHEET_CONTENT.maxWidth, 720).
export const WIDE_MAX_WIDTH = 960;

export type HomeLayout = {
  columns: 1 | 2;
  maxWidth?: number; // the content's, when it differs from one column's
};

const PHONE: HomeLayout = { columns: 1 };

// `ipadPreview`: `ipad=1` on Home's web address lays a large browser window
// out as an iPad's (as on the game's); the web is a phone's otherwise.
export function homeLayout(platform: string, width: number, height: number, ipadPreview = false): HomeLayout {
  // An Android tablet too (15 Dec 2026, the user: Android as the iPhone
  // and iPad): 600 dp both ways is Android's own tablet line.
  const tablet = platform === "ios" || platform === "android" || (platform === "web" && ipadPreview);
  if (!tablet || Math.min(width, height) < TABLET_MIN) return PHONE;
  if (width < TWO_COLUMNS_MIN) return PHONE;
  return { columns: 2, maxWidth: WIDE_MAX_WIDTH };
}
