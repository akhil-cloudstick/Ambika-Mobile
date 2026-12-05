import React from "react";
import { Pressable, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

type Props = { icon: string; label: string; onPress: () => void; primary?: boolean; disabled?: boolean };

// One of the three Pay / Extend / Release buttons under a loan card.
export function ActionTile({ icon, label, onPress, primary, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.tile, primary && styles.primary, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <Icon name={icon} size={20} color={primary ? colors.white : colors.brandDeep} />
      <ThemedText style={styles.label} color={primary ? colors.white : colors.ink} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    height: 68,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxs,
    paddingHorizontal: spacing.xxs,
  },
  primary: { backgroundColor: colors.brandDeep, borderColor: colors.brandDeep },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  label: { fontSize: fontSize.md, fontWeight: fontWeight.heavy },
});
