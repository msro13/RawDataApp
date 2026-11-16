import React from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME } from "@/components/flightgame/theme";
import { useHydrated } from "@/components/ui/useHydrated";

// The dashboard's bottom menu on the web: the native tabs (_layout.tsx)
// put a plain bar at the top of a web page, over the sheets' titles, so the
// web draws its own, after iOS 26's: a frosted pill floating at the
// bottom, the chosen tab in a lighter capsule.
//
// The slot takes the window's height and no more (`slot`): by default it
// grows with its page, so a page longer than the window (Feedback) ran off
// the bottom of a body that does not scroll, its sheet never scrolling and
// its Send button out of reach (the design critique, 14 Nov 2026).
const TABS = [
  { name: "home", href: "/home", label: "Home", icon: "home" },
  { name: "approach", href: "/approach", label: "Approach", icon: "flight" },
  { name: "procedures", href: "/procedures", label: "Procedures", icon: "groups" },
  { name: "feedback", href: "/feedback", label: "Feedback", icon: "rate-review" },
  { name: "settings", href: "/settings", label: "Settings", icon: "settings" },
] as const;

type ButtonProps = TabTriggerSlotProps & { label: string; icon: keyof typeof MaterialIcons.glyphMap };

const TabButton = React.forwardRef<React.ComponentRef<typeof Pressable>, ButtonProps>(function TabButton({ label, icon, isFocused, href: _href, ...props }, ref) {
  // Not the href: the static page would render a link where the browser
  // renders a plain element (React's hydration error #418); the trigger's
  // press navigates.
  const colour = isFocused ? HOME.accent : HOME.text;
  const hydrated = useHydrated(); // the icon font: see useHydrated
  return (
    <Pressable ref={ref} {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={[styles.tab, isFocused && styles.tabOn]}>
      {hydrated ? <MaterialIcons name={icon} size={24} color={colour} /> : <View style={styles.icon} />}
      <Text style={[styles.label, { color: colour }]}>{label}</Text>
    </Pressable>
  );
});

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <View style={styles.bar}>
          {TABS.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
              <TabButton label={t.label} icon={t.icon} />
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  bar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 20,
    maxWidth: 480,
    marginHorizontal: "auto",
    flexDirection: "row",
    padding: 5,
    borderRadius: 34,
    backgroundColor: "rgba(44, 44, 46, 0.72)",
    borderWidth: 1,
    borderColor: HOME.glassEdge,
    backdropFilter: "blur(24px) saturate(160%)",
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.45)",
  } as ViewStyle,
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 54,
    borderRadius: 28,
  },
  tabOn: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  icon: {
    width: 24,
    height: 24,
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
  },
});
