import { NativeTabs } from "expo-router/unstable-native-tabs";

import { HOME } from "@/components/flightgame/theme";

// The dashboard's bottom menu (decided 12 Nov 2026, the user: Home, Fly,
// Procedures, Profile): the system's own tab bar, so on iOS 26 it is Liquid
// Glass floating over the sheet, minimising as a page scrolls down; Android
// has its native bar, the web a plain one. The approach setup, the game and
// Task Sharing open over the tabs, full screen.
export default function TabsLayout() {
  return (
    <NativeTabs tintColor={HOME.accent} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="fly">
        <NativeTabs.Trigger.Icon sf="airplane" md="flight" />
        <NativeTabs.Trigger.Label>Fly</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="procedures">
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="groups" />
        <NativeTabs.Trigger.Label>Procedures</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" md="account_circle" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
