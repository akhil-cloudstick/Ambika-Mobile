import React from "react";
import { Pressable, ActivityIndicator, StyleSheet, View } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, sizes, spacing } from "@/common/theme/tokens";

import type { StyleProp, ViewStyle } from "react-native";

type Variant = "primary" | "outline" | "dark" | "danger";

const FG: Record<Variant, string> = {
  primary: colors.white,
  outline: colors.ink,
  dark: colors.white,
  danger: colors.red,
};

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** primary = gold-deep pill; outline = white + hairline; dark = midnight (sign-in); danger = white, red text. */
  variant?: Variant;
  /** Optional glyph shown before the title (or after it, with iconRight). */
  icon?: string;
  iconRight?: boolean;
  size?: "md" | "sm";
  style?: StyleProp<ViewStyle>;
};

export function GoldButton({ title, onPress, disabled, loading, variant = "primary", icon, iconRight, size = "md", style }: Props) {
  const isDisabled = !!(disabled || loading);
  const isSmall = size === "sm";
  const fg = FG[variant];
  const iconColor = variant === "outline" ? colors.brandDeep : fg;
  const spinnerColor = variant === "outline" || variant === "danger" ? colors.brandDeep : colors.white;
  const glyph = icon ? <Icon name={icon} size={isSmall ? 16 : 18} color={iconColor} strokeWidth={1.9} /> : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      hitSlop={spacing.sm}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        isSmall && styles.sm,
        styles[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <View style={styles.inner}>
          {!iconRight ? glyph : null}
          <ThemedText style={[styles.title, isSmall && styles.titleSm]} color={fg} numberOfLines={1}>
            {title}
          </ThemedText>
          {iconRight ? glyph : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Stretch so the whole visible width accepts touches, not just the label-sized region.
  base: {
    height: sizes.control,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    alignSelf: "stretch",
  },
  sm: { height: sizes.touch, borderRadius: radius.pill, paddingHorizontal: spacing.lg },
  inner: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { fontWeight: fontWeight.heavy, fontSize: fontSize.body },
  titleSm: { fontSize: fontSize.md },
  primary: { backgroundColor: colors.brandDeep },
  outline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  dark: { backgroundColor: colors.night },
  danger: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.redBorder },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
});
