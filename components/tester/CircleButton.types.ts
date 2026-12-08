export type CircleButtonProps = {
  icon?: "share" | "settings" | "plus";
  initials?: string; // the avatar: the tester's initials instead of an icon
  photo?: string | null; // the avatar: the pilot's photo, in the initials' place (tester/photo.ts)
  label: string; // for VoiceOver
  onPress: () => void;
  size?: number;
};

// The avatar's letters: the first two of the username.
export const initialsOf = (username: string) => username.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
