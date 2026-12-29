// Android and the web: accounts are on iPhone and iPad only (decided 18 Nov
// 2026, the user), which the page says over this (app/account.tsx); the way
// back (AccountSheet.ios.tsx signs in).
import React from "react";

import { PillButton } from "@/components/ui/Ink";

import type { AccountSheetProps } from "./AccountSheet.types";

export default function AccountSheet({ onDone }: AccountSheetProps) {
  return <PillButton title="Done" onPress={() => onDone(null)} />;
}
