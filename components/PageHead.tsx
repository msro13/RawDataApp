// A page's title and description for the web (PageHead.web.tsx); nothing on
// iOS and Android. There expo-router's Head offers the page to Handoff and
// Spotlight, and without a web origin in the app's config it shows an alert
// ("Expo Head: Add the handoff origin to the Expo Config"): TestFlight's
// 3.0 (48), on opening Privacy and Support from Profile (7 Dec 2026, the
// user). The app wants neither, so the native side has no Head at all
// (components/__tests__/webOnly.test.ts keeps it so).
export type PageHeadProps = { title: string; description?: string };

export default function PageHead(_props: PageHeadProps) {
  return null;
}
