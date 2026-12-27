// After a friendly match in a browser: where to get the app (21 Dec 2026,
// the user: the invite loop). Only where install.ts offers it.
import React from "react";
import { Linking, Platform, Text, View } from "react-native";

import { useLook } from "@/components/ui/scheme";
import { PillButton } from "@/components/ui/Ink";

import { countInvite } from "./countInvite";
import { INSTALL_URL, installOffered } from "./install";

export default function GetApp() {
  const { HOME } = useLook();
  if (Platform.OS !== "web" || !installOffered({ os: "web", agent: navigator.userAgent })) return null;
  return (
    <View style={{ alignSelf: "stretch", gap: 8, marginTop: 8 }}>
      <PillButton
        small
        title="Get Runway 35"
        accessibilityLabel="Get Runway 35 for iPhone and iPad"
        onPress={() => {
          countInvite("get");
          void Linking.openURL(INSTALL_URL);
        }}
      />
      <Text style={{ color: HOME.text2, fontSize: 13, textAlign: "center" }}>Free on iPhone and iPad, through Apple’s TestFlight</Text>
    </View>
  );
}
