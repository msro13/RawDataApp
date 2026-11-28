// The web view the windshield is drawn in, in the app (OutsideCanvas, an
// Expo DOM component; OutsideView.tsx). Pure, so the tests can check it.
//
// react-native-webview with local file access, not Expo's own web view
// (28 Nov 2026, the user: the game's scenery should be Home's, Malé's
// Velana): the page and Malé's terrain tiles are files in the app
// (`www.bundle/`, or an update's folder), and Expo's web view, the default
// for DOM components, loads them as separate origins: WebKit then refuses
// each tile's image to WebGL and to the canvas that reads its heights, the
// terrain counts as failed, and the windshield draws the made-up airport
// on plain green ground (seen on the iPhone; the same page from file:// in
// Chromium does the same, and draws Malé with file access allowed).
// react-native-webview, in the app's native build, sets WebKit's file
// access preferences; Expo already asks for file access, which its own
// web view does not apply.
export const WINDSHIELD_WEB_VIEW = {
  useExpoDOMWebView: false,
  allowFileAccessFromFileURLs: true,
  allowUniversalAccessFromFileURLs: true,
  scrollEnabled: false,
} as const;
