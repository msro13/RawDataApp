// The dashboard's tab bar drawn by the app: a pill floating at the bottom,
// after iOS 26's on an iPhone, the chosen tab in a lighter capsule. The
// web's (the native tabs put a plain bar at the top of a web page, over the
// sheets' titles) and, since 9 Dec 2026, an iPad's (the user, on a
// screenshot of Home on an iPad: "like it shows up on an iPhone"; iPadOS 16
// and 17 draw the system's bar flat across the foot, over the cards,
// iPadOS 18 and 26 at the top). On an iPad it is Liquid Glass where the
// system has it (iPadOS 26) and a dark blur before; on the web a frosted
// fill. The pages leave room under their last card for it (Sheet.tsx's
// TAB_BAR_ROOM; Home's sheet stops low above it, `tabPillRoom`).
//
// The slot takes the window's height and no more (`slot`): by default it
// grows with its page, so on the web a page longer than the window
// (Feedback) ran off the bottom of a body that does not scroll, its sheet
// never scrolling and its Send button out of reach (the design critique,
// 14 Nov 2026).
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { MaterialIcons } from "@expo/vector-icons";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HOME } from "@/components/flightgame/theme";
import { Glass } from "@/components/ios/Glass";
import { useHydrated } from "@/components/ui/useHydrated";

import { TAB_PILL } from "./pill";

// The native tabs' (app/(tabs)/_layout.tsx): the SF Symbol on iOS, the
// Material icon elsewhere.
const TABS = [
  { name: "home", href: "/home", label: "Home", sf: "house.fill", md: "home" },
  { name: "approach", href: "/approach", label: "Logbook", sf: "airplane", md: "flight" },
  { name: "procedures", href: "/procedures", label: "Procedures", sf: "person.2.fill", md: "groups" },
  { name: "feedback", href: "/feedback", label: "Feedback", sf: "bubble.left.and.text.bubble.right.fill", md: "rate-review" },
] as const;

type ButtonProps = TabTriggerSlotProps & {
  label: string;
  sf: SymbolViewProps["name"];
  md: keyof typeof MaterialIcons.glyphMap;
};

const TabButton = React.forwardRef<React.ComponentRef<typeof Pressable>, ButtonProps>(function TabButton(
  { label, sf, md, isFocused, href: _href, ...props },
  ref,
) {
  // Not the href: the web's static page would render a link where the
  // browser renders a plain element (React's hydration error #418); the
  // trigger's press navigates.
  const colour = isFocused ? HOME.text : HOME.text2;
  const glyph = isFocused ? HOME.sky : HOME.text2;
  const hydrated = useHydrated(); // the icon font: see useHydrated
  let icon: React.ReactNode = <View style={styles.icon} />;
  if (Platform.OS === "ios") icon = <SymbolView name={sf} size={22} tintColor={glyph} style={styles.icon} />;
  else if (hydrated) icon = <MaterialIcons name={md} size={24} color={glyph} />;
  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={[styles.tab, isFocused && styles.tabOn]}
    >
      {icon}
      <Text style={[styles.label, { color: colour }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
});

// The pill itself: the tab list's own view (`TabList asChild`), its
// triggers its direct children, as the router looks for them there.
function Pill({ children, style: _style, ...props }: { children?: React.ReactNode; style?: unknown }) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(TAB_PILL.gap, insets.bottom);
  if (Platform.OS === "web") {
    return (
      <View {...props} style={[styles.place, styles.webBar, { bottom }]} accessibilityRole="tablist">
        {children}
      </View>
    );
  }
  return (
    <View {...props} style={[styles.place, styles.shadow, { bottom }]} accessibilityRole="tablist">
      <Glass radius={TAB_PILL.radius} scheme="dark" interactive style={styles.glass}>
        {children}
      </Glass>
    </View>
  );
}

export default function FloatingTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <Pill>
          {TABS.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
              <TabButton label={t.label} sf={t.sf} md={t.md} />
            </TabTrigger>
          ))}
        </Pill>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  // Where the pill floats: in from the sides, centred, at most so wide.
  place: {
    position: "absolute",
    left: 16,
    right: 16,
    maxWidth: TAB_PILL.maxWidth,
    marginHorizontal: "auto",
    alignSelf: "center",
    flexDirection: "row",
    borderRadius: TAB_PILL.radius,
  },
  webBar: {
    padding: TAB_PILL.padding,
    backgroundColor: HOME.tabBar,
    borderWidth: 1,
    borderColor: HOME.glassEdge,
    backdropFilter: "blur(24px) saturate(160%)",
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.45)",
  } as ViewStyle,
  shadow: {
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.4)",
  },
  glass: {
    flex: 1,
    flexDirection: "row",
    padding: TAB_PILL.padding,
    borderWidth: 1,
    borderColor: HOME.glassEdge,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: TAB_PILL.tabHeight,
    borderRadius: TAB_PILL.radius - TAB_PILL.padding,
  },
  tabOn: {
    backgroundColor: HOME.tabOn,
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
