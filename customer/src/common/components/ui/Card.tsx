import React from "react";
import { View, StyleSheet } from "react-native";

import { colors, radius, spacing } from "@/common/theme/tokens";

import type { StyleProp, ViewStyle } from "react-native";

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Kept for call-site compatibility; the redesign uses one solid white card everywhere. */
  blur?: boolean;
};

export function Card({ children, style }: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lgPlus,
    marginBottom: spacing.md,
  },
});
