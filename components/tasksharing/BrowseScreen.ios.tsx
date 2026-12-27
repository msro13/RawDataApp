// A phase's crew duties on iOS: the same content and editor as
// BrowseScreen.tsx (the user's procedures, Edit to change who does an
// action, delete, restore and add actions, reset or delete the phase),
// each section a card with the two roles' columns. Embedded:
// beside the iPad's phase sidebar, on its backdrop, where a deleted phase
// hands back to the list (onDeleted) instead of going back.
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { SFSymbol } from "expo-symbols";

import { InkPanel, backdrop, usePalette } from "@/components/ios/Glass";
import { NativeButton } from "@/components/ios/NativeButton";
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
import { lookStyles, useLook } from "@/components/ui/scheme";

interface Props {
  phaseId: string;
  embedded?: boolean;
  onDeleted?: () => void;
}

function Role({ label, color }: { label: string; color: string }) {
  const styles = useStyles();
  return (
    <View style={[styles.role, { backgroundColor: color }]}>
      <Text style={styles.roleText}>{label}</Text>
    </View>
  );
}

function RoleDot({ show, both, color }: { show: boolean; both: boolean; color: string }) {
  const p = usePalette();
  const styles = useStyles();
  return show ? <View style={[styles.dot, { backgroundColor: both ? p.both : color }]} /> : null;
}

export default function BrowseScreen({ phaseId, embedded = false, onDeleted }: Props) {
  const { HOME } = useLook();
  const styles = useStyles();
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
  const editorColors: EditorColors = { text: p.text, secondary: p.secondary, field: p.fill, accent: p.blue, onAccent: HOME.onAccent };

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
  const toolButton = (symbol: SFSymbol, label: string, onPress: () => void, main = false) => (
    <NativeButton
      title={label}
      symbol={symbol}
      symbolSize={15}
      look={main ? "prominent" : "bordered"}
      color={main ? HOME.onAccent : p.text}
      text="callout"
      haptic
      onPress={onPress}
      style={styles.tool}
    />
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
        }, editing)}
      </View>

      {phase.sections.map((section) => {
        const cm = section.roleLabeling === "CM1_CM2";
        const lastDefault = basePhase.sections.find((s) => s.id === section.id)?.items.at(-1)?.id ?? null;
        return (
          <View key={section.id}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <InkPanel clip>
              <View style={[styles.headerRow, { borderBottomColor: p.separator }]}>
                <View style={styles.roleColumn}>
                  <Role label={cm ? "CM1" : "PF"} color={p.left} />
                </View>
                <Text style={[styles.headerAction, { color: p.secondary }]}>Action</Text>
                <View style={styles.roleColumn}>
                  <Role label={cm ? "CM2" : "PM"} color={p.right} />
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
                      <View style={styles.roleColumn}>{!item.deleted && <RoleDot show={left || both} both={both} color={p.left} />}</View>
                      <View style={styles.actionColumn}>
                        <Text style={[styles.action, { color: p.text }, item.deleted && styles.struck]} numberOfLines={2}>
                          {item.action}
                        </Text>
                        {item.value ? <Text style={[styles.value, { color: p.value }, item.deleted && styles.struck]}>{item.value}</Text> : null}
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
                            <NativeButton look="borderless" round symbol="arrow.uturn.backward.circle" symbolSize={24} weight="regular" color={p.text} label={`Restore ${item.action}`} onPress={() => update(withItemRestored(overrides, item.id))} style={styles.rowButton} />
                          ) : (
                            <NativeButton look="borderless" round symbol="minus.circle" symbolSize={24} weight="regular" color={p.red} label={`Delete ${item.action}`} onPress={() => update(withItemDeleted(overrides, item))} style={styles.rowButton} />
                          )
                        ) : (
                          <RoleDot show={right || both} both={both} color={p.right} />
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
                  <NativeButton title="Add action" look="borderless" symbol="plus.circle.fill" symbolSize={20} color={p.text} onPress={() => setAdding(section.id)} style={styles.addRow} />
                ))}
            </InkPanel>
          </View>
        );
      })}

      {editing && (
        <View style={styles.phaseActions}>
          {changes > 0 && (
            <NativeButton title="Reset this phase to the default" symbol="arrow.counterclockwise" symbolSize={16} haptic onPress={resetPhase} style={styles.phaseAction} />
          )}
          {isDeleted ? (
            <NativeButton title="Restore this deleted phase" symbol="arrow.uturn.backward" symbolSize={16} haptic onPress={() => update(withPhaseRestored(overrides, phase.id))} style={styles.phaseAction} />
          ) : (
            <NativeButton title="Delete this phase" symbol="trash" symbolSize={16} color={p.red} haptic onPress={deletePhase} style={styles.phaseAction} />
          )}
        </View>
      )}
    </ScrollView>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  tool: {
    height: 40,
    paddingHorizontal: 16,
  },
  rowButton: {
    width: 40,
    height: 40,
  },
  addRow: {
    minHeight: 56,
  },
  phaseAction: {
    height: INK.pillHeight,
  },
  fill: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingBottom: 40,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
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
  headerAction: {
    flex: 1,
    fontSize: 15,
    textAlign: "center",
  },
  roleColumn: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  role: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: {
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
  actionColumn: {
    flex: 1,
    paddingHorizontal: 6,
  },
  action: {
    fontSize: 15,
    fontWeight: "500",
    fontFamily: "Menlo",
  },
  value: {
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
    fontSize: 13,
    fontWeight: "600",
  },
  separator: {
    position: "absolute",
    left: 56,
    right: 16,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  phaseActions: {
    marginTop: 28,
    gap: 12,
  },
}));
