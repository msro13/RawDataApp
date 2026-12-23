import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Segmented } from "@/components/tester/Segmented";
import { INK } from "../theme";
import type { Modes, Options } from "./ReplayTools.types";

export { PlaybackButtons } from "./PlaybackButtons";

export function ReplayMode({ technical, change }: Modes) {
  return (
    <Segmented compact value={technical ? "Technical" : "Cinematic"} options={["Technical", "Cinematic"]}
      label="Replay display" onChange={v => change(v === "Technical")} />
  );
}

export function ReplayMenu({ actions }: Options) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Replay options" onPress={() => setOpen(true)} style={styles.more}>
        <MaterialIcons name="more-horiz" color={INK.text} size={24} />
      </Pressable>
      <Modal visible={open} transparent onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        <View style={[styles.menu, { top: insets.top + 64, right: insets.right + 16 }]}>
          {actions.map(a => (
            <Pressable key={a.label} accessibilityRole="button" onPress={() => { setOpen(false); a.run(); }}
              style={({ pressed }) => [styles.item, pressed && { backgroundColor: INK.raised }]}>
              <Text style={{ color: INK.text, fontSize: 16 }}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  more: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  menu: { position: "absolute", backgroundColor: INK.card, borderRadius: 19, padding: 6, minWidth: 200 },
  item: { paddingHorizontal: 14, paddingVertical: 13, borderRadius: 13 },
});
