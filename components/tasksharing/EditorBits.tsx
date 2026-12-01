// The editor's controls, shared by the two Browse screens (the default one
// and the iOS twin), each passing its own colours: the three-way role
// choice for an action, and the form that adds an action to a section.
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { roleOptions, type AddedItem } from "./procedures";

export type EditorColors = {
  text: string;
  secondary: string;
  field: string; // an input's or an unselected segment's background
  border: string;
  accent: string; // the selected segment and the Add button
  onAccent: string;
};

export function RoleSegment({
  labeling,
  value,
  onChange,
  colors,
}: {
  labeling: RoleLabeling;
  value: CrewRole;
  onChange: (role: CrewRole) => void;
  colors: EditorColors;
}) {
  return (
    <View style={[styles.segment, { borderColor: colors.border, backgroundColor: colors.field }]}>
      {roleOptions(labeling).map((role) => {
        const on = role === value;
        return (
          <Pressable
            key={role}
            onPress={() => onChange(role)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.segmentItem, on && { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.segmentText, { color: on ? colors.onAccent : colors.secondary }]}>{role === "BOTH" ? "Both" : role}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// A new action for a section: what is done, the response, an optional
// condition line, and who does it.
export function AddActionForm({
  labeling,
  colors,
  onAdd,
  onCancel,
}: {
  labeling: RoleLabeling;
  colors: EditorColors;
  onAdd: (item: Pick<AddedItem, "action" | "value" | "role" | "condition">) => void;
  onCancel: () => void;
}) {
  const [action, setAction] = useState("");
  const [value, setValue] = useState("");
  const [condition, setCondition] = useState("");
  const [role, setRole] = useState<CrewRole>(roleOptions(labeling)[0]);
  const ready = action.trim().length > 0;
  const input = [styles.input, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }];
  return (
    <View style={styles.form}>
      <TextInput
        style={input}
        value={action}
        onChangeText={setAction}
        placeholder="Action (e.g. TAXI LIGHT)"
        placeholderTextColor={colors.secondary}
        autoCapitalize="characters"
        autoFocus
      />
      <TextInput
        style={input}
        value={value}
        onChangeText={setValue}
        placeholder="Response (e.g. ON)"
        placeholderTextColor={colors.secondary}
        autoCapitalize="characters"
      />
      <TextInput
        style={input}
        value={condition}
        onChangeText={setCondition}
        placeholder="Condition, if any (e.g. At night)"
        placeholderTextColor={colors.secondary}
      />
      <View style={styles.formRow}>
        <RoleSegment labeling={labeling} value={role} onChange={setRole} colors={colors} />
        <View style={styles.formButtons}>
          <Pressable onPress={onCancel} accessibilityRole="button" style={styles.formButton}>
            <Text style={[styles.formButtonText, { color: colors.secondary }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              ready &&
              onAdd({
                action: action.trim().toUpperCase(),
                value: value.trim().toUpperCase(),
                role,
                ...(condition.trim() ? { condition: condition.trim() } : {}),
              })
            }
            disabled={!ready}
            accessibilityRole="button"
            style={[styles.formButton, styles.addButton, { backgroundColor: colors.accent, opacity: ready ? 1 : 0.4 }]}
          >
            <Text style={[styles.formButtonText, { color: colors.onAccent }]}>Add</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 9,
    padding: 2,
    alignSelf: "flex-start",
  },
  // 44 pt to touch (1 Dec 2026, the design critique's batch D: 26 pt).
  segmentItem: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 7,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
  },
  form: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  formButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  formButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
  },
  addButton: {
    minWidth: 64,
    alignItems: "center",
  },
  formButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
