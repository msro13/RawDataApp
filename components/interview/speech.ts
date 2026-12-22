// The phone's own speech recognition, for speaking an answer (dictation.ts,
// useDictation.ts): Apple's, through expo-speech-recognition, always on the
// device (requiresOnDeviceRecognition), so the pilot's voice is never
// recorded, kept or sent anywhere: only the words, into the field, which go
// to Anthropic as a typed answer does once the pilot sends it (the
// interview's consent, consent.ts).
//
// iOS only, and only in a build that has the native module (3.1 builds
// before it take this code as an update): elsewhere null, and the composer
// shows no microphone. The web's speech recognition would send the voice
// to the browser's maker, Android's would need a model downloaded.
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import type { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

// A live interview's audio: the fleet manager's voice (voicePlayer.ts, the
// same settings) and the microphone in turn, over the speaker or a headset.
export const LIVE_SESSION = { category: "playAndRecord", categoryOptions: ["defaultToSpeaker", "allowBluetooth"], mode: "default" } as const;

export type SpeechModule = typeof ExpoSpeechRecognitionModule;

export const speech: SpeechModule | null = Platform.OS === "ios" ? requireOptionalNativeModule<SpeechModule>("ExpoSpeechRecognition") : null;
