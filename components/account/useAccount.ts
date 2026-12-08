// Android and the web stay anonymous (useAccount.ios.ts has the account).
import type { Account } from "./useAccount.types";

const ANONYMOUS: Account = {
  available: false,
  loaded: true,
  signedIn: false,
  userId: null,
  email: null,
  name: null,
  accountName: null,
  keptName: null,
  saveAccountName: async () => {},
  photo: null,
  photoUrl: null,
  saveAccountPhoto: async () => {},
  getToken: async () => null,
  signOut: async () => {},
  deleteAccount: async () => {},
};

export function useAccount(): Account {
  return ANONYMOUS;
}
