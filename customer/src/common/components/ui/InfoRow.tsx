import React from "react";
import { View, StyleSheet } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";

type Props = {
  label: string;
  value?: string;
  /** Right-hand content instead of a plain value (a chip, a toggle…). */
  children?: React.ReactNode;
  valueColor?: string;
  strong?: boolean;
  /** Drop the hairline under the last row of a card. */
  last?: boolean;
};

// A label/value line inside a card.
export function InfoRow({ label, value, children, valueColor, strong, last }: Props) {
  return (
    <View style={[styles.row, last && styles.last]}>
      <ThemedText style={[styles.label, strong && styles.labelStrong]} color={strong ? colors.ink : colors.muted}>
        {label}
      </ThemedText>
      {children ?? (
        <ThemedText style={[styles.value, strong && styles.valueStrong]} color={valueColor ?? colors.ink}>
          {value}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  last: { borderBottomWidth: 0 },
  label: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  labelStrong: { fontWeight: fontWeight.heavy },
  value: { fontSize: fontSize.base, fontWeight: fontWeight.bold, flexShrink: 1, textAlign: "right" },
  valueStrong: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
});
