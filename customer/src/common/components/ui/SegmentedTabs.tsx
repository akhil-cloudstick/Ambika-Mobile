import React from "react";
import { View, Pressable, StyleSheet } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { shadow } from "@/common/theme/shadows";
import { colors, fontSize, fontWeight, radius, sizes, spacing } from "@/common/theme/tokens";

const TAB_HEIGHT = 40;
const TAB_HIT_SLOP = { top: (sizes.touch - TAB_HEIGHT) / 2, bottom: (sizes.touch - TAB_HEIGHT) / 2 };

type Props<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
};

// Grey track with a raised white pill on the selected option (Loan detail tabs, gold-rate range).
export function SegmentedTabs<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((o) => {
        const isSelected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            hitSlop={TAB_HIT_SLOP}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            style={[styles.tab, isSelected && styles.tabOn]}
          >
            <ThemedText style={styles.label} color={isSelected ? colors.ink : colors.muted}>
              {o.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    gap: spacing.xxs,
    padding: spacing.xxs,
    borderRadius: radius.xl,
    backgroundColor: colors.track,
    marginBottom: spacing.md,
  },
  tab: { flex: 1, height: TAB_HEIGHT, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  tabOn: { backgroundColor: colors.card, ...shadow("sm") },
  label: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
});
