import { statSync } from "node:fs";
import path from "node:path";

// Check the same device artifacts in the release cache and the EAS upload.
export function missingFiles(framework) {
  const files = ["UnityFramework", "Headers/UnityFramework.h", "Headers/NativeCallProxy.h"];
  return files.filter(file => {
    const stat = statSync(path.join(framework, file), { throwIfNoEntry: false });
    return !stat?.isFile() || !stat.size;
  });
}
