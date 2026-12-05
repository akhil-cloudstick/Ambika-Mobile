import React from "react";
import { View, Pressable, ActivityIndicator, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { dayMonth, money, shortDate } from "@/common/utils/loanDisplay";

import type { LoanPayment } from "@/common/types/payment-types";

type PaymentHistoryRowProps = {
  payment: LoanPayment;
  /** Set on the first payment of a month; drawn as the month heading above the row. */
  monthLabel?: string;
  isLastOfMonth: boolean;
  isDownloading: boolean;
  onPress: (payment: LoanPayment) => void;
};

// Rows of one month share a single white card: rounded top on the first, rounded bottom on the last.
export function PaymentHistoryRow({ payment, monthLabel, isLastOfMonth, isDownloading, onPress }: PaymentHistoryRowProps) {
  return (
    <>
      {monthLabel ? (
        <ThemedText style={styles.month} color={colors.muted}>
          {monthLabel.toUpperCase()}
        </ThemedText>
      ) : null}
      <Pressable
        onPress={() => onPress(payment)}
        disabled={isDownloading}
        accessibilityRole="button"
        accessibilityLabel={`${payment.type} ${money(payment.amount)} on ${shortDate(payment.paidOn)}, download receipt`}
        style={[styles.row, !!monthLabel && styles.rowFirst, isLastOfMonth && styles.rowLast]}
      >
        <View style={styles.icon}>
          <Icon name="arrowUp" size={18} color={colors.brandDeep} />
        </View>
        <View style={styles.body}>
          <ThemedText style={styles.title}>{payment.type}</ThemedText>
          <ThemedText variant="small" color={colors.muted} numberOfLines={1}>
            {payment.loanNumber ?? `Loan #${payment.loanId}`} · {payment.method}
          </ThemedText>
        </View>
        <View style={styles.trailing}>
          <ThemedText style={styles.amount}>{money(payment.amount)}</ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            {dayMonth(payment.paidOn)}
          </ThemedText>
        </View>
        {isDownloading ? (
          <ActivityIndicator color={colors.brand} size="small" style={styles.spinner} />
        ) : (
          <Icon name="download" size={18} color={colors.muted} />
        )}
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  month: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.xxs,
    marginTop: spacing.mdPlus,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  rowLast: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  icon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.brandPale, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, minWidth: 0 },
  title: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  trailing: { alignItems: "flex-end" },
  amount: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  spinner: { width: 20 },
});
