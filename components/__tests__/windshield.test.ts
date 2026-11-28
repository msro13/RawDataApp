// The windshield's web view in the app (components/flightgame/outside/
// webView.ts): it must be allowed to read the app's own files, or Malé's
// terrain never loads and the game draws the made-up airport (seen on the
// iPhone, 28 Nov 2026).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { test } from "node:test";

import { WINDSHIELD_WEB_VIEW } from "../flightgame/outside/webView";

test("the windshield's web view is react-native-webview, reading the app's own files", () => {
  // Expo's own web view applies no file access: each tile is refused.
  assert.equal(WINDSHIELD_WEB_VIEW.useExpoDOMWebView, false);
  assert.equal(WINDSHIELD_WEB_VIEW.allowFileAccessFromFileURLs, true);
  assert.equal(WINDSHIELD_WEB_VIEW.allowUniversalAccessFromFileURLs, true);
  assert.equal(WINDSHIELD_WEB_VIEW.scrollEnabled, false);
});
