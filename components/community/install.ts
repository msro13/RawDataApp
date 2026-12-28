// Where Runway 35 can be had (21 Dec 2026, the user: TestFlight's public
// link, until the App Store has it). The button after a friendly match
// (GetApp.tsx) is on the web only and opens this address, so it can
// change with a deploy of the site, without an app update. The link is the
// external group's in App Store Connect (TestFlight, Testers, Public Link);
// Apple keeps it working only while that group has an approved build.
// Opt in on the website only when the listing is available (ID in eas.json).
export const installDestination = (live?: string) => live === "1"
  ? { url: "https://apps.apple.com/app/id6832934485", link: "View on the App Store", detail: "For iPhone and iPad on the App Store" }
  : { url: "https://testflight.apple.com/join/CfFwVcRy", link: "Join the TestFlight beta", detail: "Free on iPhone and iPad through Apple’s TestFlight" };

export const INSTALL = installDestination(process.env.EXPO_PUBLIC_APP_STORE_LIVE);
export const INSTALL_URL = INSTALL.url;

export const isInstallUrl = (url: string) =>
  /^https:\/\/(testflight\.apple\.com\/join\/[A-Za-z0-9]+|apps\.apple\.com\/[A-Za-z0-9/_-]*id\d+)$/.test(url);

// The app is for iPhone and iPad: not offered in it, nor on Android. An
// iPad's browser calls itself a Mac, and a Mac's owner may have an iPhone.
export const installOffered = (a: { os: string; agent: string; url?: string }) =>
  a.os === "web" && !/android/i.test(a.agent) && isInstallUrl(a.url ?? INSTALL_URL);
