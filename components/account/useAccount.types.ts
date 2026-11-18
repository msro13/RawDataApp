export type Account = {
  available: boolean; // false off iOS: no sign-in there
  loaded: boolean;
  signedIn: boolean;
  email: string | null;
  name: string | null;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};
