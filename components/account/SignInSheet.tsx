// Android and the web have no accounts: the route shows nothing and goes
// back (the iOS twin is SignInSheet.ios.tsx).
import { useEffect } from "react";

export default function SignInSheet({ onClose }: { onClose: () => void }) {
  useEffect(onClose, [onClose]);
  return null;
}
