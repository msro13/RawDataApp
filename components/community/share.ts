import { requireOptionalNativeModule } from "expo";
import { Platform, Share } from "react-native";
import { profileStore } from "@/components/tester/store";
import { countInvite } from "./countInvite";
import { encodeInvite, senderName, shareCardOf, shareText, type Invite, type Sent, type ShareCard } from "./invite";
import { nameShownStore } from "./nameShown";

// modules/share-card: iOS's share sheet with the app's icon and the card's two
// lines at its top. Null in a build made before it (25 Dec 2026), whose sheet
// shows the message's first line beside a text symbol.
const sheet = Platform.OS === "ios"
  ? requireOptionalNativeModule<{ share(message: string, title: string, subtitle: string): Promise<boolean> }>("ShareCard")
  : null;

// `sent`: handed to an app or copied, not cancelled; `note`: what to tell
// the pilot, if anything.
async function share(message: string, card: ShareCard): Promise<{ sent: boolean; note: string }> {
  try {
    if (sheet) return { sent: await sheet.share(message, card.title, card.subtitle), note: "" };
    if (Platform.OS !== "web") {
      const { action } = await Share.share({ message });
      return { sent: action !== Share.dismissedAction, note: "" };
    }
    if (navigator.share) {
      await navigator.share({ text: message });
      return { sent: true, note: "" };
    }
    await navigator.clipboard.writeText(message);
    return { sent: true, note: "Copied to clipboard" };
  } catch (e) {
    const { name } = e as Error;
    // A browser shares only soon after a tap; the landing took longer to send.
    if (name === "NotAllowedError") return { sent: false, note: "Link ready. Tap again to share it." };
    return { sent: false, note: name === "AbortError" ? "" : "Sharing unavailable. Select the link to copy it." };
  }
}

export const shareMessage = async (message: string, card: ShareCard) => (await share(message, card)).note;

// The pilot's name as their invitations carry it, or null without one or
// when they left it out (Match.tsx's switch).
export const invitingAs = () => (nameShownStore.get() ? senderName(profileStore.get()?.username) : null);

// An invitation, or with `replyTo` the result of one sent back. `landing`:
// where its report and replay are kept (landings.ts's sendLanding), null
// when they could not be sent: the challenge then goes alone. From the
// replay (`watch`) the link opens on it, so it is not sent without.
export async function shareInvite(invite: Invite, what: Sent = {}) {
  const { replyTo, landing, watch } = what;
  if (watch && !landing) return "Could not send the replay. Check your connection and try again.";
  const { sent, note } = await share(shareText(invite, invitingAs(), what), shareCardOf(invite, what));
  if (sent && replyTo) countInvite("replied", encodeInvite(replyTo));
  else if (sent) {
    countInvite("sent");
    countInvite("sender");
  }
  if (sent && landing === null) return "Sent without the report and the replay: they could not be uploaded.";
  return note;
}
