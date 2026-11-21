// Android and the web stay anonymous (useAccount.ios.ts has the account).
import type { Account } from "./useAccount.types";

const ANONYMOUS: Account = {
  available: false,
  loaded: true,
  signedIn: false,
  email: null,
  name: null,
  signOut: async () => {},
  deleteAccount: async () => {},
};

export function useAccount(): Account {
  return ANONYMOUS;
}
