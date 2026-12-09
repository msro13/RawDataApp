// The floating tab bar's measures (FloatingTabs.tsx), and the room it takes
// at the page's foot. Pure (no React Native), so the tests can run it.
export const TAB_PILL = {
  gap: 20, // from the screen's foot, or the home indicator's inset if more
  padding: 5,
  tabHeight: 54,
  radius: 34,
  maxWidth: 480,
} as const;

// The room the pages leave under their last card (Sheet.tsx, Home's
// sheet), over the safe area's foot: an iPhone's Liquid Glass tab bar, or
// the pill, floats there.
export const TAB_BAR_ROOM = 110;

// The pill's height: its tabs, padding and 1 pt edge.
export const TAB_PILL_HEIGHT = TAB_PILL.tabHeight + 2 * TAB_PILL.padding + 2;

// From the page's foot to the pill's top (the web's: 86 pt).
export function tabPillRoom(insetBottom: number): number {
  return Math.max(TAB_PILL.gap, insetBottom) + TAB_PILL_HEIGHT;
}

// Where the app draws the pill rather than the system's tab bar: the web,
// and an iPad (9 Dec 2026, the user: as on an iPhone).
export function drawsTabPill(platform: string, isPad: boolean): boolean {
  return platform === "web" || (platform === "ios" && isPad);
}
