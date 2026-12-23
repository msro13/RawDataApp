// The voice's own question, asked the first time Listen is tapped (and
// after it was turned off in Profile): the system's alert on a phone, the
// browser's confirm on the web, where React Native's Alert shows nothing.
// `onDecline`: a live interview goes on without the voice, its questions in
// writing, and the question says so.
import { Alert, Platform } from "react-native";

import { CONSENT_COPY } from "./consent";
import { setVoiceConsent } from "./consentStore";

export function askVoiceConsent(onAllow: () => void, onDecline?: () => void): void {
  const message = onDecline ? `${CONSENT_COPY.voiceAskMessage}\n\n${CONSENT_COPY.voiceLive}` : CONSENT_COPY.voiceAskMessage;
  const allow = () => {
    setVoiceConsent(true);
    onAllow();
  };
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${CONSENT_COPY.voiceAskTitle}\n\n${message}`)) allow();
    else onDecline?.();
    return;
  }
  Alert.alert(CONSENT_COPY.voiceAskTitle, message, [
    { text: CONSENT_COPY.decline, style: "cancel", onPress: onDecline },
    { text: CONSENT_COPY.voiceAskAllow, onPress: allow },
  ]);
}
