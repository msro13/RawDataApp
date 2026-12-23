// The site's addresses that open the installed app (23 Dec 2026, the user:
// "press on the deep link, then the app will open"): iOS's universal links.
// Three parts say the same thing: the app's `ios.associatedDomains`
// (app.json), this file, which the site's Worker serves to Apple
// (server/web), and expo-router, which opens the address's own page. Where
// iOS stays in the browser (a link typed in or opened from the page
// itself, or a build made before this), the page offers Open in Runway 35,
// by the app's own scheme (OpenInApp.tsx). Pure; tested in
// components/__tests__/appLinks.test.ts.

export const ASSOCIATION_PATH = "/.well-known/apple-app-site-association";
export const APP_ID = "P9325MZT5S.com.msro13.flighttrain"; // the Apple team, then the bundle ID

// Only what is shared, each with what it needs: the rest of the site stays
// in the browser. iOS reads it when the app is installed or updated.
export const SHARED = [
  { path: "/duel", needs: "flight" }, // a challenge, with its report and replay
  { path: "/replays", needs: "id" }, // a public replay from the library
  { path: "/community", needs: "join" }, // a crew's invitation
] as const;

export const association = () => ({
  applinks: { details: [{ appIDs: [APP_ID], components: SHARED.map(({ path, needs }) => ({ "/": path, "?": { [needs]: "?*" } })) }] },
});

// The same page in the app, for the page's own button; null for a page
// that is not shared.
export function appLink(path: string, search: string): string | null {
  const page = SHARED.find((s) => s.path === path.replace(/\/$/, ""));
  return page && new URLSearchParams(search).get(page.needs) ? "flighttrain:/" + page.path + search : null;
}

// On an iPhone or an iPad only, which calls itself a Mac but has touches.
export const appLinkOffered = (a: { os: string; agent: string; touches: number }) =>
  a.os === "web" && (/iPhone|iPad|iPod/.test(a.agent) || (/Macintosh/.test(a.agent) && a.touches > 1));
