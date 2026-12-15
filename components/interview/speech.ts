// The phone's own speech recognition, for speaking an answer (dictation.ts,
// useDictation.ts): Apple's, through expo-speech-recognition, always on the
// device (requiresOnDeviceRecognition), so the pilot's voice is never
// recorded, kept or sent anywhere: only the words, into the field, which go
// to Anthropic as a typed answer does once the pilot sends it (the
// interview's consent, consent.ts).
//
// On iOS, and on Android where the phone can recognise speech on the device
// (Android 12 and later; 15 Dec 2026, the user: Android as the iPhone), its
// English model downloaded at the first try if it is not there yet
// (useDictation.ts); only in a build that has the native module (3.1 builds
// before it take this code as an update): elsewhere null, and the composer
// shows no microphone. The web's speech recognition would send the voice
// to the browser's maker.
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import type { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

export type SpeechModule = typeof ExpoSpeechRecognitionModule;

function load(): SpeechModule | null {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return null;
  const m = requireOptionalNativeModule<SpeechModule>("ExpoSpeechRecognition");
  if (!m || Platform.OS === "ios") return m;
  try {
    return m.supportsOnDeviceRecognition() ? m : null;
  } catch {
    return null;
  }
}

export const speech: SpeechModule | null = load();
