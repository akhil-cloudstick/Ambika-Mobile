import React from "react";
import { View, StyleSheet } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { Dropdown } from "@/common/components/ui/Dropdown";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";
import { STATE_META, dayMonth, dueLabel, loanState, money } from "@/common/utils/loanDisplay";
import { amountDue, dueNote } from "@/modules/payments/utils/paymentDue";

import type { DropdownOption } from "@/common/components/ui/Dropdown";
import type { Loan } from "@/common/types/loan-types";

type PayTowardsCardProps = {
  loans: Loan[];
  selected: Loan | null;
  isLoading: boolean;
  onSelect: (loanId: number) => void;
  onPay: () => void;
};

function toOption(l: Loan): DropdownOption<number> {
  const s = loanState(l);
  return {
    value: l.id,
    title: l.loanNumber,
    subtitle: s === "over" ? dueLabel(l) : `${s === "soon" ? "Due" : "Next due"} ${dayMonth(l.dueDate)}`,
    dot: STATE_META[s].dot,
    trailing: money(amountDue(l)),
    group: "Your active loans",
  };
}

export function PayTowardsCard({ loans, selected, isLoading, onSelect, onPay }: PayTowardsCardProps) {
  const options = loans.map(toOption);
  const isEmpty = !isLoading && loans.length === 0;

  return (
    <Card style={styles.card}>
      <Dropdown
        label="Pay towards"
        options={options}
        value={selected?.id ?? null}
        onChange={onSelect}
        loading={isLoading}
        placeholder={isLoading ? "Loading your loans…" : "No loans to pay"}
      />
      {isEmpty ? (
        <EmptyState title="No loans to pay" message="You have no open loans right now." icon="coin" style={styles.empty} />
      ) : null}
      {selected ? (
        <>
          <View style={styles.dueBlock}>
            <ThemedText style={styles.lbl} color={colors.muted}>
              Amount due
            </ThemedText>
            <ThemedText style={styles.due}>{money(amountDue(selected))}</ThemedText>
            <ThemedText variant="small" color={loanState(selected) === "over" ? colors.red : colors.muted}>
              {dueNote(selected)}
            </ThemedText>
          </View>
          <GoldButton title={`Pay ${money(amountDue(selected))}`} onPress={onPay} />
          <View style={styles.secure}>
            <Icon name="lock" size={14} color={colors.muted} />
            <ThemedText variant="small" color={colors.muted}>
              Secured by Razorpay · UPI, cards, net banking
            </ThemedText>
          </View>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lgPlus },
  lbl: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  dueBlock: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.lg },
  empty: {
    borderWidth: 0,
    borderTopWidth: 1,
    borderRadius: 0,
    paddingTop: spacing.lg,
    paddingBottom: 0,
    paddingHorizontal: 0,
    marginTop: spacing.lg,
    marginBottom: 0,
  },
  due: { fontSize: fontSize.display, fontWeight: fontWeight.heavy, letterSpacing: -1, marginTop: spacing.xxs },
  secure: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, marginTop: spacing.smPlus },
});
