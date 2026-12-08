// Home on an iPad (8 Dec 2026, the user, on a screenshot of Home on an
// iPad): the Challenge and the approach side by side, each a card of its
// own height, the Challenge's Fly Now and Ranking only as wide as its card,
// and the cards ending above the tab bar rather than running under it.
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
  // On an iPad the cards stop above the tab bar, so the bar shows on the
  // sheet's own dark background (the screenshot: its tabs over the
  // approach's chart, unreadable).
  clearTabBar: boolean;
  maxWidth?: number; // the content's, when it differs from one column's
};

const PHONE: HomeLayout = { columns: 1, clearTabBar: false };

// `ipadPreview`: `ipad=1` on Home's web address lays a large browser window
// out as an iPad's (as on the game's); the web is a phone's otherwise.
export function homeLayout(platform: string, width: number, height: number, ipadPreview = false): HomeLayout {
  const ios = platform === "ios" || (platform === "web" && ipadPreview);
  if (!ios || Math.min(width, height) < TABLET_MIN) return PHONE;
  if (width < TWO_COLUMNS_MIN) return { columns: 1, clearTabBar: true };
  return { columns: 2, clearTabBar: true, maxWidth: WIDE_MAX_WIDTH };
}
