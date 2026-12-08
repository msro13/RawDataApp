import type { AccountPhoto } from "@/components/tester/photo";

export type Account = {
  available: boolean; // false off iOS: no sign-in there
  loaded: boolean;
  signedIn: boolean;
  userId: string | null; // Clerk's user ID (user_…) while signed in
  email: string | null;
  name: string | null;
  // The account's username (tester/profile.ts, accountUsername): the one
  // chosen in the app and kept on the account, else its first name; null
  // when it has none (an Apple account made after Apple's first sign-in).
  accountName: string | null;
  keptName: string | null; // the one kept on the account, if any
  // Keeps a username on the account, for the pilot's other devices.
  saveAccountName: (name: string) => Promise<void>;
  // The pilot's photo on the account (tester/photo.ts): when it was set or
  // removed from the app, null when never (or signed out); the account's
  // image, to fetch; and the photo kept as its image, or removed (null).
  photo: AccountPhoto | null;
  photoUrl: string | null;
  saveAccountPhoto: (dataUrl: string | null, at: string) => Promise<void>;
  getToken: () => Promise<string | null>; // Clerk's session token, for our server
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};
