import React from "react";
import { View, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { money, shortDate } from "@/common/utils/loanDisplay";

import type { LoanPayment } from "@/common/types/payment-types";

type LastPaymentTileProps = {
  payment: LoanPayment;
};

export function LastPaymentTile({ payment }: LastPaymentTileProps) {
  return (
    <View style={styles.tile}>
      <View style={styles.icon}>
        <Icon name="check" size={18} color={colors.green} strokeWidth={2.2} />
      </View>
      <View style={styles.body}>
        <ThemedText style={styles.lbl} color={colors.muted}>
          Last payment
        </ThemedText>
        <ThemedText style={styles.amount}>{money(payment.amount)}</ThemedText>
      </View>
      <ThemedText variant="small" color={colors.muted} style={styles.meta}>
        {shortDate(payment.paidOn)}
        {"\n"}
        {payment.method}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.tile,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.mdPlus,
    marginBottom: spacing.md,
  },
  icon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.greenBg, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  lbl: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  amount: { fontSize: fontSize.xl, fontWeight: fontWeight.heavy, marginTop: spacing.hairline },
  meta: { textAlign: "right" },
});
