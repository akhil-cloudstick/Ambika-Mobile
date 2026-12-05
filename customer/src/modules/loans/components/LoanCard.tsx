import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { GoldSurface } from "@/common/components/ui/GoldSurface";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { STATE_META, closedAmountText, daysLeft, loanState, money, outstandingOf, statusChip, termProgress, weightText } from "@/common/utils/loanDisplay";

import type { StyleProp, ViewStyle } from "react-native";
import type { Loan } from "@/common/types/loan-types";

const RING = 72;
const STROKE = 6;

type Props = {
  loan: Loan;
  /** Big-figure caption: "Outstanding" on My loans, "Total payable" on Loan detail. */
  caption?: string;
  /** Line under the figure; defaults to weight · scheme. */
  meta?: string;
  style?: StyleProp<ViewStyle>;
};

// Gold while running, midnight once overdue, grey when closed; the ring fills as the term runs out.
export function LoanCard({ loan, caption = "Outstanding", meta, style }: Props) {
  const state = loanState(loan);
  const m = STATE_META[state];
  const isOver = state === "over";
  const isClosed = state === "closed";
  const days = daysLeft(loan);
  const progress = isOver || isClosed ? 1 : termProgress(loan);

  const r = (RING - STROKE) / 2;
  const circ = 2 * Math.PI * r;
  const ringColor = isOver ? colors.overdueRing : colors.onSurface;
  const centreBg = isOver ? colors.ringCentreNight : isClosed ? colors.ringCentreGrey : colors.ringCentreGold;

  return (
    <GoldSurface tone={m.surface} style={style}>
      <View style={styles.top}>
        <ThemedText style={styles.number} color={colors.onSurface85} numberOfLines={1}>
          {loan.loanNumber}
        </ThemedText>
        <View style={[styles.chip, isOver && styles.chipOver]}>
          <ThemedText style={styles.chipText} color={isOver ? colors.overdueText : colors.onSurface}>
            {statusChip(loan).label}
          </ThemedText>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.figure}>
          <ThemedText style={styles.caption} color={colors.onSurface80}>
            {caption}
          </ThemedText>
          <ThemedText style={styles.amount} color={colors.onSurface} numberOfLines={1} adjustsFontSizeToFit>
            {isClosed ? closedAmountText(loan) : money(outstandingOf(loan))}
          </ThemedText>
          <ThemedText style={styles.meta} color={colors.onSurface85} numberOfLines={1}>
            {meta ?? (isClosed ? `${weightText(loan.totalNetWeight)} released` : [weightText(loan.totalNetWeight), loan.scheme?.name].filter(Boolean).join(" · "))}
          </ThemedText>
        </View>

        <View style={styles.ringWrap}>
          <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
            <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={colors.onSurface25} strokeWidth={STROKE} fill="none" />
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={r}
              stroke={ringColor}
              strokeWidth={STROKE}
              fill="none"
              strokeDasharray={`${circ * progress} ${circ}`}
              strokeLinecap="round"
              transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
            />
          </Svg>
          <View style={[styles.centre, { backgroundColor: centreBg }]}>
            {isClosed ? (
              <Icon name="check" size={24} color={colors.onSurface} strokeWidth={2.2} />
            ) : (
              <>
                <ThemedText style={styles.days} color={colors.onSurface}>
                  {isOver ? loan.daysOverdue ?? Math.abs(days) : Math.max(0, days)}
                </ThemedText>
                <ThemedText style={styles.daysLbl} color={isOver ? colors.overdueText : colors.onSurface85}>
                  {isOver ? "DAYS LATE" : "DAYS"}
                </ThemedText>
              </>
            )}
          </View>
        </View>
      </View>
    </GoldSurface>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.smPlus },
  number: { fontSize: fontSize.md, fontWeight: fontWeight.bold, flexShrink: 1 },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radius.pill, backgroundColor: colors.onSurface20 },
  chipOver: { backgroundColor: colors.overdueChip },
  chipText: { fontSize: fontSize.xs, fontWeight: fontWeight.heavy },
  body: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.xl },
  figure: { flex: 1, minWidth: 0 },
  caption: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  amount: { fontSize: fontSize.x5, fontWeight: fontWeight.heavy, letterSpacing: -0.6, marginTop: spacing.hairline },
  meta: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, marginTop: spacing.xxs },
  ringWrap: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  centre: { width: RING - STROKE * 2 - 2, height: RING - STROKE * 2 - 2, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  days: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy, lineHeight: 18 },
  daysLbl: { fontSize: fontSize.micro, fontWeight: fontWeight.heavy, letterSpacing: 0.3 },
});
