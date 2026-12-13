// The pilot's permission for the interview's outside AI (consent.ts), kept
// on the device (components/storage).
import { createStore } from "@/components/storage/store";

import { NO_CONSENT, parseConsent, withInterview, withVoice } from "./consent";

export const consentStore = createStore("interview-consent.json", parseConsent, NO_CONSENT, (v) => JSON.stringify(v));

export const setInterviewConsent = (allowed: boolean) => consentStore.set(withInterview(consentStore.get(), allowed));
export const setVoiceConsent = (allowed: boolean) => consentStore.set(withVoice(consentStore.get(), allowed));
