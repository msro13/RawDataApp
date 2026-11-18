// Android and the web: always anonymous (the iOS twin is
// useAccount.ios.ts).
import { ANONYMOUS, type Account } from "./account.types";

export function useAccount(): Account {
  return ANONYMOUS;
}
