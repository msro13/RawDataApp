// Metro: Expo's defaults, with `three` bundled as Three.js's WebGPU build on
// the web (the windshield, outside/three, and the app's web view that draws
// it): one renderer, WebGPU with its WebGL 2 fallback, and not the WebGL
// renderer besides. Node (the tests) keeps `three` as it is.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && moduleName === "three") return context.resolveRequest(context, "three/webgpu", platform);
  return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
