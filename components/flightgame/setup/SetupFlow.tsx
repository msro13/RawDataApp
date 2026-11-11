// The approach setup's flow, shared by both setup screens: the quick setup
// (QuickSetup.tsx) until choices are saved, then the platform's setup
// screen with them; its Quick setup link brings the questions back. The
// saved choices are read as an external store, so the web's static page
// (rendered with nothing known, blank) and its first render agree, and the
// real screen follows at once.
import React, { useState, useSyncExternalStore } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";

import { PAPER } from "@/components/flightgame/theme";

import { DEFAULT_CHOICES, savedChoices, saveChoices, startParams, type SetupChoices } from "./choices";
import QuickSetup from "./QuickSetup";
import { useThemeColor } from "./useThemeColor";

export type SetupFormProps = {
  initial: SetupChoices;
  onStart: (c: SetupChoices) => void;
  onQuickSetup: (c: SetupChoices) => void;
  onMenu: () => void;
};

const noUpdates = () => () => {};
const unknownOnServer = () => undefined;

export default function SetupFlow({
  Form,
  gsInterceptNm,
  blank,
}: {
  Form: React.ComponentType<SetupFormProps>;
  gsInterceptNm: number;
  blank: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  useThemeColor(PAPER.bg);
  const saved = useSyncExternalStore(noUpdates, savedChoices, unknownOnServer);
  // Which screen, once the pilot has moved between them.
  const [shown, setShown] = useState<{ quick: boolean; choices: SetupChoices } | null>(null);
  const start = (c: SetupChoices) => router.push({ pathname: "/flightgame/play", params: startParams(c) });
  const menu = () => router.push("/menu");
  // From the quick setup: kept, then flown or fine-tuned.
  const done = (c: SetupChoices, fly: boolean) => {
    saveChoices(c);
    setShown({ quick: false, choices: c });
    if (fly) start(c);
  };

  if (!shown && saved === undefined) return <View style={blank} />;
  const choices = shown?.choices ?? saved ?? DEFAULT_CHOICES;
  if (shown ? shown.quick : saved === null)
    return (
      <QuickSetup
        initial={choices}
        gsInterceptNm={gsInterceptNm}
        onStart={(c) => done(c, true)}
        onFineTune={(c) => done(c, false)}
        onMenu={menu}
      />
    );
  return <Form initial={choices} onStart={start} onQuickSetup={(c) => setShown({ quick: true, choices: c })} onMenu={menu} />;
}
