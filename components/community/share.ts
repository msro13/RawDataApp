import { Platform, Share } from "react-native";

export async function shareMessage(message: string) {
  try {
    if (Platform.OS !== "web") {
      await Share.share({ message });
      return "";
    }
    if (navigator.share) {
      await navigator.share({ text: message });
      return "";
    }
    await navigator.clipboard.writeText(message);
    return "Copied to clipboard";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "" : "Sharing unavailable. Select the link to copy it.";
  }
}
