// A phase's crew duties: each section with its two role columns, from the
// user's procedures (the Airbus default with their changes, stores.ts).
// Edit turns the screen into the editor: who does each action (a
// three-way choice under it), delete and restore actions, add an action
// at the end of a section, reset the phase to the default, or delete the
// whole phase. Items that differ from the default are marked. The iOS twin
// is BrowseScreen.ios.tsx.
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useColorScheme } from "@/components/ui/scheme";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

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
import { alpha, HOME, INK, MONO, ROLE_TINT } from "@/components/flightgame/theme";
import { Card } from "@/components/tester/Cards";

interface Props {
  phaseId: string;
}

export default function BrowseScreen({ phaseId }: Props) {
  const router = useRouter();
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<string | null>(null); // the section with the form open
  const { phases, deleted, overrides, base, update } = useProcedures(editing);
  const phase = phases.find((p) => p.id === phaseId) ?? deleted.find((p) => p.id === phaseId);
  const basePhase = base.find((p) => p.id === phaseId);
  // The default role of every default item, for "back to the default".
  const defaultRole = useMemo(() => {
    const m = new Map<string, CrewRole>();
    for (const s of basePhase?.sections ?? []) for (const i of s.items) m.set(i.id, i.role);
    return m;
  }, [basePhase]);
  const changes = basePhase ? changeCount(overrides, basePhase) : 0;
  const editorColors: EditorColors = {
    text: colors.text,
    secondary: colors.secondaryText,
    field: HOME.field,
    accent: colors.accent,
    onAccent: HOME.onAccent,
  };

  if (!phase || !basePhase) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <Text style={{ color: colors.text, padding: 20 }}>Phase not found</Text>
      </View>
    );
  }

  const isDeleted = deleted.some((p) => p.id === phase.id);
  const setRole = (item: TaskItem, role: CrewRole) => update(withRole(overrides, item, defaultRole.get(item.id) ?? item.role, role));
  const deletePhase = () =>
    confirmAction(`Delete "${phase.name}"?`, "The phase leaves your procedures. You can restore it from the phase list.", "Delete", () => {
      update(withPhaseDeleted(overrides, phase.id));
      setEditing(false);
      // Back to the list (opened fresh, as a web page, there is nothing to go back to).
      if (router.canGoBack()) router.back();
      else router.replace("/tasksharing");
    });
  const resetPhase = () =>
    confirmAction(`Reset "${phase.name}"?`, "Its roles, deleted actions and added actions go back to the default.", "Reset", () =>
      update(withPhaseReset(overrides, basePhase))
    );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bg }]} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      {/* Practise or quiz this phase; Edit turns the editor on. */}
      <View style={styles.toolbar}>
        {!editing && (
          <>
            <Pressable
              style={[styles.toolButton, { backgroundColor: HOME.field }]}
              onPress={() => router.push({ pathname: "/tasksharing/practice", params: { phaseId } })}
              accessibilityRole="button"
            >
              <MaterialIcons name="touch-app" size={18} color={colors.text} />
              <Text style={[styles.toolText, { color: colors.text }]}>Practice</Text>
            </Pressable>
            <Pressable
              style={[styles.toolButton, { backgroundColor: HOME.field }]}
              onPress={() => router.push({ pathname: "/tasksharing/quiz", params: { phaseId } })}
              accessibilityRole="button"
            >
              <MaterialIcons name="quiz" size={18} color={colors.text} />
              <Text style={[styles.toolText, { color: colors.text }]}>Quiz</Text>
            </Pressable>
          </>
        )}
        {editing && changes > 0 && (
          <Text style={[styles.changes, { color: colors.secondaryText }]}>
            {changes} change{changes === 1 ? "" : "s"} from the default
          </Text>
        )}
        <View style={styles.spacer} />
        <Pressable
          style={[styles.toolButton, { backgroundColor: editing ? colors.accent : HOME.field }]}
          onPress={() => {
            setEditing((e) => !e);
            setAdding(null);
          }}
          accessibilityRole="button"
        >
          <MaterialIcons name={editing ? "check" : "edit"} size={18} color={editing ? HOME.onAccent : colors.text} />
          <Text style={[styles.toolText, { color: editing ? HOME.onAccent : colors.text }]}>{editing ? "Done" : "Edit"}</Text>
        </Pressable>
      </View>

      {phase.sections.map((section) => {
        const leftLabel = section.roleLabeling === "CM1_CM2" ? "CM1" : "PF";
        const rightLabel = section.roleLabeling === "CM1_CM2" ? "CM2" : "PM";
        const lastDefault = basePhase.sections.find((s) => s.id === section.id)?.items.at(-1)?.id ?? null;

        return (
          <View key={section.id}>
            <Text style={styles.sectionTitle}>{section.title}</Text>

            <Card>
              {/* Column headers */}
              <View style={[styles.headerRow, { borderBottomColor: colors.separator }]}>
                <View style={styles.roleColumn}>
                  <View style={[styles.roleBadge, { backgroundColor: colors.leftBadge }]}>
                    <Text style={styles.roleBadgeText}>{leftLabel}</Text>
                  </View>
                </View>
                <View style={styles.actionColumn}>
                  <Text style={[styles.headerActionText, { color: colors.secondaryText }]}>Action</Text>
                </View>
                <View style={styles.roleColumn}>
                  <View style={[styles.roleBadge, { backgroundColor: colors.rightBadge }]}>
                    <Text style={styles.roleBadgeText}>{rightLabel}</Text>
                  </View>
                </View>
              </View>

              {/* Task items */}
              {section.items.map((item, idx) => {
                const isLeft = item.role === "CM1" || item.role === "PF";
                const isRight = item.role === "CM2" || item.role === "PM";
                const isBoth = item.role === "BOTH";
                const last = idx === section.items.length - 1;

                return (
                  <View key={item.id}>
                    {item.condition && (
                      <View style={[styles.conditionRow, { backgroundColor: colors.conditionBg }]}>
                        <Text style={[styles.conditionText, { color: colors.conditionText }]}>{item.condition}</Text>
                      </View>
                    )}
                    <View
                      style={[
                        styles.itemRow,
                        {
                          borderBottomColor: colors.separator,
                          borderBottomWidth: last && !editing ? 0 : StyleSheet.hairlineWidth,
                        },
                        item.deleted && styles.deletedRow,
                      ]}
                    >
                      {/* Left indicator */}
                      <View style={styles.roleColumn}>
                        {(isLeft || isBoth) && !item.deleted && (
                          <View style={[styles.roleIndicator, { backgroundColor: isBoth ? colors.bothBadge : colors.leftBadge }]} />
                        )}
                      </View>

                      {/* Action + Value */}
                      <View style={styles.actionColumn}>
                        <Text style={[styles.actionText, { color: colors.text }, item.deleted && styles.struck]} numberOfLines={2}>
                          {item.action}
                        </Text>
                        {item.value ? (
                          <Text style={[styles.valueText, { color: colors.valueText }, item.deleted && styles.struck]}>{item.value}</Text>
                        ) : null}
                        {item.custom && !editing && (
                          <Text style={[styles.customText, { color: colors.secondaryText }]}>
                            {item.custom === "added" ? "Added by you" : "Role changed by you"}
                          </Text>
                        )}
                        {editing && !item.deleted && (
                          <View style={styles.editRow}>
                            <RoleSegment labeling={section.roleLabeling} value={item.role} onChange={(r) => setRole(item, r)} colors={editorColors} />
                            {item.custom && (
                              <Text style={[styles.customText, { color: colors.secondaryText }]}>{item.custom === "added" ? "added" : "changed"}</Text>
                            )}
                          </View>
                        )}
                      </View>

                      {/* Right indicator, or the editor's delete / restore */}
                      <View style={styles.roleColumn}>
                        {editing ? (
                          item.deleted ? (
                            <Pressable onPress={() => update(withItemRestored(overrides, item.id))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Restore">
                              <MaterialIcons name="undo" size={24} color={colors.text} />
                            </Pressable>
                          ) : (
                            <Pressable onPress={() => update(withItemDeleted(overrides, item))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete">
                              <MaterialIcons name="remove-circle-outline" size={24} color={colors.destructive} />
                            </Pressable>
                          )
                        ) : (
                          (isRight || isBoth) && (
                            <View style={[styles.roleIndicator, { backgroundColor: isBoth ? colors.bothBadge : colors.rightBadge }]} />
                          )
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}

              {editing &&
                (adding === section.id ? (
                  <View>
                    <AddActionForm
                      labeling={section.roleLabeling}
                      colors={editorColors}
                      onCancel={() => setAdding(null)}
                      onAdd={(item) => {
                        update(withAdded(overrides, { sectionId: section.id, after: lastDefault, ...item }));
                        setAdding(null);
                      }}
                    />
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [styles.addRow, pressed && { backgroundColor: HOME.cardPressed }]}
                    onPress={() => setAdding(section.id)}
                    accessibilityRole="button"
                  >
                    <MaterialIcons name="add-circle-outline" size={22} color={colors.text} />
                    <Text style={[styles.addText, { color: colors.text }]}>Add action</Text>
                  </Pressable>
                ))}
            </Card>
          </View>
        );
      })}

      {editing && (
        <View style={styles.phaseActions}>
          {changes > 0 && (
            <Pressable style={[styles.phaseAction, { backgroundColor: colors.card }]} onPress={resetPhase} accessibilityRole="button">
              <MaterialIcons name="restart-alt" size={22} color={colors.text} />
              <Text style={[styles.phaseActionText, { color: colors.text }]}>Reset this phase to the default</Text>
            </Pressable>
          )}
          {isDeleted ? (
            <Pressable
              style={[styles.phaseAction, { backgroundColor: colors.card }]}
              onPress={() => update(withPhaseRestored(overrides, phase.id))}
              accessibilityRole="button"
            >
              <MaterialIcons name="undo" size={22} color={colors.text} />
              <Text style={[styles.phaseActionText, { color: colors.text }]}>Restore this deleted phase</Text>
            </Pressable>
          ) : (
            <Pressable style={[styles.phaseAction, { backgroundColor: colors.card }]} onPress={deletePhase} accessibilityRole="button">
              <MaterialIcons name="delete-outline" size={20} color={colors.destructive} />
              <Text style={[styles.phaseActionText, { color: colors.destructive }]}>Delete this phase</Text>
            </Pressable>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  separator: "#c6c6c8",
  accent: "#007AFF",
  leftBadge: "#007AFF",
  rightBadge: "#FF9500",
  bothBadge: "#34C759",
  valueText: "#007AFF",
  destructive: "#FF3B30",
  conditionBg: "#fff3cd",
  conditionText: "#856404",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.card,
  text: HOME.text,
  secondaryText: HOME.text2,
  separator: HOME.edge,
  accent: HOME.accent,
  leftBadge: ROLE_TINT.left,
  rightBadge: ROLE_TINT.right,
  bothBadge: ROLE_TINT.both,
  valueText: HOME.text2,
  destructive: HOME.red,
  conditionBg: alpha(HOME.orange, 0.14),
  conditionText: HOME.orange,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
  },
  spacer: {
    flex: 1,
  },
  toolButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  toolText: {
    fontSize: 16,
    fontWeight: "500",
  },
  changes: {
    fontSize: 15,
  },
  sectionTitle: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    paddingHorizontal: 4,
    paddingTop: 28,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerActionText: {
    fontSize: 15,
    textAlign: "center",
  },
  roleColumn: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  actionColumn: {
    flex: 1,
    paddingHorizontal: 8,
  },
  roleBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleBadgeText: {
    color: HOME.onAccent,
    fontSize: 12,
    fontWeight: "700",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    minHeight: 56,
  },
  deletedRow: {
    opacity: 0.55,
  },
  roleIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  actionText: {
    fontSize: 15,
    fontWeight: "500",
    fontFamily: MONO,
  },
  valueText: {
    fontSize: 15,
    marginTop: 2,
  },
  struck: {
    textDecorationLine: "line-through",
  },
  customText: {
    fontSize: 13,
    marginTop: 2,
  },
  editRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 20,
  },
  addText: {
    fontSize: 17,
    fontWeight: "500",
  },
  phaseActions: {
    marginTop: 28,
    gap: 12,
  },
  phaseAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: INK.pillHeight,
    borderRadius: INK.pillHeight / 2,
  },
  phaseActionText: {
    fontSize: 17,
    fontWeight: "600",
  },
  conditionRow: {
    paddingVertical: 6,
    paddingHorizontal: 20,
  },
  conditionText: {
    fontSize: 13,
    fontWeight: "600",
  },
  content: {
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingBottom: 40,
  },
});
