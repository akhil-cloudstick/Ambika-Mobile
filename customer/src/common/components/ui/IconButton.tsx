import React from "react";
import { Pressable, View, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";

import { colors, radius, sizes, spacing } from "@/common/theme/tokens";

import type { StyleProp, ViewStyle } from "react-native";

type Props = {
  icon: string;
  onPress: () => void;
  /** Required — icon-only buttons have no visible text for screen readers. */
  accessibilityLabel: string;
  /** Red dot in the corner (unread notifications). */
  badge?: boolean;
  size?: number;
  /** outline = white circle with hairline (headers); soft = grey circle (sheet close). */
  variant?: "outline" | "soft";
  style?: StyleProp<ViewStyle>;
};

// Round icon-only button: back, close, notifications bell.
export function IconButton({ icon, onPress, accessibilityLabel, badge, size = 44, variant = "outline", style }: Props) {
  const hitSlop = Math.max(spacing.xs, (sizes.touch - size) / 2);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size },
        variant === "outline" ? styles.outline : styles.soft,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Icon name={icon} size={18} color={colors.ink} strokeWidth={1.9} />
      {badge ? <View style={styles.badge} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  outline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  soft: { backgroundColor: colors.softer },
  pressed: { opacity: 0.8 },
  badge: {
    position: "absolute",
    top: spacing.smPlus,
    right: spacing.smPlus,
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.red,
    borderWidth: 2,
    borderColor: colors.card,
  },
});
