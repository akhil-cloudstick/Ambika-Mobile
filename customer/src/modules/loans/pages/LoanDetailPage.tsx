import React, { useState } from "react";
import { View, ActivityIndicator, StyleSheet, Pressable, RefreshControl } from "react-native";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { Card } from "@/common/components/ui/Card";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { Icon } from "@/common/components/ui/Icon";
import { IconButton } from "@/common/components/ui/IconButton";
import { InfoRow } from "@/common/components/ui/InfoRow";
import { SegmentedTabs } from "@/common/components/ui/SegmentedTabs";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";
import { PaySheet } from "@/common/components/PaySheet";

import { DocumentRow } from "@/modules/documents/components/DocumentRow";
import { ActionTile } from "@/modules/loans/components/ActionTile";
import { LoanCard } from "@/modules/loans/components/LoanCard";
import { ExtensionSheet, ReleaseSheet, RequestStatusSheet, requestSummary, requestTone } from "@/modules/loans/components/LoanRequestSheets";

import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { useLoan } from "@/modules/loans/hooks/use-loan";
import { useLoanPayments } from "@/modules/loans/hooks/use-loan-payments";
import { useLoanRequests } from "@/modules/loans/hooks/use-loan-requests";
import { QUERY_KEYS } from "@/common/config/queryKeys";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, sizes, spacing } from "@/common/theme/tokens";
import { isPendingApproval, loanState, money, outstandingOf, shortDate, weightText } from "@/common/utils/loanDisplay";
import { downloadIndemnityBond, downloadPledgeSlip, downloadStatement, downloadUpload } from "@/modules/documents/services/documentService";
import { useReceiptDownload } from "@/modules/payments/hooks/use-receipt-download";

import type { Ornament } from "@/common/types/loan-types";

// --- Constants ---

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "gold", label: "Gold" },
  { value: "payments", label: "Payments" },
] as const;

// --- Types ---

type Tab = "overview" | "gold" | "payments";

// --- Helpers ---

// A best guess at a glyph from the ornament's free-text name.
function ornamentIcon(o: Ornament): string {
  const n = o.name.toLowerCase();
  if (n.includes("chain") || n.includes("necklace") || n.includes("mala")) return "chain";
  if (n.includes("stud") || n.includes("ear") || n.includes("jhumk")) return "studs";
  if (n.includes("bangle") || n.includes("ring") || n.includes("bracelet") || n.includes("kada")) return "ornament";
  return "ingot";
}

// --- Sub-components ---

function DetailHeader({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.header}>
      <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={onBack} />
      <ThemedText style={styles.headerTitle}>Loan details</ThemedText>
      <View style={styles.headerSpacer} />
    </View>
  );
}

// --- Page ---

