import React from "react";
import { StyleSheet } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, spacing } from "@/common/theme/tokens";

type AuthFormErrorProps = { message: string | null };

export function AuthFormError({ message }: AuthFormErrorProps) {
  if (!message) return null;

  return (
    <ThemedText variant="small" color={colors.red} style={styles.error} accessibilityLiveRegion="polite">
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  error: { paddingHorizontal: spacing.xs, marginTop: spacing.md },
});
