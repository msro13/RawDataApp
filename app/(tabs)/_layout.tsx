import { Platform } from "react-native";
import { NativeTabs } from "expo-router/unstable-native-tabs";

import { useLook } from "@/components/ui/scheme";
import FloatingTabs from "@/components/tabs/FloatingTabs";
import { drawsTabPill } from "@/components/tabs/pill";
import { TABS } from "@/components/tabs/tabs";

// An iPad draws the app's own pill, floating at the bottom as an iPhone's
// tab bar does on iOS 26 (9 Dec 2026, the user, on a screenshot of Home on
// an iPad running iPadOS 16: the system's bar lay flat across the foot,
// over the cards; iPadOS 18 and 26 put it at the top).
const PILL = drawsTabPill(Platform.OS, Platform.OS === "ios" && Platform.isPad);

// The dashboard's bottom menu: the system's own tab bar, so on iOS 26 it
// is Liquid Glass floating over the sheet, minimising as a page scrolls
// down; Android has its native bar, the web a plain one. Since 14 Dec 2026
// (the user: the Logbook was not intuitive, Procedures too narrow for the
// interview and the quiz, Feedback not worth one of four places): Home,
// Train (every way to study: Tasksharing, memory items, the quiz, the
// command interview), Ranking (the Challenge's and the Daily's boards) and
// Profile (the pilot, their statistics, every flight in the logbook,
// Settings, Feedback). The tabs are listed once, in tabs.ts, for the pill
// too. The approach setup, the game and Task Sharing open over the tabs.
export default function TabsLayout() {
  const { HOME } = useLook();
  if (PILL) return <FloatingTabs />;
  return (
    <NativeTabs
      tintColor={HOME.accent}
      iconColor={{ selected: HOME.sky }}
      labelStyle={{ selected: { color: HOME.text } }}
      minimizeBehavior="onScrollDown"
    >
      {TABS.map((t) => (
        <NativeTabs.Trigger key={t.name} name={t.name}>
          <NativeTabs.Trigger.Icon sf={t.sf} md={t.mdNative} />
          <NativeTabs.Trigger.Label>{t.label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
