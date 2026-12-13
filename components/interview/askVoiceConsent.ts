// The voice's own question, asked the first time Listen is tapped (and
// after it was turned off in Profile): the system's alert on a phone, the
// browser's confirm on the web, where React Native's Alert shows nothing.
import { Alert, Platform } from "react-native";

import { CONSENT_COPY } from "./consent";
import { setVoiceConsent } from "./consentStore";

export function askVoiceConsent(onAllow: () => void): void {
  const allow = () => {
    setVoiceConsent(true);
    onAllow();
  };
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${CONSENT_COPY.voiceAskTitle}\n\n${CONSENT_COPY.voiceAskMessage}`)) allow();
    return;
  }
  Alert.alert(CONSENT_COPY.voiceAskTitle, CONSENT_COPY.voiceAskMessage, [
    { text: CONSENT_COPY.decline, style: "cancel" },
    { text: CONSENT_COPY.voiceAskAllow, onPress: allow },
  ]);
}
