import React from "react";
import { Pressable, StyleSheet } from "react-native";

import { GoldTextInput } from "@/common/components/ui/GoldTextInput";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";

import type { TextInputProps } from "react-native";

// --- Types ---
type VisibilityToggleProps = { isVisible: boolean; onToggle: () => void };

type PasswordFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  isVisible: boolean;
  onToggleVisible?: () => void;
  textContentType?: TextInputProps["textContentType"];
  onSubmitEditing?: TextInputProps["onSubmitEditing"];
};

// --- Sub-components ---
function VisibilityToggle({ isVisible, onToggle }: VisibilityToggleProps) {
  return (
    <Pressable onPress={onToggle} hitSlop={10} accessibilityRole="button">
      <ThemedText style={styles.toggle} color={colors.brandDeep}>
        {isVisible ? "Hide" : "Show"}
      </ThemedText>
    </Pressable>
  );
}

// --- Main component ---
export function PasswordField({ label, value, onChangeText, isVisible, onToggleVisible, textContentType, onSubmitEditing }: PasswordFieldProps) {
  return (
    <GoldTextInput
      variant="underline"
      label={label}
      secureTextEntry={!isVisible}
      autoCapitalize="none"
      autoCorrect={false}
      textContentType={textContentType}
      value={value}
      onChangeText={onChangeText}
      onSubmitEditing={onSubmitEditing}
      right={onToggleVisible ? <VisibilityToggle isVisible={isVisible} onToggle={onToggleVisible} /> : undefined}
      containerStyle={styles.field}
    />
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.xxl, paddingHorizontal: spacing.xs },
  toggle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, paddingVertical: spacing.xs },
});
