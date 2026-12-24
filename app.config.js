// Extends app.json with the git commit the app was started from, shown on
// the flight game's setup screen so it is easy to tell which code is running.
// APP_VARIANT=development (the EAS development profile, `npm run android`
// and `npm run ios`) gives the dev client its own name and app ID, so it
// installs next to the preview build instead of replacing it.
// The game's windshield on iOS is Unity's (unity/, since 9 Dec 2026): the Unity
// bridge's plugin embeds the UnityFramework that the "Unity windshield"
// workflow built, which `npm run unity:fetch` puts in unity/builds/ios. The
// plugin is added only when the framework is there. Only its iOS half is
// applied: its Android half would add a Unity Android library that the app
// does not have, and package.json's expo.autolinking keeps the bridge off
// Android.
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const IS_DEV = process.env.APP_VARIANT === "development";

function withUnityIos(config) {
  const withExpoUnity = require("@dolami-inc/react-native-expo-unity/app.plugin.js");
  // The Android mods as they were (a copy: withMod adds to the same object).
  const android = config.mods?.android ? { ...config.mods.android } : undefined;
  const out = withExpoUnity(config);
  const mods = { ...out.mods };
  if (android) mods.android = android;
  else delete mods.android;
  // The bridge imports <UnityFramework/...> in a separate Pods target.
  // Its compiler needs the directory containing the framework, even if
  // CocoaPods drops the podspec's conditional xcconfig during integration.
  const { withPodfile } = require("expo/config-plugins");
  return withPodfile({ ...out, mods }, (mod) => {
    const podfile = mod.modResults;
    const marker = "# Runway 35 Unity device headers";
    if (podfile.contents.includes(marker)) return mod;
    const hook = "post_install do |installer|";
    if (!podfile.contents.includes(hook)) throw new Error("Cannot configure ExpoUnity without the CocoaPods post_install hook");
    podfile.contents = podfile.contents.replace(hook, `${hook}
    ${marker}
    unity_path = File.expand_path('../unity/builds/ios', __dir__)
    bridge = installer.pods_project.targets.find { |target| target.name == 'ExpoUnity' }
    raise 'ExpoUnity pod missing' unless bridge
    bridge.build_configurations.each do |config|
      config.build_settings['FRAMEWORK_SEARCH_PATHS[sdk=iphoneos*]'] = ['$(inherited)', %Q("#{unity_path}")]
    end
`);
    return mod;
  });
}

function gitCommit() {
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "unknown";
  }
}

const hasUnity = (root) => fs.existsSync(path.join(root, "unity/builds/ios/UnityFramework.framework"));

module.exports = ({ config, projectRoot = process.cwd() }) => ({
  ...config,
  ...(IS_DEV && {
    name: `${config.name} (Dev)`,
    ios: {
      ...config.ios,
      bundleIdentifier: `${config.ios.bundleIdentifier}.dev`,
      associatedDomains: undefined, // the site's links open the app itself (components/community/appLinks.ts)
    },
    android: { ...config.android, package: `${config.android.package}.dev` },
  }),
  ...(hasUnity(projectRoot) && { plugins: [...(config.plugins ?? []), withUnityIos] }),
  extra: { ...config.extra, gitCommit: gitCommit() },
});
