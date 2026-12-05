import React from "react";
import { View, StyleSheet } from "react-native";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { InfoRow } from "@/common/components/ui/InfoRow";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { ActionTile } from "@/modules/loans/components/ActionTile";

import { colors, spacing } from "@/common/theme/tokens";
import { closedAmountText, interestDueOf, isPendingApproval, loanState, money, outstandingOf, shortDate, statusChip } from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

type InfoRowSpec = [label: string, value: string, color?: string];

type Props = {
  loan: Loan | null;
  visible: boolean;
  onClose: () => void;
  onPay: () => void;
  onExtend: () => void;
  onRelease: () => void;
  onViewDetails: () => void;
};

function infoRowsFor(loan: Loan): InfoRowSpec[] {
  const state = loanState(loan);
  if (state === "over") {
    return [
      ["Amount due now", money(outstandingOf(loan)), colors.red],
      ["Was due", shortDate(loan.dueDate)],
      ["Opened", shortDate(loan.openedDate)],
    ];
  }
  if (state === "closed" || isPendingApproval(loan)) {
    return [
      ["Status", statusChip(loan).label],
      ["Due date", shortDate(loan.dueDate)],
      ["Opened", shortDate(loan.openedDate)],
    ];
  }
  return [
    ["Interest due now", money(interestDueOf(loan))],
    ["Next due date", shortDate(loan.dueDate), state === "soon" ? colors.amber : undefined],
    ["Opened", shortDate(loan.openedDate)],
  ];
}

// The loan's Pay / Extend / Release actions, rising from the bottom when a loan row or card is tapped.
export function LoanActionsSheet({ loan, visible, onClose, onPay, onExtend, onRelease, onViewDetails }: Props) {
  // Kept mounted while sliding out, so fall back to nothing rather than flashing an empty sheet.
  if (!loan) return null;

  const chip = statusChip(loan);
  const isClosed = loanState(loan) === "closed";
  // Nothing to pay, extend or release on a loan that was closed or hasn't been sanctioned yet.
  const isLocked = isClosed || isPendingApproval(loan);
  const rows = infoRowsFor(loan);

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <ThemedText variant="h2" numberOfLines={1}>
            {loan.loanNumber}
          </ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            {isClosed ? closedAmountText(loan) : `Outstanding ${money(outstandingOf(loan))}`}
          </ThemedText>
        </View>
        <StatusChip label={chip.label} tone={chip.tone} />
      </View>

      <View style={[styles.actions, isLocked && styles.disabled]} pointerEvents={isLocked ? "none" : "auto"}>
        <ActionTile icon="bag" label="Pay" primary onPress={onPay} />
        <ActionTile icon="extension" label="Extend" onPress={onExtend} />
        <ActionTile icon="release" label="Release" onPress={onRelease} />
      </View>

      <View style={styles.info}>
        {rows.map(([label, value, color], i) => (
          <InfoRow key={label} label={label} value={value} valueColor={color} last={i === rows.length - 1} />
        ))}
      </View>

      <GoldButton title="View full details" variant="outline" icon="chevronRight" iconRight onPress={onViewDetails} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.lg },
  actions: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  disabled: { opacity: 0.4 },
  info: { marginBottom: spacing.md },
});
