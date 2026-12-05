import React from "react";
import { Pressable, View, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { STATE_META, closedAmountText, loanState, money, outstandingOf, shortDate, statusChip } from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

type Props = { loan: Loan; onPress: () => void };

// One compact row of the My loans list; tapping it rises the loan's actions sheet.
export function LoanRow({ loan, onPress }: Props) {
  const state = loanState(loan);
  const m = STATE_META[state];
  const chip = statusChip(loan);
  const isClosed = state === "closed";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Loan ${loan.loanNumber}, ${chip.label}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.dot, { backgroundColor: m.dot }]} />
      <View style={styles.body}>
        <ThemedText style={styles.number} numberOfLines={1}>
          {loan.loanNumber}
        </ThemedText>
        <ThemedText variant="small" color={colors.muted} numberOfLines={1}>
          {isClosed ? `${chip.label} · ${shortDate(loan.dueDate)}` : `Due ${shortDate(loan.dueDate)}`}
        </ThemedText>
      </View>
      <View style={styles.end}>
        <ThemedText style={styles.amount} color={isClosed ? colors.muted : colors.ink} numberOfLines={1}>
          {isClosed ? closedAmountText(loan) : money(outstandingOf(loan))}
        </ThemedText>
        <StatusChip label={chip.label} tone={chip.tone} style={styles.chip} />
      </View>
      <Icon name="chevronRight" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.7 },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  body: { flex: 1 },
  number: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  end: { alignItems: "flex-end", gap: spacing.xxs },
  amount: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  chip: { alignSelf: "flex-end" },
});
