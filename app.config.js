// Extends app.json with the git commit the app was started from, shown in
// the flight game so it is easy to tell which code is running.
const { execSync } = require("child_process");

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
  extra: { ...config.extra, gitCommit: gitCommit() },
});
