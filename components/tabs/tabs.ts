// The dashboard's four tabs, listed once for the system's tab bar
// (app/(tabs)/_layout.tsx) and the app's floating pill (FloatingTabs.tsx):
// the route, the label, the SF Symbol on iOS, the Material icon elsewhere
// (`md` as @expo/vector-icons names it, `mdNative` as Android's native
// tabs do). Since 14 Dec 2026 (the user): Home, Train, Ranking, Profile;
// the Logbook moved into Profile, Feedback under it, Procedures grown into
// Train. Pure, so the tests can read it.
export const TABS = [
  { name: "home", href: "/home", label: "Home", sf: "house.fill", md: "home", mdNative: "home" },
  { name: "train", href: "/train", label: "Train", sf: "graduationcap.fill", md: "school", mdNative: "school" },
  { name: "leaderboard", href: "/leaderboard", label: "Ranking", sf: "trophy.fill", md: "emoji-events", mdNative: "emoji_events" },
  { name: "profile", href: "/profile", label: "Profile", sf: "person.crop.circle.fill", md: "account-circle", mdNative: "account_circle" },
] as const;

export type TabName = (typeof TABS)[number]["name"];
