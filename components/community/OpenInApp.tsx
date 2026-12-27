// On a shared link's page in an iPhone's or iPad's browser: the same page
// in the app (appLinks.ts). Nothing anywhere else.
import React from "react";
import { Linking, Platform, Text, View } from "react-native";

import { useLook } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";
import { useHydrated } from "@/components/ui/useHydrated";

import { appLink, appLinkOffered } from "./appLinks";
import { INSTALL_URL } from "./install";

export default function OpenInApp() {
  const { HOME } = useLook();
  const ready = useHydrated();
  if (!ready || Platform.OS !== "web" || !appLinkOffered({ os: "web", agent: navigator.userAgent, touches: navigator.maxTouchPoints })) return null;
  const link = appLink(location.pathname, location.search);
  if (!link) return null;
  return (
    <View style={{ alignSelf: "stretch", gap: 8, marginVertical: 12 }}>
      <PillButton small dark title="Open in Runway 35" onPress={() => void Linking.openURL(link)} />
      <Text style={{ color: HOME.text2, fontSize: 13, textAlign: "center" }}>
        No app yet?{" "}
        <Text accessibilityRole="link" style={{ color: HOME.text }} onPress={() => void Linking.openURL(INSTALL_URL)}>
          Get it free
        </Text>
      </Text>
    </View>
  );
}
