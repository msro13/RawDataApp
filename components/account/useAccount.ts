// The web stays anonymous (useAccount.native.ts has the account, on iOS and
// Android).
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
