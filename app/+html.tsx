// The web page around the app (web only; used when the site is exported).
// Black behind everything, so the iPhone's status bar area is black in
// Safari and as a Home Screen app (black-translucent: the app draws under
// it, and the screens keep clear of it with their safe-area insets). As a
// Home Screen app it opens full screen, without Safari's bars.
import type { PropsWithChildren } from "react";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";

// No pull-to-refresh or rubber-band of the whole page, no tap flash, no
// long-press callout, and no double-tap zoom while flying.
const PAGE_CSS = `
html, body, #root { background-color: #000; }
html { -webkit-text-size-adjust: 100%; touch-action: manipulation; }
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
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#000000" />
        <meta name="color-scheme" content="dark" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Flight Train" />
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
