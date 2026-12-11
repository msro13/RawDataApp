import { Platform } from "react-native";
import { NativeTabs } from "expo-router/unstable-native-tabs";

import { HOME } from "@/components/flightgame/theme";
import FloatingTabs from "@/components/tabs/FloatingTabs";
import { drawsTabPill } from "@/components/tabs/pill";

// An iPad draws the app's own pill, floating at the bottom as an iPhone's
// tab bar does on iOS 26 (9 Dec 2026, the user, on a screenshot of Home on
// an iPad running iPadOS 16: the system's bar lay flat across the foot,
// over the cards; iPadOS 18 and 26 put it at the top).
const PILL = drawsTabPill(Platform.OS, Platform.OS === "ios" && Platform.isPad);

// The dashboard's bottom menu (decided 13 Nov 2026, the user: Home,
// Logbook (the approach route: the approaches, the Challenge and the memory
// items flown, since 1 Dec 2026), Procedures, Feedback; Profile opens from the avatar on Home):
// the system's own tab bar, so on iOS 26 it is Liquid
// Glass floating over the sheet, minimising as a page scrolls down; Android
// has its native bar, the web a plain one. The approach setup, the game and
// Task Sharing open over the tabs, full screen.
export default function TabsLayout() {
  if (PILL) return <FloatingTabs />;
  return (
    <NativeTabs
      tintColor={HOME.accent}
      iconColor={{ selected: HOME.sky }}
      labelStyle={{ selected: { color: HOME.text } }}
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="approach">
        <NativeTabs.Trigger.Icon sf="airplane" md="flight" />
        <NativeTabs.Trigger.Label>Logbook</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="procedures">
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="groups" />
        <NativeTabs.Trigger.Label>Procedures</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="feedback">
        <NativeTabs.Trigger.Icon sf="bubble.left.and.text.bubble.right.fill" md="rate_review" />
        <NativeTabs.Trigger.Label>Feedback</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
