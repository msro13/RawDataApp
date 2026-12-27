// The web page around the app (web only; used when the site is exported).
// Behind everything the app's own page, black or, on a light device, pale
// (27 Dec 2026, the user), so the iPhone's status bar area matches it in
// Safari and as a Home Screen app, where it opens full screen without
// Safari's bars, under an opaque status bar. Opaque, not translucent: the
// page then starts below the status bar, as Expo Router's web safe-area
// insets are always zero and the screens could not keep clear of it.
//
// The page is exported dark and knows the device only once it runs: a light
// device sees the empty pale page until then (the root layout's data-ready),
// or for 3 s should the app not start, rather than a flash of the dark one.
import type { PropsWithChildren } from "react";
import { LANDING_START_RA_FT } from "@/sim/game/landing";
import { LOOKS } from "@/components/flightgame/theme";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";

const ABOUT = `Hand-fly an A320 to touchdown from ${LANDING_START_RA_FT} ft, in your browser or on iPhone and iPad.`;

// No pull-to-refresh or rubber-band of the whole page, no tap flash, no
// long-press callout, and no double-tap zoom while flying.
const PAGE_CSS = `
html, body, #root { background-color: ${LOOKS.dark.INK.bg}; }
@media (prefers-color-scheme: light) {
  html, body, #root { background-color: ${LOOKS.light.INK.bg}; }
  @keyframes wait { from, to { visibility: hidden; } }
  html:not([data-ready]) #root { animation: wait 3s; }
}
html { -webkit-text-size-adjust: 100%; touch-action: manipulation; }
/* The setup screens' pickers are light, on paper, whatever the page's scheme. */
select { color-scheme: dark; }
body {
  overscroll-behavior: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
}
`;

export default function Root({ children }: PropsWithChildren) {
  // The scripts, styles and fonts the export adds to every page.
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content={LOOKS.light.INK.bg} />
        <meta name="theme-color" content={LOOKS.dark.INK.bg} />
        <meta name="color-scheme" content="light dark" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Runway 35" />
        {/* The card a link to the site shows in WhatsApp and the like, which
            read only this file: the site's own, which its Worker replaces on
            a shared challenge (server/web, 21 Dec 2026). The picture is made
            by scripts/share/card.mjs. */}
        <title>Runway 35</title>
        <meta name="description" content={ABOUT} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Runway 35" />
        <meta property="og:title" content="Can you grease an A320?" />
        <meta property="og:description" content={ABOUT} />
        <meta property="og:image" content="https://runway35.com/share-card.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
