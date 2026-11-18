// Android and the web: no accounts, so nothing to provide (the iOS twin,
// AccountProvider.ios.tsx, brings Clerk).
import type React from "react";

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  return children;
}
