// A page of plain text in the flight game's dark look: the privacy policy
// and the support page that the App Store listing links to
// (app/privacy.tsx, app/support.tsx). Headings, paragraphs and links, in a
// column of readable width on a wide screen, with links to the other page
// and to the game at the bottom.
import Head from "expo-router/head";
import { Link, type Href } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SPACING, TYPE, UI } from "@/components/flightgame/theme";

// Where people reach the developer (decided 10 Nov 2026, the user: their
// own address, the developer not named).
export const SUPPORT_EMAIL = "antonmaseromiguel@gmail.com";
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}` as Href;

// A paragraph: text, with links as { text, href } parts (a route, or a
// mailto: or https: address).
export type Part = string | { text: string; href: Href };
export type Section = { heading?: string; paragraphs: Part[][] };

const COLUMN_MAX = 680;

const FOOTER: { text: string; href: Href }[] = [
  { text: "Privacy policy", href: "/privacy" as Href },
  { text: "Support", href: "/support" as Href },
  { text: "Open Raw Data Flight", href: "/" as Href },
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
  return (
    <SafeAreaView style={styles.safe}>
      <Head>
        <title>{`${title} · Raw Data Flight`}</title>
        <meta name="description" content={description} />
      </Head>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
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
    backgroundColor: UI.bg,
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    alignItems: "center",
  },
  column: {
    width: "100%",
    maxWidth: COLUMN_MAX,
  },
  title: {
    ...TYPE.title,
    color: UI.text,
  },
  updated: {
    ...TYPE.detail,
    color: UI.label,
    marginTop: SPACING.xs,
  },
  section: {
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  heading: {
    ...TYPE.label,
    color: UI.label,
    textTransform: "uppercase",
  },
  body: {
    ...TYPE.detail,
    fontSize: 15,
    lineHeight: 22,
    color: UI.text,
  },
  link: {
    color: UI.accent,
    textDecorationLine: "underline",
  },
  footer: {
    marginTop: SPACING.xl * 2,
    paddingTop: SPACING.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: UI.edge,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.lg,
  },
  footerLink: {
    ...TYPE.detail,
    color: UI.accent,
  },
});
