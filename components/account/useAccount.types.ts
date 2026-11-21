export type Account = {
  available: boolean; // false off iOS: no sign-in there
  loaded: boolean;
  signedIn: boolean;
  userId: string | null; // Clerk's user ID (user_…) while signed in
  email: string | null;
  name: string | null;
  getToken: () => Promise<string | null>; // Clerk's session token, for our server
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};
