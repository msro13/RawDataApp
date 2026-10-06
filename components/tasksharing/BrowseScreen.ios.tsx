// A phase's crew duties on iOS: the same content as BrowseScreen.tsx, each
// section a Liquid Glass card with the two roles' columns. Embedded: beside
// the iPad's phase sidebar, on its backdrop.
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Glass, backdrop, usePalette, type Palette } from "@/components/ios/Glass";
import { flightPhases } from "@/data/tasksharing";

interface Props {
  phaseId: string;
  embedded?: boolean;
}

function Role({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.role, { backgroundColor: color }]}>
      <Text style={styles.roleText}>{label}</Text>
    </View>
  );
}

const dot = (p: Palette, show: boolean, both: boolean, color: string) =>
  show ? <View style={[styles.dot, { backgroundColor: both ? p.green : color }]} /> : null;

export default function BrowseScreen({ phaseId, embedded = false }: Props) {
  const p = usePalette();
  const phase = flightPhases.find((f) => f.id === phaseId);

  if (!phase) {
    return (
      <View style={[styles.fill, backdrop(p)]}>
        <Text style={{ color: p.text, padding: 20, paddingTop: 120 }}>Phase not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={embedded ? null : backdrop(p)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      {phase.sections.map((section) => {
        const cm = section.roleLabeling === "CM1_CM2";
        return (
          <View key={section.id}>
            <Text style={[styles.sectionTitle, { color: p.secondary }]}>{section.title.toUpperCase()}</Text>
            <Glass radius={22} style={styles.card}>
              <View style={[styles.headerRow, { borderBottomColor: p.separator }]}>
                <View style={styles.roleColumn}>
                  <Role label={cm ? "CM1" : "PF"} color={p.blue} />
                </View>
                <Text style={[styles.headerAction, { color: p.secondary }]}>ACTION</Text>
                <View style={styles.roleColumn}>
                  <Role label={cm ? "CM2" : "PM"} color={p.orange} />
                </View>
              </View>

              {section.items.map((item, idx) => {
                const left = item.role === "CM1" || item.role === "PF";
                const right = item.role === "CM2" || item.role === "PM";
                const both = item.role === "BOTH";
                return (
                  <View key={item.id}>
                    {item.condition && (
                      <View style={[styles.condition, { backgroundColor: p.yellowFill }]}>
                        <Text style={[styles.conditionText, { color: p.yellow }]}>{item.condition}</Text>
                      </View>
                    )}
                    <View style={styles.itemRow}>
                      <View style={styles.roleColumn}>{dot(p, left || both, both, p.blue)}</View>
                      <View style={styles.actionColumn}>
                        <Text style={[styles.action, { color: p.text }]} numberOfLines={2}>
                          {item.action}
                        </Text>
                        {item.value ? <Text style={[styles.value, { color: p.blue }]}>{item.value}</Text> : null}
                      </View>
                      <View style={styles.roleColumn}>{dot(p, right || both, both, p.orange)}</View>
                      {idx < section.items.length - 1 && (
                        <View style={[styles.separator, { backgroundColor: p.separator }]} />
                      )}
                    </View>
                  </View>
                );
              })}
            </Glass>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    paddingHorizontal: 8,
    paddingTop: 22,
    paddingBottom: 8,
  },
  card: {
    paddingBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerAction: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    textAlign: "center",
  },
  roleColumn: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  role: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  roleText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    minHeight: 50,
  },
  actionColumn: {
    flex: 1,
    paddingHorizontal: 6,
  },
  action: {
    fontSize: 14,
    fontWeight: "500",
    fontFamily: "Menlo",
  },
  value: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  condition: {
    alignSelf: "flex-start",
    marginLeft: 14,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "600",
    fontStyle: "italic",
  },
  separator: {
    position: "absolute",
    left: 56,
    right: 16,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
