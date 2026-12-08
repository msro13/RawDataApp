// A page of plain text in the dashboard's dark look (the HOME palette): the
// privacy policy and the support page that the App Store listing links to
// (app/privacy.tsx, app/support.tsx). Headings, paragraphs and links, in a
// column of readable width on a wide screen, with links to the other page
// and to the game at the bottom, and a back button at the top when the page
// was opened from inside the app (Profile): the pages have no header, and
// the edge swipe was the only way back (the design critique, 14 Nov 2026).
import { Link, useRouter, type Href } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, SPACING, TYPE } from "@/components/flightgame/theme";
import PageHead from "@/components/PageHead";
import { useHydrated } from "@/components/ui/useHydrated";

// Where people reach the developer (decided 10 Nov 2026, the user, the
// developer not named; the app's own address since 7 Dec 2026).
export const SUPPORT_EMAIL = "support@flyairbus.app";
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}` as Href;

// A paragraph: text, with links as { text, href } parts (a route, or a
// mailto: or https: address).
export type Part = string | { text: string; href: Href };
export type Section = { heading?: string; paragraphs: Part[][] };

const COLUMN_MAX = 680;

const FOOTER: { text: string; href: Href }[] = [
  { text: "Privacy policy", href: "/privacy" as Href },
  { text: "Support", href: "/support" as Href },
  { text: "Open Fly the Bus", href: "/" as Href },
];

export default function InfoPage({
  title,
  description,
  updated,
  sections,
}: {
  title: string;
  description: string; // for the web page's description
  updated?: string; // "Last updated …"
  sections: Section[];
}) {
  const router = useRouter();
  // Only once the page is live: the web's static render knows no history
  // (and has no icon font: see useHydrated).
  const hydrated = useHydrated();
  const canGoBack = hydrated && router.canGoBack();
  return (
    <SafeAreaView style={styles.safe}>
      {/* The web page's title: the web only (PageHead.tsx). */}
      <PageHead title={`${title} · Fly the Bus`} description={description} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          {canGoBack && (
            <Pressable
              onPress={() => router.back()}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
            >
              <MaterialIcons name="chevron-left" size={30} color={HOME.text} />
            </Pressable>
          )}
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {updated && <Text style={styles.updated}>{updated}</Text>}
          {sections.map((s, i) => (
            <View key={i} style={styles.section}>
              {s.heading && (
                <Text style={styles.heading} accessibilityRole="header">
                  {s.heading}
                </Text>
              )}
              {s.paragraphs.map((parts, j) => (
                <Text key={j} style={styles.body}>
                  {parts.map((p, k) =>
                    typeof p === "string" ? (
                      p
                    ) : (
                      <Link key={k} href={p.href} style={styles.link}>
                        {p.text}
                      </Link>
                    )
                  )}
                </Text>
              ))}
            </View>
          ))}
          <View style={styles.footer}>
            {FOOTER.map((f) => (
              <Link key={f.text} href={f.href} style={styles.footerLink}>
                {f.text}
              </Link>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: HOME.sheet,
  },
  scroll: {
    paddingHorizontal: 20, // as the dashboard's sheets
    paddingVertical: SPACING.xl,
    alignItems: "center",
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: -6, // the chevron's own margin: its stroke on the text's edge
    marginBottom: SPACING.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.glass,
  },
  backPressed: {
    backgroundColor: HOME.cardPressed,
  },
  column: {
    width: "100%",
    maxWidth: COLUMN_MAX,
  },
  title: {
    ...TYPE.title,
    fontSize: 28,
    color: HOME.text,
  },
  updated: {
    ...TYPE.detail,
    color: HOME.text2,
    marginTop: SPACING.xs,
  },
  section: {
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  heading: {
    ...TYPE.label,
    color: HOME.text2,
    textTransform: "uppercase",
  },
  body: {
    ...TYPE.detail,
    fontSize: 16,
    lineHeight: 23,
    color: HOME.text,
  },
  link: {
    color: HOME.accent,
    textDecorationLine: "underline",
  },
  footer: {
    marginTop: SPACING.xl * 2,
    paddingTop: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.lg,
  },
  footerLink: {
    ...TYPE.detail,
    fontSize: 15,
    lineHeight: 44, // a thumb's height each
    color: HOME.accent,
  },
});
