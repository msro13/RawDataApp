// A page of plain text in the app's black and white (INK): the
// privacy policy and the support page that the App Store listing links to
// (app/privacy.tsx, app/support.tsx; and the terms of use, app/terms.tsx). Headings, paragraphs and links, in a
// column of readable width on a wide screen, with links to the other page
// and to the game at the bottom, and a back button at the top when the page
// was opened from inside the app (Profile): the pages have no header, and
// the edge swipe was the only way back (the design critique, 14 Nov 2026).
import { Link, useRouter, type Href } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SPACING, TYPE } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import PageHead from "@/components/PageHead";
import { RoundButton } from "@/components/ui/Ink";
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
  { text: "Terms of use", href: "/terms" as Href },
  { text: "Open Runway 35", href: "/" as Href },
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
  const styles = useStyles();
  const router = useRouter();
  // Only once the page is live: the web's static render knows no history
  // (and has no icon font: see useHydrated).
  const hydrated = useHydrated();
  const canGoBack = hydrated && router.canGoBack();
  return (
    <SafeAreaView style={styles.safe}>
      {/* The web page's title: the web only (PageHead.tsx). */}
      <PageHead title={`${title} · Runway 35`} description={description} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          {canGoBack && (
            <View style={styles.back}>
              <RoundButton icon="chevron-left" label="Back" onPress={() => router.back()} />
            </View>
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

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: HOME.sheet,
  },
  scroll: {
    paddingHorizontal: INK.margin, // as the app's pages
    paddingVertical: SPACING.xl,
    alignItems: "center",
  },
  back: {
    marginBottom: SPACING.lg,
  },
  column: {
    width: "100%",
    maxWidth: COLUMN_MAX,
  },
  title: {
    ...TYPE.title,
    fontSize: 34,
    letterSpacing: -0.6,
    color: HOME.text,
  },
  updated: {
    ...TYPE.detail,
    fontSize: 15,
    color: HOME.text2,
    marginTop: SPACING.xs,
  },
  section: {
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  heading: {
    ...TYPE.title,
    letterSpacing: -0.3,
    color: HOME.text,
  },
  body: {
    ...TYPE.detail,
    fontSize: 17,
    lineHeight: 24,
    color: HOME.text2,
  },
  link: {
    color: HOME.sky,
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
    color: HOME.sky,
  },
}));
