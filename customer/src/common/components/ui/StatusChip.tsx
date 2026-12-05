import React from "react";
import { View, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { statusColors } from "@/common/utils/statusColors";

import type { StyleProp, ViewStyle } from "react-native";
import type { StatusTone } from "@/common/utils/statusColors";

type Props = { label: string; tone: StatusTone; icon?: string; style?: StyleProp<ViewStyle> };

// The small rounded status label (Overdue / Due soon / Active / Verified …).
export function StatusChip({ label, tone, icon, style }: Props) {
  const toneColors = statusColors(tone);

  return (
    <View style={[styles.chip, { backgroundColor: toneColors.bg }, style]}>
      {icon ? <Icon name={icon} size={12} color={toneColors.fg} strokeWidth={2.4} /> : null}
      <ThemedText style={styles.text} color={toneColors.fg} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
  text: { fontSize: fontSize.xs, fontWeight: fontWeight.heavy },
});
