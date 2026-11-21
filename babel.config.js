// Babel: Expo's preset, but the windshield's web view (an Expo DOM
// component, outside/OutsideCanvas.tsx) compiled as the web is, not with
// the preset's legacy transforms for old Android WebViews. Those rewrite
// array destructuring, which breaks Three.js's TSL: its functions take
// their inputs through a Proxy that only iteration reads, so `([mesh]) =>`
// got undefined and every frame threw ("reading 'instanceMatrix'"): the
// windshield was black in the app from the WebGPU renderer on (TestFlight
// 3.0 (37)), while the web, compiled the modern way, drew it.
const expo = require("babel-preset-expo");

const notDom = (caller) => (caller ? { ...caller, isDomComponent: false } : caller);

module.exports = function (api) {
  // Cached by the caller (platform, DOM component, dev or production), as
  // the preset itself is.
  api.caller((c) => (c ? JSON.stringify(c) : ""));
  return {
    presets: [
      (presetApi, options) => expo({ ...presetApi, caller: (fn) => presetApi.caller((c) => fn(notDom(c))) }, options),
    ],
  };
};
