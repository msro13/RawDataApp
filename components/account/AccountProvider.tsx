// The web: no accounts, so no Clerk (AccountProvider.native.tsx, on iOS and
// Android).
import React from "react";

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