// Loan detail — the approved "Card + Tabs" design.
export default function LoanDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const loanId = Number(id);
  const [tab, setTab] = useState<Tab>("overview");
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isExtensionOpen, setIsExtensionOpen] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const loanQuery = useLoan(loanId);
  const requestsQuery = useLoanRequests(loanId);
  const paymentsQuery = useLoanPayments(loanId);

  const loan = loanQuery.data;
  const requests = requestsQuery.data ?? [];
  const latestRequest = requests[0] ?? null;
  // While one of each is Pending, its action is disabled so the same gold can't be requested twice.
  const hasPendingRelease = requests.some((r) => r.type === "Release" && r.status === "Pending");
  const hasPendingExtension = requests.some((r) => r.type === "Extension" && r.status === "Pending");
  const payments = paymentsQuery.data ?? [];
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const { isRefreshing, handleRefresh } = usePullToRefresh(loanQuery.refetch, requestsQuery.refetch, paymentsQuery.refetch);
  const { downloadingId, downloadReceipt } = useReceiptDownload();

  function handleBack() {
    navigation.goBack();
  }

  function handlePaid() {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.payments });
  }

  if (loanQuery.isPending) {
    return (
      <Page>
        <DetailHeader onBack={handleBack} />
        <ActivityIndicator color={colors.brand} style={styles.pageSpinner} />
      </Page>
    );
  }

  if (!loan) {
    return (
      <Page>
        <DetailHeader onBack={handleBack} />
        {loanQuery.error ? (
          <ErrorState
            title="Couldn't load this loan"
            message={messageFrom(loanQuery.error, "Could not load this loan.")}
            onRetry={() => loanQuery.refetch()}
            isRetrying={loanQuery.isRefetching}
          />
        ) : (
          <EmptyState title="Loan not found." icon="alert" />
        )}
      </Page>
    );
  }

  const state = loanState(loan);
  const isClosed = state === "closed";
  const outstanding = outstandingOf(loan);
  const slipUrl = loan.pledge_slip_signed_url;
  const bondUrl = loan.indemnityBondSignedUrl;

  return (
    <View style={styles.root}>
      <Page refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.brand} />}>
        <DetailHeader onBack={handleBack} />

        <LoanCard
          loan={loan}
          caption="Total payable"
          meta={[loan.scheme?.name, weightText(loan.totalNetWeight)].filter(Boolean).join(" · ")}
          style={styles.loanCard}
        />

        {!isClosed && !isPendingApproval(loan) ? (
          <View style={styles.actions}>
            <ActionTile icon="bag" label="Pay" primary onPress={() => setIsPayOpen(true)} />
            <ActionTile
              icon="extension"
              label={hasPendingExtension ? "Requested" : "Extend"}
              disabled={hasPendingExtension}
              onPress={() => setIsExtensionOpen(true)}
            />
            <ActionTile
              icon="release"
              label={hasPendingRelease ? "Requested" : "Release"}
              disabled={hasPendingRelease}
              onPress={() => setIsReleaseOpen(true)}
            />
          </View>
        ) : null}

        <SegmentedTabs options={TABS} value={tab} onChange={setTab} />

        {tab === "overview" ? (
          <>
            <Card style={styles.infoCard}>
              <InfoRow label="Principal" value={money(loan.outstandingAmount)} />
              <InfoRow label="Accrued interest" value={money(loan.outstandingInterest)} />
              <InfoRow label="Penal interest" value={money(loan.outstandingPenalInterest)} valueColor={(loan.outstandingPenalInterest ?? 0) > 0 ? colors.red : undefined} />
              <InfoRow label="Total payable" value={money(outstanding)} strong />
              <InfoRow label="Opened" value={shortDate(loan.openedDate)} />
              <InfoRow
                label="Due date"
                value={shortDate(loan.dueDate)}
                valueColor={state === "over" ? colors.red : state === "soon" ? colors.amber : undefined}
                last
              />
            </Card>

            {requestsQuery.isPending ? (
              <ActivityIndicator color={colors.brand} style={styles.sectionSpinner} />
            ) : requestsQuery.error && !requestsQuery.data ? (
              <ErrorState
                title="Couldn't load your requests"
                message={messageFrom(requestsQuery.error)}
                onRetry={() => requestsQuery.refetch()}
                isRetrying={requestsQuery.isRefetching && !isRefreshing}
                style={styles.sectionState}
              />
            ) : latestRequest ? (
              <Pressable onPress={() => setIsRequestOpen(true)} accessibilityRole="button" style={styles.requestCard}>
                <View style={styles.requestIcon}>
                  <Icon name={latestRequest.type === "Extension" ? "extension" : "release"} size={18} color={colors.brandDeep} />
                </View>
                <View style={styles.flex}>
                  <ThemedText style={styles.requestTitle} color={colors.brandInk}>
                    {latestRequest.type} request
                  </ThemedText>
                  <ThemedText variant="small" color={colors.muted}>
                    {requestSummary(latestRequest)}
                  </ThemedText>
                </View>
                <StatusChip label={requestTone(latestRequest).label} tone={requestTone(latestRequest).tone} />
              </Pressable>
            ) : (
              <EmptyState
                title="No requests yet"
                message="Extension and release requests for this loan show up here."
                icon="extension"
                style={styles.sectionState}
              />
            )}

            <Card style={styles.docsCard}>
              <ThemedText style={styles.cardTitle}>Documents</ThemedText>
              <DocumentRow icon="doc" label="Loan statement" download={() => downloadStatement(loan.id, loan.loanNumber)} />
              {/* The signed copy once the branch uploads it; until then the branch's printable copy. */}
              <DocumentRow
                icon="doc"
                label="Pledge slip"
                subtitle={slipUrl ? "Signed copy" : "Unsigned copy"}
                download={() => (slipUrl ? downloadUpload(slipUrl, `pledge-slip-${loan.loanNumber}`) : downloadPledgeSlip(loan.id, loan.loanNumber))}
              />
              <DocumentRow
                icon="pen"
                label="Indemnity bond"
                subtitle={bondUrl ? "Signed copy" : "Unsigned copy"}
                download={() => (bondUrl ? downloadUpload(bondUrl, `indemnity-bond-${loan.loanNumber}`) : downloadIndemnityBond(loan.id, loan.loanNumber))}
                last
              />
            </Card>
          </>
        ) : tab === "gold" ? (
          <>
            <Card>
              <View style={styles.cardHead}>
                <ThemedText style={styles.cardTitle}>Pledged gold</ThemedText>
                <StatusChip label={`${weightText(loan.totalNetWeight)} net`} tone="brand" />
              </View>
              {(loan.ornaments ?? []).length ? (
                (loan.ornaments ?? []).map((o, i, arr) => (
                  <View key={o.id} style={[styles.listRow, i === arr.length - 1 && styles.listRowLast]}>
                    <View style={styles.iconTile}>
                      <Icon name={ornamentIcon(o)} size={18} color={colors.brandDeep} />
                    </View>
                    <View style={styles.flex}>
                      <ThemedText style={styles.rowTitle}>{o.name}</ThemedText>
                      <ThemedText variant="small" color={colors.muted}>
                        {o.purity} · Qty {o.quantity}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.rowAmt}>{weightText(o.netWeight)}</ThemedText>
                  </View>
                ))
              ) : (
                <ThemedText variant="small" color={colors.muted} style={styles.noOrnaments}>
                  No ornament details recorded.
                </ThemedText>
              )}
            </Card>
            <View style={styles.note}>
              <Icon name="shield" size={18} color={colors.brandDeep} />
              <ThemedText variant="small" color={colors.muted} style={styles.noteText}>
                Held safely at your branch. Request a release once the loan is settled to collect it.
              </ThemedText>
            </View>
          </>
        ) : paymentsQuery.isPending ? (
          <ActivityIndicator color={colors.brand} style={styles.sectionSpinner} />
        ) : paymentsQuery.error && !paymentsQuery.data ? (
          <ErrorState
            title="Couldn't load payments"
            message={messageFrom(paymentsQuery.error)}
            onRetry={() => paymentsQuery.refetch()}
            isRetrying={paymentsQuery.isRefetching && !isRefreshing}
          />
        ) : !payments.length ? (
          <EmptyState title="No payments yet" message="No payments recorded yet." icon="coin" />
        ) : (
          <>
            <Card style={styles.infoCard}>
              {payments.map((p, i, arr) => (
                <Pressable
                  key={p.id}
                  onPress={() => downloadReceipt(p)}
                  disabled={downloadingId === p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.type} ${money(p.amount)} on ${shortDate(p.paidOn)}, download receipt`}
                  style={[styles.listRow, i === arr.length - 1 && styles.listRowLast]}
                >
                  <View style={[styles.iconTile, styles.round]}>
                    <Icon name="arrowUp" size={18} color={colors.brandDeep} />
                  </View>
                  <View style={styles.flex}>
                    <ThemedText style={styles.rowTitle}>{p.type}</ThemedText>
                    <ThemedText variant="small" color={colors.muted}>
                      {shortDate(p.paidOn)} · {p.method}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.rowAmt}>{money(p.amount)}</ThemedText>
                  {downloadingId === p.id ? (
                    <ActivityIndicator color={colors.brand} size="small" />
                  ) : (
                    <Icon name="download" size={18} color={colors.muted} />
                  )}
                </Pressable>
              ))}
            </Card>
            <ThemedText variant="small" color={colors.muted} style={styles.totalPaid}>
              Total paid on this loan: <ThemedText variant="small" style={styles.totalPaidValue}>{money(totalPaid)}</ThemedText>
            </ThemedText>
          </>
        )}
      </Page>

      <PaySheet visible={isPayOpen} onClose={() => setIsPayOpen(false)} loan={loan} onPaid={handlePaid} />
      <ExtensionSheet visible={isExtensionOpen} onClose={() => setIsExtensionOpen(false)} loan={loan} />
      <ReleaseSheet visible={isReleaseOpen} onClose={() => setIsReleaseOpen(false)} loan={loan} outstanding={outstanding} />
      {latestRequest ? (
        <RequestStatusSheet visible={isRequestOpen} onClose={() => setIsRequestOpen(false)} loan={loan} request={latestRequest} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  headerSpacer: { width: sizes.touch },
  pageSpinner: { marginTop: spacing.block },
  sectionSpinner: { marginVertical: spacing.md },
  sectionState: { marginBottom: spacing.md },
  loanCard: { marginBottom: spacing.mdPlus },
  actions: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.mdPlus },
  infoCard: { paddingVertical: spacing.hairline },
  requestCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.brandPale,
    backgroundColor: colors.brandFaint,
    marginBottom: spacing.md,
  },
  requestIcon: { width: 42, height: 42, borderRadius: radius.lg, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  requestTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xxs },
  cardTitle: { fontSize: fontSize.body, fontWeight: fontWeight.heavy },
  listRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line },
  listRowLast: { borderBottomWidth: 0 },
  iconTile: { width: 42, height: 42, borderRadius: radius.lg, backgroundColor: colors.brandPale, alignItems: "center", justifyContent: "center" },
  round: { borderRadius: radius.pill },
  rowTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  rowAmt: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  noOrnaments: { marginTop: spacing.sm },
  note: { flexDirection: "row", gap: spacing.smPlus, alignItems: "flex-start", paddingHorizontal: spacing.xs, marginBottom: spacing.md },
  noteText: { flex: 1, lineHeight: 18 },
  docsCard: { paddingBottom: spacing.hairline, marginBottom: spacing.sm },
  totalPaid: { paddingHorizontal: spacing.xs },
  totalPaidValue: { fontWeight: fontWeight.heavy },
});
