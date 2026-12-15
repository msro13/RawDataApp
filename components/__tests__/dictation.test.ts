// Speaking an answer in the interview (components/interview/dictation.ts):
// the words heard, after what was typed, and what the pilot is told when
// listening fails. The recogniser itself runs on an iPhone only.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { dictationProblem, hear, levelOf, NOTHING_HEARD, spoken, withSpoken } from "../interview/dictation";

describe("dictation: the words heard", () => {
  it("shows the utterance as it forms, then keeps it once it ends", () => {
    let h = hear(NOTHING_HEARD, "I have", false);
    assert.equal(spoken(h), "I have");
    h = hear(h, "I have been a first officer", false);
    assert.equal(spoken(h), "I have been a first officer");
    h = hear(h, "I have been a first officer for six years.", true);
    assert.deepEqual(h, { pieces: ["I have been a first officer for six years."], interim: "" });
  });

  it("puts the next utterance after the last, a space between", () => {
    let h = hear(NOTHING_HEARD, "First sentence.", true);
    h = hear(h, " Second", false); // iOS 18 sends the next one with a space ahead
    assert.equal(spoken(h), "First sentence. Second");
    h = hear(h, " Second sentence.", true);
    assert.equal(spoken(h), "First sentence. Second sentence.");
  });

  it("keeps an utterance ended twice once", () => {
    let h = hear(NOTHING_HEARD, "Calm and clear.", true);
    h = hear(h, "Calm and clear.", true);
    assert.deepEqual(h.pieces, ["Calm and clear."]);
  });

  it("drops an empty end", () => {
    const h = hear(hear(NOTHING_HEARD, "Yes", false), "", true);
    assert.equal(spoken(h), "");
  });
});

describe("dictation: the field as the pilot speaks", () => {
  it("is the words alone in an empty field", () => {
    assert.equal(withSpoken("", "Good morning."), "Good morning.");
  });
  it("goes after what was typed, one space between", () => {
    assert.equal(withSpoken("I would say", "that CRM comes first."), "I would say that CRM comes first.");
    assert.equal(withSpoken("Typed. \n", "Spoken."), "Typed. Spoken.");
  });
  it("leaves the field as it was until a word is heard", () => {
    assert.equal(withSpoken("Typed ", ""), "Typed ");
  });
});

describe("dictation: level and problems", () => {
  it("turns the recogniser's level into 0 to 1", () => {
    assert.equal(levelOf(-2), 0);
    assert.equal(levelOf(5), 0.5);
    assert.equal(levelOf(14), 1);
  });
  it("says nothing when the pilot stopped or said nothing", () => {
    assert.equal(dictationProblem("aborted"), null);
    assert.equal(dictationProblem("no-speech"), null);
  });
  it("sends the pilot to Settings when permission is missing", () => {
    assert.match(dictationProblem("not-allowed") ?? "", /Settings/);
    assert.match(dictationProblem("something-new") ?? "", /Try again/);
  });
  it("speaks of the phone's own settings and offline model on Android", () => {
    assert.match(dictationProblem("not-allowed", true) ?? "", /Settings, Apps/);
    assert.match(dictationProblem("language-not-supported", true) ?? "", /offline English speech model/);
    assert.doesNotMatch(dictationProblem("language-not-supported", true) ?? "", /iPhone/);
  });
});

describe("dictation: on the device only", () => {
  const root = join(__dirname, "..", "..");
  it("asks the recogniser never to use the network", () => {
    const hook = readFileSync(join(root, "components/interview/useDictation.ts"), "utf8");
    assert.match(hook, /requiresOnDeviceRecognition: true/);
  });
  it("reaches the native module only where a build has it", () => {
    const wrapper = readFileSync(join(root, "components/interview/speech.ts"), "utf8");
    assert.match(wrapper, /requireOptionalNativeModule/);
    assert.doesNotMatch(wrapper, /import \{[^}]*\} from "expo-speech-recognition"/);
  });
  it("explains the microphone and speech recognition to the pilot", () => {
    const app = JSON.parse(readFileSync(join(root, "app.json"), "utf8"));
    const plugins: unknown[] = app.expo.plugins;
    const speech = plugins.find((p) => Array.isArray(p) && p[0] === "expo-speech-recognition") as [string, Record<string, string>];
    const audio = plugins.find((p) => Array.isArray(p) && p[0] === "react-native-audio-api") as [string, Record<string, string>];
    assert.ok(speech, "the speech recognition plugin");
    assert.match(speech[1].microphonePermission, /on this device/);
    assert.match(speech[1].speechRecognitionPermission, /on this device/);
    // Both plugins write the same Info.plist key: the same words, whichever runs last.
    assert.equal(audio[1].iosMicrophonePermission, speech[1].microphonePermission);
  });
});
