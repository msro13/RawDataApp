// Extends app.json with the git commit the app was started from, shown on
// the flight game's setup screen so it is easy to tell which code is running.
// APP_VARIANT=development (the EAS development profile, `npm run android`
// and `npm run ios`) gives the dev client its own name and app ID, so it
// installs next to the preview build instead of replacing it.
// UNITY_SPIKE=1 (the EAS `unity-spike` profile, the windshield spike's
// branch only) adds the Unity bridge's plugin, which embeds the
// UnityFramework built by the "Unity windshield" workflow, unzipped into
// unity/builds/ios.
const { execSync } = require("child_process");

const IS_DEV = process.env.APP_VARIANT === "development";
const UNITY_SPIKE = process.env.UNITY_SPIKE === "1";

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

module.exports = ({ config }) => ({
  ...config,
  ...(IS_DEV && {
    name: `${config.name} (Dev)`,
    ios: {
      ...config.ios,
      bundleIdentifier: `${config.ios.bundleIdentifier}.dev`,
    },
    android: { ...config.android, package: `${config.android.package}.dev` },
  }),
  ...(UNITY_SPIKE && { plugins: [...(config.plugins ?? []), "@dolami-inc/react-native-expo-unity"] }),
  extra: { ...config.extra, gitCommit: gitCommit() },
});
