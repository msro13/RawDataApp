import React, { useEffect } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";

import { startParams } from "@/components/flightgame/setup/choices";
import { commitDraft, updateDraft, useDraft } from "@/components/flightgame/setup/draft";
import SetupSheet from "@/components/flightgame/setup/SetupSheet";
import { useLook } from "@/components/ui/scheme";

// Setup, a modal sheet over the tabs: three steps, then the approach,
// which takes the sheet's place so that leaving the game returns to the
// tabs.
export default function SetupRoute() {
  const { HOME } = useLook();
  const router = useRouter();
  const choices = useDraft();
  // Closed by a swipe down too: what was chosen is kept.
  useEffect(() => () => void commitDraft(), []);

  if (!choices) return <View style={{ flex: 1, backgroundColor: HOME.sheet }} />;
  return (
    <SetupSheet
      choices={choices}
      onChange={updateDraft}
      onStep={() => void commitDraft()}
      onClose={() => router.back()}
      onStart={() => router.replace({ pathname: "/flightgame/play", params: startParams(commitDraft()) })}
    />
  );
}
