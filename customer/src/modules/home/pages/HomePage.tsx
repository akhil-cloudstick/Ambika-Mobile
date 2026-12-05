import React, { useMemo, useState } from "react";
import { View, Pressable, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { Card } from "@/common/components/ui/Card";
import { CustomerAvatar } from "@/common/components/ui/CustomerAvatar";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { IconButton } from "@/common/components/ui/IconButton";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";
import { NotificationList } from "@/common/components/NotificationList";

import { EsignActionCard } from "@/modules/home/components/EsignActionCard";
import { GoldRateSheet } from "@/modules/home/components/GoldRateSheet";

import { useAllLoans } from "@/common/hooks/use-loans";
import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { useGoldRateLatest } from "@/modules/home/hooks/use-gold-rate-latest";
import { useAuth } from "@/common/providers/AuthProvider";
import { useNotifications } from "@/common/providers/NotificationsProvider";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import {
  STATE_META,
  dayMonth,
  dueLabel,
  interestDueOf,
  isOpenLoan,
  loanState,
  money,
  outstandingOf,
  shortLoanNo,
  weightText,
} from "@/common/utils/loanDisplay";

import type { Loan } from "@/common/types/loan-types";

// --- Helpers ---

// Most urgent first: overdue (longest overdue first), then by due date.
function byUrgency(a: Loan, b: Loan): number {
  const ao = a.isOverdue ? 1 : 0;
  const bo = b.isOverdue ? 1 : 0;
  if (ao !== bo) return bo - ao;
  if (ao && bo) return (b.daysOverdue ?? 0) - (a.daysOverdue ?? 0);
  return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
}

// --- Page ---

export default function HomePage() {
  const router = useRouter();
  const { customer } = useAuth();
  const { unseenCount } = useNotifications();

  const [isRatesOpen, setIsRatesOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState<Loan["id"] | null>(null);

  const {
    data: loans,
    isLoading: isLoansLoading,
    error: loansError,
    refetch: refetchLoans,
    isRefetching: isLoansRefetching,
  } = useAllLoans();
  const {
    data: latestRate,
    isLoading: isRateLoading,
    refetch: refetchRate,
    isRefetching: isRateRefetching,
  } = useGoldRateLatest();
  const { isRefreshing, handleRefresh } = usePullToRefresh(refetchLoans, refetchRate);

  const latest = latestRate ?? null;
  const openLoans = useMemo(() => (loans ?? []).filter(isOpenLoan).sort(byUrgency), [loans]);
  const totalOutstanding = openLoans.reduce((sum, l) => sum + outstandingOf(l), 0);
  const totalGold = openLoans.reduce((sum, l) => sum + (l.totalNetWeight ?? 0), 0);
  // The card shows the most urgent loan unless the customer picks another from the legend.
  const urgent = openLoans.find((l) => l.id === selectedLoanId) ?? openLoans[0] ?? null;
  const urgentIsOverdue = urgent ? loanState(urgent) === "over" : false;
  const urgentAmount = urgent ? (urgentIsOverdue ? outstandingOf(urgent) : interestDueOf(urgent) || outstandingOf(urgent)) : 0;

  return (
    <View style={{ flex: 1 }}>
      <Page
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.brand} />
        }
      >
        {/* Greeting */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.navigate("/(tabs)/more")}
            style={styles.who}
            accessibilityRole="button"
            accessibilityLabel="Open your profile"
          >
            <CustomerAvatar name={customer?.name} photoUrl={customer?.photoUrl} />
            <View style={{ flexShrink: 1 }}>
              <ThemedText variant="small" color={colors.muted}>
                Welcome back
              </ThemedText>
              <ThemedText style={styles.name} numberOfLines={1}>
                {customer?.name ?? "—"}
              </ThemedText>
            </View>
          </Pressable>
          <View style={styles.actions}>
            <IconButton icon="calendar" accessibilityLabel="Payment reminders" onPress={() => router.push("/(tabs)/reminders")} />
            <IconButton
              icon="bell"
              badge={unseenCount > 0}
              accessibilityLabel={unseenCount ? `Notifications, ${unseenCount} unread` : "Notifications"}
              onPress={() => setIsNotifOpen(true)}
            />
          </View>
        </View>

        {/* Total outstanding + next payment */}
        {loansError && !loans ? (
          <ErrorState
            title="Couldn't load your loans"
            message={messageFrom(loansError)}
            onRetry={() => refetchLoans()}
            isRetrying={isLoansRefetching && !isRefreshing}
          />
        ) : (
          <Card style={styles.hero}>
            <View style={styles.rowBetween}>
              <ThemedText style={styles.lbl} color={colors.muted}>
                Total outstanding
              </ThemedText>
              {openLoans.length ? (
                <StatusChip label={`${openLoans.length} active ${openLoans.length === 1 ? "loan" : "loans"}`} tone="brand" />
              ) : null}
            </View>
            {isLoansLoading ? (
              <ActivityIndicator color={colors.brand} style={styles.heroSpinner} />
            ) : (
              <ThemedText style={styles.total}>{money(totalOutstanding)}</ThemedText>
            )}

            {openLoans.length > 1 ? (
              <>
                <View style={styles.split}>
                  {openLoans.map((l) => (
                    <View key={l.id} style={[styles.splitPart, { flex: Math.max(outstandingOf(l), 1), backgroundColor: STATE_META[loanState(l)].dot }]} />
                  ))}
                </View>
                <View style={styles.legend}>
                  {openLoans.map((l) => {
                    const isSelected = urgent?.id === l.id;
                    return (
                      <Pressable
                        key={l.id}
                        onPress={() => setSelectedLoanId(l.id)}
                        hitSlop={6}
                        style={[styles.legendItem, isSelected && styles.legendItemActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`Show loan ${l.loanNumber}`}
                      >
                        <View style={[styles.dot, { backgroundColor: STATE_META[loanState(l)].dot }]} />
                        <ThemedText variant="small" color={isSelected ? colors.brandDeep : colors.muted} style={isSelected ? { fontWeight: fontWeight.bold } : undefined}>
                          {shortLoanNo(l.loanNumber)}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {urgent ? (
              <View style={styles.nextRow}>
                <View style={{ flex: 1 }}>
                  <ThemedText style={styles.lbl} color={urgentIsOverdue ? colors.red : colors.muted}>
                    {urgentIsOverdue ? `Overdue · ${shortLoanNo(urgent.loanNumber)}` : `Next payment · ${dayMonth(urgent.dueDate)}`}
                  </ThemedText>
                  <ThemedText style={styles.nextAmt}>{money(urgentAmount)}</ThemedText>
                </View>
              </View>
            ) : !isLoansLoading ? (
              <ThemedText variant="small" color={colors.muted} style={{ marginTop: spacing.sm }}>
                No active loans on your account.
              </ThemedText>
            ) : null}
          </Card>
        )}

        {/* Gold rate · gold pledged */}
        <View style={styles.tiles}>
          <Pressable style={styles.tile} onPress={() => setIsRatesOpen(true)} accessibilityRole="button" accessibilityLabel="24K gold rate history">
            <ThemedText style={styles.lbl} color={colors.muted}>
              24K gold / gram
            </ThemedText>
            {isRateLoading ? (
              <ActivityIndicator color={colors.brand} style={styles.tileSpinner} />
            ) : (
              <>
                <ThemedText style={styles.tileVal}>{latest ? money(latest.k24) : "—"}</ThemedText>
                <ThemedText variant="small" color={colors.brandDeep} style={styles.tileRateNote}>
                  {latest ? `As of ${dayMonth(latest.date)} · history` : "Unavailable"}
                </ThemedText>
              </>
            )}
          </Pressable>
          <Pressable style={styles.tile} onPress={() => router.navigate("/(tabs)/loans")} accessibilityRole="button">
            <ThemedText style={styles.lbl} color={colors.muted}>
              Gold pledged
            </ThemedText>
            <ThemedText style={styles.tileVal}>{weightText(totalGold, 2)}</ThemedText>
            <ThemedText variant="small" color={colors.muted} style={styles.tileNote}>
              Across {openLoans.length} {openLoans.length === 1 ? "loan" : "loans"}
            </ThemedText>
          </Pressable>
        </View>

        <EsignActionCard />

        {/* Your loans */}
        {openLoans.length ? (
          <>
            <View style={styles.sectionHead}>
              <ThemedText style={styles.sectionTitle}>Your loans</ThemedText>
              <Pressable onPress={() => router.navigate("/(tabs)/loans")} hitSlop={8} accessibilityRole="link">
                <ThemedText style={styles.link} color={colors.brandDeep}>
                  View all
                </ThemedText>
              </Pressable>
            </View>
            <Card style={styles.loansCard}>
              {openLoans.slice(0, 3).map((l, i, arr) => {
                const state = loanState(l);
                return (
                  <Pressable
                    key={l.id}
                    onPress={() => router.push(`/(tabs)/loans/${l.id}`)}
                    style={[styles.loanRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}
                    accessibilityRole="button"
                  >
                    <View style={[styles.dot, { backgroundColor: STATE_META[state].dot }]} />
                    <View style={{ flex: 1 }}>
                      <ThemedText style={styles.loanNo}>{l.loanNumber}</ThemedText>
                      <ThemedText variant="small" color={colors.muted}>
                        {weightText(l.totalNetWeight, 2)} · opened {dayMonth(l.openedDate)}
                      </ThemedText>
                    </View>
                    <View style={styles.loanRight}>
                      <ThemedText style={styles.loanAmt}>{money(outstandingOf(l))}</ThemedText>
                      <StatusChip label={state === "over" ? dueLabel(l) : state === "soon" ? `Due ${dayMonth(l.dueDate)}` : "Active"} tone={STATE_META[state].tone} />
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          </>
        ) : null}
      </Page>

      <GoldRateSheet visible={isRatesOpen} onClose={() => setIsRatesOpen(false)} latest={latest} />

      <BottomSheetModal visible={isNotifOpen} onClose={() => setIsNotifOpen(false)} maxHeightPct={70} dragToClose={false}>
        <NotificationList />
      </BottomSheetModal>
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xxs, marginBottom: spacing.xl },
  actions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  who: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexShrink: 1 },
  name: { fontSize: fontSize.xl, fontWeight: fontWeight.heavy },
  hero: { padding: spacing.xl },
  heroSpinner: { alignSelf: "flex-start", marginVertical: spacing.mdPlus },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  lbl: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  total: { fontSize: fontSize.hero, fontWeight: fontWeight.heavy, letterSpacing: -1, marginTop: spacing.sm },
  split: { flexDirection: "row", gap: spacing.hairline, height: 8, marginTop: spacing.lg },
  splitPart: { borderRadius: radius.pill },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg, marginTop: spacing.smPlus },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: "transparent" },
  legendItemActive: { borderColor: colors.brandDeep },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  nextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.lgPlus,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  nextAmt: { fontSize: fontSize.h3, fontWeight: fontWeight.heavy, marginTop: spacing.hairline },
  tiles: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: spacing.lgPlus },
  tileSpinner: { alignSelf: "flex-start", marginTop: spacing.smPlus },
  tileVal: { fontSize: fontSize.xxl, fontWeight: fontWeight.heavy, marginTop: spacing.sm },
  tileRateNote: { fontWeight: fontWeight.bold, marginTop: spacing.hairline },
  tileNote: { marginTop: spacing.hairline },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: spacing.xxs,
    marginTop: spacing.sm,
    marginBottom: spacing.smPlus,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  link: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  loansCard: { paddingVertical: spacing.hairline },
  loanRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.mdPlus, borderBottomWidth: 1, borderBottomColor: colors.line },
  loanRight: { alignItems: "flex-end", gap: spacing.xxs },
  loanNo: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  loanAmt: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
