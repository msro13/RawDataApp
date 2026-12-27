// Who draws the replay: the windshield's own renderer, so that both show one
// scenery (27 Dec 2026, the user). On an iPhone that is Unity; on the web,
// on Android and in a build whose Unity cannot draw a replay, Three.js in a
// web view, as their windshield.
import React, { useCallback, useState } from "react";
import type { DOMProps } from "expo/dom";

import { replaysInUnity, unity } from "../outside/unity/native";
import UnityReplay from "../outside/unity/UnityReplay";
import type { ReplayPictureProps } from "./picture";
import ReplayCanvas from "./ReplayCanvas";

export default function ReplayPicture({ dom, ...props }: ReplayPictureProps & { dom?: DOMProps }) {
  const [inUnity, setInUnity] = useState(() => !!unity && replaysInUnity() !== false);
  const without = useCallback(async () => setInUnity(false), []);
  return inUnity
    ? <UnityReplay {...props} onFailed={without} />
    : <ReplayCanvas {...props} dom={dom} />;
}
