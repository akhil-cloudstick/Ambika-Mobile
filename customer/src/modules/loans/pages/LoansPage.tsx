import React, { useEffect, useState } from "react";
import { View, Pressable, ActivityIndicator, StyleSheet, useWindowDimensions, RefreshControl } from "react-native";
// Gesture-handler's list blocks the tab swipe once it starts scrolling, so the carousel always wins its own drags.
import { FlatList } from "react-native-gesture-handler";
import { useNavigation, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { Dropdown } from "@/common/components/ui/Dropdown";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";
import { PaySheet } from "@/common/components/PaySheet";

import { LoanActionsSheet } from "@/modules/loans/components/LoanActionsSheet";
import { LoanCard } from "@/modules/loans/components/LoanCard";
import { LoanRow } from "@/modules/loans/components/LoanRow";
import { ExtensionSheet, ReleaseSheet } from "@/modules/loans/components/LoanRequestSheets";

import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { useLoanPages } from "@/modules/loans/hooks/use-loan-pages";
import { QUERY_KEYS } from "@/common/config/queryKeys";
import { messageFrom } from "@/common/services/httpClient";
import { colors, spacing } from "@/common/theme/tokens";
import { loanState, outstandingOf } from "@/common/utils/loanDisplay";

import type { DropdownOption } from "@/common/components/ui/Dropdown";
import type { Loan } from "@/common/types/loan-types";

// --- Constants ---

const GAP = spacing.md;
const SIDE = spacing.screenX;
const PEEK = 26;

// Each choice is its own server call from offset 0 — never an in-memory filter of one fetched list.
const FILTERS: DropdownOption<Filter>[] = [
  { value: "All", title: "All loans", group: "Show" },
  { value: "Active", title: "Active", dot: colors.green, group: "Status" },
  { value: "Due Soon", title: "Due soon", dot: colors.amber, group: "Status" },
  { value: "Overdue", title: "Overdue", dot: colors.red, group: "Status" },
  { value: "Pending Approval", title: "Pending approval", dot: colors.brand, group: "Status" },
  { value: "Rejected", title: "Rejected", dot: colors.muted, group: "Status" },
  { value: "Closed", title: "Closed", dot: colors.closed, group: "Status" },
];

// --- Types ---

type Filter = "All" | "Active" | "Due Soon" | "Overdue" | "Pending Approval" | "Rejected" | "Closed";

// --- Page ---

// Leaving the Loans tab starts the page fresh next time (filter, sheets and scroll); opening a loan's detail doesn't,
// since that stays inside this tab's own Stack.
export default function LoansPage() {
  const navigation = useNavigation();
  const [visit, setVisit] = useState(0);

  useEffect(() => navigation.getParent()?.addListener("blur", () => setVisit((v) => v + 1)), [navigation]);

  return <LoansScreen key={visit} />;
}

// My loans — overdue loans (interest pending, end of life) lead as swipeable cards; every other loan is a compact row.
// Tapping either rises that loan's Pay / Extend / Release sheet.
function LoansScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();

  const [filter, setFilter] = useState<Filter>("All");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<Loan["id"] | null>(null);
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isExtendOpen, setIsExtendOpen] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(false);
  const { data, error, isPending, isRefetching, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useLoanPages(filter);
  const { isRefreshing, handleRefresh } = usePullToRefresh(refetch);

  const cardW = width - SIDE * 2 - PEEK;
  const step = cardW + GAP;
  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const overdue = items.filter((l) => loanState(l) === "over");
  const others = items.filter((l) => loanState(l) !== "over");
  const loan = items.find((l) => l.id === selectedId) ?? null;

  function handleFilterChange(next: Filter) {
    setFilter(next);
    setSelectedId(null);
    setIsActionsOpen(false);
  }

  function handleSelect(l: Loan) {
    setSelectedId(l.id);
    setIsActionsOpen(true);
  }

  // Each action hands over from the actions sheet to its own sheet.
  function handleAction(open: () => void) {
    setIsActionsOpen(false);
    open();
  }

  function handleViewDetails() {
    setIsActionsOpen(false);
    if (loan) router.push(`/(tabs)/loans/${loan.id}`);
  }

  function handlePaid() {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.payments });
  }

  return (
    // Any touch outside the filter (a tap, a scroll, a tab swipe) closes it; the Dropdown stops its own touches.
    <View style={styles.root} onTouchStart={isFilterOpen ? () => setIsFilterOpen(false) : undefined}>
      <Page refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.brand} />}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <ThemedText variant="h1">My loans</ThemedText>
            <ThemedText variant="small" color={colors.muted} style={styles.subtitle}>
              {isPending ? " " : items.length ? "Tap a loan to pay, extend or release" : " "}
            </ThemedText>
          </View>
          <Dropdown
            compact
            icon="filter"
            options={FILTERS}
            value={filter}
            onChange={handleFilterChange}
            count={isPending ? undefined : items.length}
            open={isFilterOpen}
            onOpenChange={setIsFilterOpen}
          />
        </View>

        {/* A pull already shows the refresh spinner, so the list doesn't add a second one. */}
        {isPending ? (
          isRefreshing ? null : <ActivityIndicator color={colors.brand} style={styles.spinner} />
        ) : error && !items.length ? (
          <ErrorState
            title="Couldn't load your loans"
            message={messageFrom(error)}
            onRetry={() => refetch()}
            isRetrying={isRefetching && !isRefreshing}
            style={styles.stateGap}
          />
        ) : !items.length ? (
          <EmptyState
            title="No loans here"
            message={filter === "All" ? "Loans opened at your branch show up here." : "Try a different filter."}
            icon="grid"
            style={styles.stateGap}
          />
        ) : (
          <>
            {overdue.length ? (
              <>
                <ThemedText style={styles.section} color={colors.red}>
                  Needs attention · {overdue.length}
                </ThemedText>
                {/* Cards bleed to the screen edges; the next one peeks in. */}
                <FlatList
                  horizontal
                  data={overdue}
                  keyExtractor={(l) => String(l.id)}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={step}
                  decelerationRate="fast"
                  disableIntervalMomentum
                  style={styles.list}
                  contentContainerStyle={styles.listContent}
                  renderItem={({ item }) => (
                    <Pressable onPress={() => handleSelect(item)} accessibilityRole="button" accessibilityLabel={`Loan ${item.loanNumber}, overdue`}>
                      <LoanCard loan={item} style={{ width: cardW }} />
                    </Pressable>
                  )}
                />
              </>
            ) : null}

            {others.length ? (
              <>
                {overdue.length ? (
                  <ThemedText style={styles.section} color={colors.muted}>
                    All loans
                  </ThemedText>
                ) : null}
                <View style={styles.rows}>
                  {others.map((l) => (
                    <LoanRow key={l.id} loan={l} onPress={() => handleSelect(l)} />
                  ))}
                </View>
              </>
            ) : null}

            {hasNextPage ? <GoldButton title="Load more" variant="outline" onPress={() => fetchNextPage()} loading={isFetchingNextPage} /> : null}
          </>
        )}
      </Page>

      <LoanActionsSheet
        loan={loan}
        visible={isActionsOpen}
        onClose={() => setIsActionsOpen(false)}
        onPay={() => handleAction(() => setIsPayOpen(true))}
        onExtend={() => handleAction(() => setIsExtendOpen(true))}
        onRelease={() => handleAction(() => setIsReleaseOpen(true))}
        onViewDetails={handleViewDetails}
      />

      {loan ? (
        <>
          <PaySheet visible={isPayOpen} onClose={() => setIsPayOpen(false)} loan={loan} onPaid={handlePaid} />
          <ExtensionSheet visible={isExtendOpen} onClose={() => setIsExtendOpen(false)} loan={loan} />
          <ReleaseSheet visible={isReleaseOpen} onClose={() => setIsReleaseOpen(false)} loan={loan} outstanding={outstandingOf(loan)} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingHorizontal: spacing.xxs, marginBottom: spacing.lg },
  headerText: { flex: 1, paddingTop: spacing.hairline },
  subtitle: { marginTop: spacing.xxs },
  spinner: { marginTop: spacing.block },
  stateGap: { marginTop: spacing.sm },
  section: { fontWeight: "800", marginBottom: spacing.sm, paddingHorizontal: spacing.xxs },
  list: { marginHorizontal: -SIDE },
  listContent: { paddingHorizontal: SIDE, paddingTop: spacing.xxs, paddingBottom: spacing.lgPlus, gap: GAP },
  rows: { gap: spacing.sm, marginBottom: spacing.lg },
});
