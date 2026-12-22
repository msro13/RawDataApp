import { Platform, Share } from "react-native";
import { profileStore } from "@/components/tester/store";
import { countInvite } from "./countInvite";
import { encodeInvite, senderName, shareText, type Invite } from "./invite";
import { nameShownStore } from "./nameShown";

// `sent`: handed to an app or copied, not cancelled; `note`: what to tell
// the pilot, if anything.
async function share(message: string): Promise<{ sent: boolean; note: string }> {
  try {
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
    return { sent: false, note: (e as Error).name === "AbortError" ? "" : "Sharing unavailable. Select the link to copy it." };
  }
}

export const shareMessage = async (message: string) => (await share(message)).note;

// The pilot's name as their invitations carry it, or null without one or
// when they left it out (Match.tsx's switch).
export const invitingAs = () => (nameShownStore.get() ? senderName(profileStore.get()?.username) : null);

// An invitation, or with `replyTo` the result of one sent back.
export async function shareInvite(invite: Invite, replyTo?: Invite) {
  const { sent, note } = await share(shareText(invite, invitingAs()));
  if (sent && replyTo) countInvite("replied", encodeInvite(replyTo));
  else if (sent) {
    countInvite("sent");
    countInvite("sender");
  }
  return note;
}
