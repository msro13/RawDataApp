// Android and the web: no accounts, so no Clerk (AccountProvider.ios.tsx).
import React from "react";

export default function AccountProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
