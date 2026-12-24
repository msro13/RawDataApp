// The web page around the app (web only; used when the site is exported).
// Black behind everything, so the iPhone's status bar area is black in
// Safari and as a Home Screen app, where it opens full screen without
// Safari's bars, under an opaque black status bar. Opaque, not translucent:
// the page then starts below the status bar, as Expo Router's web safe-area
// insets are always zero and the screens could not keep clear of it. The
// app is always dark (13 Nov 2026), so the theme colour stays black.
import type { PropsWithChildren } from "react";
import { LANDING_START_RA_FT } from "@/sim/game/landing";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";

const ABOUT = `Hand-fly an A320 to touchdown from ${LANDING_START_RA_FT} ft, in your browser or on iPhone and iPad.`;

// No pull-to-refresh or rubber-band of the whole page, no tap flash, no
// long-press callout, and no double-tap zoom while flying.
const PAGE_CSS = `
html, body, #root { background-color: #000000; }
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
        <meta name="theme-color" content="#000000" />
        <meta name="color-scheme" content="dark" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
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
