import React, { useMemo, useState } from "react";
import { View, FlatList, RefreshControl, ActivityIndicator, StyleSheet } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page, usePageInsets } from "@/common/components/layout/Page";
import { PaySheet } from "@/common/components/PaySheet";

import { LastPaymentTile } from "@/modules/payments/components/LastPaymentTile";
import { PaymentHistoryRow } from "@/modules/payments/components/PaymentHistoryRow";
import { PayTowardsCard } from "@/modules/payments/components/PayTowardsCard";

import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { usePayableLoans } from "@/modules/payments/hooks/use-payable-loans";
import { usePaymentHistory } from "@/modules/payments/hooks/use-payment-history";
import { useReceiptDownload } from "@/modules/payments/hooks/use-receipt-download";
import { messageFrom } from "@/common/services/httpClient";
import { QUERY_KEYS } from "@/common/config/queryKeys";
import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";
import { amountDue } from "@/modules/payments/utils/paymentDue";

import type { ListRenderItemInfo } from "react-native";
import type { LoanPayment } from "@/common/types/payment-types";

// --- Helpers ---

function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

// Month labels keyed by the id of the first payment of each month.
function monthStartsOf(payments: LoanPayment[]): Map<number, string> {
  const starts = new Map<number, string>();
  let last = "";
  for (const p of payments) {
    const k = monthKey(p.paidOn);
    if (k !== last) starts.set(p.id, k);
    last = k;
  }
  return starts;
}

// --- Page ---

export default function PaymentsPage() {
  const pad = usePageInsets();
  const queryClient = useQueryClient();

  const payable = usePayableLoans();
  const history = usePaymentHistory();
  const { isRefreshing, handleRefresh } = usePullToRefresh(payable.refetch, history.refetch);
  const { downloadingId, downloadReceipt } = useReceiptDownload();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isPayOpen, setIsPayOpen] = useState(false);

  const { loans } = payable;
  const { payments } = history;
  const selected = loans.find((l) => l.id === selectedId) ?? loans[0] ?? null;
  const monthStarts = useMemo(() => monthStartsOf(payments), [payments]);
  const hasLoansError = payable.isError && !payable.data;

  function handleEndReached() {
    if (history.hasNextPage && !history.isFetchingNextPage) history.fetchNextPage();
  }

  function handlePaid() {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.payments });
  }

  function renderPayment({ item, index }: ListRenderItemInfo<LoanPayment>) {
    const isLastOfMonth = index === payments.length - 1 || monthStarts.has(payments[index + 1].id);
    return (
      <PaymentHistoryRow
        payment={item}
        monthLabel={monthStarts.get(item.id)}
        isLastOfMonth={isLastOfMonth}
        isDownloading={downloadingId === item.id}
        onPress={downloadReceipt}
      />
    );
  }

  const header = (
    <>
      <View style={styles.titleBlock}>
        <ThemedText variant="h1">Payments</ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.subtitle}>
          Pay a loan and track what you've paid
        </ThemedText>
      </View>

      {hasLoansError ? (
        <ErrorState
          title="Couldn't load your loans"
          message={messageFrom(payable.error)}
          onRetry={() => payable.refetch()}
          isRetrying={payable.isRefetching && !isRefreshing}
        />
      ) : (
        <PayTowardsCard
          loans={loans}
          selected={selected}
          isLoading={payable.isPending}
          onSelect={setSelectedId}
          onPay={() => setIsPayOpen(true)}
        />
      )}

      {payments[0] ? <LastPaymentTile payment={payments[0]} /> : null}

      <View style={styles.sectionHead}>
        <ThemedText style={styles.sectionTitle}>History</ThemedText>
        <ThemedText variant="small" color={colors.muted}>
          Tap a payment for its receipt
        </ThemedText>
      </View>
    </>
  );

  const empty = history.isPending ? (
    <ActivityIndicator color={colors.brand} style={styles.loading} />
  ) : history.isError ? (
    <ErrorState
      title="Couldn't load your payments"
      message={messageFrom(history.error)}
      onRetry={() => history.refetch()}
      isRetrying={history.isRefetching && !isRefreshing}
    />
  ) : (
    <EmptyState title="No payments yet" message="Your payments will be listed here." icon="coin" />
  );

  return (
    <View style={styles.root}>
      <Page scroll={false}>
        <FlatList<LoanPayment>
          data={payments}
          keyExtractor={(p) => String(p.id)}
          ListHeaderComponent={header}
          contentContainerStyle={[styles.content, { paddingTop: pad.top, paddingBottom: pad.bottom }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brand}
            />
          }
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={empty}
          ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={styles.footer} /> : undefined}
          renderItem={renderPayment}
        />
      </Page>

      {selected ? (
        <PaySheet
          visible={isPayOpen}
          onClose={() => setIsPayOpen(false)}
          loan={selected}
          onPaid={handlePaid}
          initialAmount={amountDue(selected)}
        />
      ) : null}
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.screenX },
  titleBlock: { paddingHorizontal: spacing.xxs, marginBottom: spacing.lg },
  subtitle: { marginTop: spacing.xxs },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: spacing.xxs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  loading: { marginTop: spacing.xxl },
  footer: { marginVertical: spacing.md },
});
