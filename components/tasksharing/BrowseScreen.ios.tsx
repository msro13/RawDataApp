// A phase's crew duties on iOS: the same content and editor as
// BrowseScreen.tsx (the user's procedures, Edit to change who does an
// action, delete, restore and add actions, reset or delete the phase),
// each section a Liquid Glass card with the two roles' columns. Embedded:
// beside the iPad's phase sidebar, on its backdrop, where a deleted phase
// hands back to the list (onDeleted) instead of going back.
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";

import { Glass, GlassButton, backdrop, usePalette, type Palette } from "@/components/ios/Glass";
import type { CrewRole, TaskItem } from "@/data/tasksharing";

import { confirmAction } from "./confirm";
import { AddActionForm, RoleSegment, type EditorColors } from "./EditorBits";
import {
  changeCount,
  withAdded,
  withItemDeleted,
  withItemRestored,
  withPhaseDeleted,
  withPhaseReset,
  withPhaseRestored,
  withRole,
} from "./procedures";
import { useProcedures } from "./stores";
import { HOME } from "@/components/flightgame/theme";

interface Props {
  phaseId: string;
  embedded?: boolean;
  onDeleted?: () => void;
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

export default function BrowseScreen({ phaseId, embedded = false, onDeleted }: Props) {
  const router = useRouter();
  const p = usePalette();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const { phases, deleted, overrides, base, update } = useProcedures(editing);
  const phase = phases.find((f) => f.id === phaseId) ?? deleted.find((f) => f.id === phaseId);
  const basePhase = base.find((f) => f.id === phaseId);
  const defaultRole = useMemo(() => {
    const m = new Map<string, CrewRole>();
    for (const s of basePhase?.sections ?? []) for (const i of s.items) m.set(i.id, i.role);
    return m;
  }, [basePhase]);
  const changes = basePhase ? changeCount(overrides, basePhase) : 0;
  const editorColors: EditorColors = { text: p.text, secondary: p.secondary, field: p.fill, border: p.separator, accent: p.blue, onAccent: HOME.onAccent };

  if (!phase || !basePhase) {
    return (
      <View style={[styles.fill, backdrop(p)]}>
        <Text style={{ color: p.text, padding: 20, paddingTop: 120 }}>Phase not found</Text>
      </View>
    );
  }

  const isDeleted = deleted.some((f) => f.id === phase.id);
  const setRole = (item: TaskItem, role: CrewRole) => update(withRole(overrides, item, defaultRole.get(item.id) ?? item.role, role));
  const deletePhase = () =>
    confirmAction(`Delete "${phase.name}"?`, "The phase leaves your procedures. You can restore it from the phase list.", "Delete", () => {
      update(withPhaseDeleted(overrides, phase.id));
      setEditing(false);
      if (onDeleted) onDeleted();
      else if (router.canGoBack()) router.back();
      else router.replace("/tasksharing");
    });
  const resetPhase = () =>
    confirmAction(`Reset "${phase.name}"?`, "Its roles, deleted actions and added actions go back to the default.", "Reset", () =>
      update(withPhaseReset(overrides, basePhase))
    );
  const toolButton = (symbol: React.ComponentProps<typeof SymbolView>["name"], label: string, onPress: () => void, tint?: string) => (
    <GlassButton onPress={onPress} radius={17} tint={tint} style={styles.tool} accessibilityLabel={label}>
      <SymbolView name={symbol} size={13} tintColor={tint ? HOME.onAccent : p.blue} weight="semibold" />
      <Text style={[styles.toolText, { color: tint ? HOME.onAccent : p.text }]}>{label}</Text>
    </GlassButton>
  );

  return (
    <ScrollView style={embedded ? null : backdrop(p)} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.toolbar}>
        {!editing && toolButton("hand.tap", "Practice", () => router.push({ pathname: "/tasksharing/practice", params: { phaseId } }))}
        {!editing && toolButton("questionmark.bubble", "Quiz", () => router.push({ pathname: "/tasksharing/quiz", params: { phaseId } }))}
        {editing && changes > 0 && (
          <Text style={[styles.changes, { color: p.secondary }]}>
            {changes} change{changes === 1 ? "" : "s"} from the default
          </Text>
        )}
        <View style={styles.fill} />
        {toolButton(editing ? "checkmark" : "pencil", editing ? "Done" : "Edit", () => {
          setEditing((e) => !e);
          setAdding(null);
        }, editing ? p.blue : undefined)}
      </View>

      {phase.sections.map((section) => {
        const cm = section.roleLabeling === "CM1_CM2";
        const lastDefault = basePhase.sections.find((s) => s.id === section.id)?.items.at(-1)?.id ?? null;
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
                  <View key={item.id} style={item.deleted && styles.deletedRow}>
                    {item.condition && (
                      <View style={[styles.condition, { backgroundColor: p.yellowFill }]}>
                        <Text style={[styles.conditionText, { color: p.yellow }]}>{item.condition}</Text>
                      </View>
                    )}
                    <View style={styles.itemRow}>
                      <View style={styles.roleColumn}>{!item.deleted && dot(p, left || both, both, p.blue)}</View>
                      <View style={styles.actionColumn}>
                        <Text style={[styles.action, { color: p.text }, item.deleted && styles.struck]} numberOfLines={2}>
                          {item.action}
                        </Text>
                        {item.value ? <Text style={[styles.value, { color: p.blue }, item.deleted && styles.struck]}>{item.value}</Text> : null}
                        {item.custom && !editing && (
                          <Text style={[styles.customText, { color: p.secondary }]}>{item.custom === "added" ? "Added by you" : "Role changed by you"}</Text>
                        )}
                        {editing && !item.deleted && (
                          <View style={styles.editRow}>
                            <RoleSegment labeling={section.roleLabeling} value={item.role} onChange={(r) => setRole(item, r)} colors={editorColors} />
                            {item.custom && (
                              <Text style={[styles.customText, { color: p.secondary }]}>{item.custom === "added" ? "added" : "changed"}</Text>
                            )}
                          </View>
                        )}
                      </View>
                      <View style={styles.roleColumn}>
                        {editing ? (
                          item.deleted ? (
                            <Pressable onPress={() => update(withItemRestored(overrides, item.id))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Restore">
                              <SymbolView name="arrow.uturn.backward.circle" size={24} tintColor={p.blue} />
                            </Pressable>
                          ) : (
                            <Pressable onPress={() => update(withItemDeleted(overrides, item))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete">
                              <SymbolView name="minus.circle" size={24} tintColor={p.red} />
                            </Pressable>
                          )
                        ) : (
                          dot(p, right || both, both, p.orange)
                        )}
                      </View>
                      {(idx < section.items.length - 1 || editing) && <View style={[styles.separator, { backgroundColor: p.separator }]} />}
                    </View>
                  </View>
                );
              })}

              {editing &&
                (adding === section.id ? (
                  <AddActionForm
                    labeling={section.roleLabeling}
                    colors={editorColors}
                    onCancel={() => setAdding(null)}
                    onAdd={(item) => {
                      update(withAdded(overrides, { sectionId: section.id, after: lastDefault, ...item }));
                      setAdding(null);
                    }}
                  />
                ) : (
                  <Pressable style={styles.addRow} onPress={() => setAdding(section.id)} accessibilityRole="button">
                    <SymbolView name="plus.circle.fill" size={20} tintColor={p.blue} />
                    <Text style={[styles.addText, { color: p.blue }]}>Add action</Text>
                  </Pressable>
                ))}
            </Glass>
          </View>
        );
      })}

      {editing && (
        <View style={styles.phaseActions}>
          {changes > 0 && (
            <GlassButton onPress={resetPhase} radius={22} style={styles.phaseAction} accessibilityLabel="Reset this phase">
              <SymbolView name="arrow.counterclockwise" size={16} tintColor={p.blue} weight="semibold" />
              <Text style={[styles.phaseActionText, { color: p.blue }]}>Reset this phase to the default</Text>
            </GlassButton>
          )}
          {isDeleted ? (
            <GlassButton onPress={() => update(withPhaseRestored(overrides, phase.id))} radius={22} style={styles.phaseAction} accessibilityLabel="Restore this phase">
              <SymbolView name="arrow.uturn.backward" size={16} tintColor={p.blue} weight="semibold" />
              <Text style={[styles.phaseActionText, { color: p.blue }]}>Restore this deleted phase</Text>
            </GlassButton>
          ) : (
            <GlassButton onPress={deletePhase} radius={22} style={styles.phaseAction} accessibilityLabel="Delete this phase">
              <SymbolView name="trash" size={16} tintColor={p.red} weight="semibold" />
              <Text style={[styles.phaseActionText, { color: p.red }]}>Delete this phase</Text>
            </GlassButton>
          )}
        </View>
      )}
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
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
    paddingTop: 10,
  },
  tool: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 34,
  },
  toolText: {
    fontSize: 14,
    fontWeight: "600",
  },
  changes: {
    fontSize: 13,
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
    color: HOME.onAccent,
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
  deletedRow: {
    opacity: 0.55,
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
  struck: {
    textDecorationLine: "line-through",
  },
  customText: {
    fontSize: 11,
    fontStyle: "italic",
    marginTop: 2,
  },
  editRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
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
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  addText: {
    fontSize: 15,
    fontWeight: "600",
  },
  phaseActions: {
    marginTop: 28,
    gap: 10,
  },
  phaseAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
  },
  phaseActionText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
