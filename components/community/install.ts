// Where Runway 35 can be had (21 Dec 2026, the user: TestFlight's public
// link, until the App Store has it). The button after a friendly match
// (GetApp.tsx) is on the web only and opens this address, so it can
// change with a deploy of the site, without an app update. The link is the
// external group's in App Store Connect (TestFlight, Testers, Public Link);
// Apple keeps it working only while that group has an approved build.
export const INSTALL_URL: string = "https://testflight.apple.com/join/CfFwVcRy";

export const isInstallUrl = (url: string) =>
  /^https:\/\/(testflight\.apple\.com\/join\/[A-Za-z0-9]+|apps\.apple\.com\/[A-Za-z0-9/_-]*id\d+)$/.test(url);

// The app is for iPhone and iPad: not offered in it, nor on Android. An
// iPad's browser calls itself a Mac, and a Mac's owner may have an iPhone.
export const installOffered = (a: { os: string; agent: string; url?: string }) =>
  a.os === "web" && !/android/i.test(a.agent) && isInstallUrl(a.url ?? INSTALL_URL);
