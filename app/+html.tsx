// The web page around the app (web only; used when the site is exported).
// Black behind everything, so the iPhone's status bar area is black in
// Safari and as a Home Screen app, where it opens full screen without
// Safari's bars, under an opaque black status bar. Opaque, not translucent:
// the page then starts below the status bar, as Expo Router's web safe-area
// insets are always zero and the screens could not keep clear of it. The
// theme colour follows the screen in front (setup/useThemeColor.ts): paper
// on the setup screens and the menu, black in the game.
import type { PropsWithChildren } from "react";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";

// No pull-to-refresh or rubber-band of the whole page, no tap flash, no
// long-press callout, and no double-tap zoom while flying.
const PAGE_CSS = `
html, body, #root { background-color: #000; }
html { -webkit-text-size-adjust: 100%; touch-action: manipulation; }
/* The setup screens' pickers are light, on paper, whatever the page's scheme. */
select { color-scheme: light; }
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
        <meta name="apple-mobile-web-app-title" content="Raw Data Flight" />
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
