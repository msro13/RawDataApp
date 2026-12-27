// Unity in the app (the game's windshield on iOS): the bridge's native module and
// view (@dolami-inc/react-native-expo-unity, Unity as a Library), reached
// directly rather than through its JS, which throws where the module is not
// in the build. `unity` is null on the web, on Android and in any build
// without the framework (app.config.js): the game then shows the Three.js view.
import { requireNativeView, requireOptionalNativeModule } from "expo";
import type { ComponentType } from "react";
import type { ViewProps } from "react-native";

type ExpoUnity = {
  postMessage(gameObject: string, methodName: string, message: string): void;
  pauseUnity(pause: boolean): void;
  unloadUnity(): void;
  isInitialized(): boolean;
};

export const unity = requireOptionalNativeModule<ExpoUnity>("ExpoUnity");

export type UnityMessageEvent = { nativeEvent: { message: string } };

export type NativeUnityViewProps = ViewProps & {
  onUnityMessage?: (e: UnityMessageEvent) => void;
  // false: leaving the view pauses Unity rather than unloading it, so it
  // starts again at once (and stays in memory).
  autoUnloadOnUnmount?: boolean;
};

export const NativeUnityView: ComponentType<NativeUnityViewProps> | null = unity
  ? requireNativeView<NativeUnityViewProps>("ExpoUnity")
  : null;

// Every message goes to the scene's GameObject "Windshield" (Windshield.cs,
// and Replay.cs the last three).
export const toUnity = (method: "OnView" | "OnPose" | "OnWeather" | "OnHead" | "OnReplay" | "OnFilm" | "OnClip", message: string) =>
  unity?.postMessage("Windshield", method, message);

// What Unity says: "ready" as its scene starts (`replay` and `cockpit` where
// its framework can draw them), "replay" once one can be shown, "clip" with
// its film, "cockpit" once the view outside the 3D cockpit can.
export type UnityMessage = { event?: string; replay?: number; cockpit?: number; error?: string; path?: string };

let replays: boolean | null = null;
// Whether this build's Unity draws the replay; null until it has started.
export const replaysInUnity = () => replays;

let cockpits: boolean | null = null;
// Whether it draws what is outside the 3D cockpit; null until then too.
export const cockpitsInUnity = () => (unity ? cockpits : false);

export function readUnity(e: UnityMessageEvent): UnityMessage | null {
  let message: UnityMessage | null;
  try {
    message = JSON.parse(e.nativeEvent.message);
  } catch {
    return null;
  }
  if (message?.event === "ready") {
    replays = !!message.replay;
    cockpits = !!message.cockpit;
  }
  return message;
}
