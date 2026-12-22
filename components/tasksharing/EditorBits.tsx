// The editor's controls, shared by the two Browse screens (the default one
// and the iOS twin), each passing its own colours: the three-way role
// choice for an action, and the form that adds an action to a section.
import React, { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { Segmented } from "@/components/tester/Segmented";
import { PillButton, TextLink } from "@/components/ui/Ink";
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { roleOptions, type AddedItem } from "./procedures";

export type EditorColors = {
  text: string;
  secondary: string;
  field: string; // an input's or an unselected segment's background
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
    <Segmented
      compact
      label="Who does it"
      options={roleOptions(labeling)}
      value={value}
      onChange={onChange}
      labelOf={(role) => (role === "BOTH" ? "Both" : role)}
    />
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
  const input = [styles.input, { color: colors.text, backgroundColor: colors.field}];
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
          <TextLink title="Cancel" strong tint={colors.secondary} onPress={onCancel} style={styles.formButton} />
          <PillButton
            small
            title="Add"
            disabled={!ready}
            onPress={() =>
              ready &&
              onAdd({
                action: action.trim().toUpperCase(),
                value: value.trim().toUpperCase(),
                role,
                ...(condition.trim() ? { condition: condition.trim() } : {}),
              })
            }
            style={styles.addButton}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formButton: {
    minHeight: 44,
    paddingHorizontal: 12,
  },
  addButton: {
    height: 44,
    minWidth: 72,
  },
  form: {
    gap: 10,
    padding: 16,
  },
  input: {
    borderRadius: 16,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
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
});
