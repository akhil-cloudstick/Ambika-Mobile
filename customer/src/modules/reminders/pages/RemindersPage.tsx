import React, { useMemo, useState } from "react";
import { View, Pressable, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";

import { Card } from "@/common/components/ui/Card";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { IconButton } from "@/common/components/ui/IconButton";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";
import { MonthGrid } from "@/modules/reminders/components/MonthGrid";

import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { useAllLoans } from "@/common/hooks/use-loans";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";
import { dueLabel, money, shortDate } from "@/common/utils/loanDisplay";
import { buildEvents, dayKey, groupByDay, startOfDay } from "@/modules/reminders/utils/calendar";

import type { ReminderEvent } from "@/modules/reminders/utils/calendar";

// --- Sub-components ---

function EventRow({ event, onPress, isLast }: { event: ReminderEvent; onPress: () => void; isLast: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.eventRow, isLast && { borderBottomWidth: 0 }]} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.loanNo}>{event.loan.loanNumber}</ThemedText>
        <ThemedText variant="small" color={colors.muted}>
          {event.isOverdue ? "Was due" : "Due"} {shortDate(event.loan.dueDate)}
        </ThemedText>
      </View>
      <View style={styles.eventRight}>
        <ThemedText style={styles.amount}>{money(event.amount)}</ThemedText>
        <StatusChip label={dueLabel(event.loan)} tone={event.isOverdue ? "red" : "amber"} />
      </View>
    </Pressable>
  );
}

function EventCard({ events, onOpen }: { events: ReminderEvent[]; onOpen: (e: ReminderEvent) => void }) {
  return (
    <Card style={styles.eventCard}>
      {events.map((e, i) => (
        <EventRow key={e.loan.id} event={e} isLast={i === events.length - 1} onPress={() => onOpen(e)} />
      ))}
    </Card>
  );
}

// --- Page ---

// Due-date calendar, derived from the loans already on the account (no separate endpoint).
export default function RemindersPage() {
  const router = useRouter();
  const today = useMemo(() => startOfDay(new Date()), []);
  const [selected, setSelected] = useState(today);
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const { data, isLoading, error, refetch, isRefetching } = useAllLoans();
  const { isRefreshing, handleRefresh } = usePullToRefresh(refetch);

  const events = useMemo(() => buildEvents(data ?? []), [data]);
  const byDay = useMemo(() => groupByDay(events), [events]);
  const overdue = events.filter((e) => e.isOverdue);
  const upcoming = events.filter((e) => !e.isOverdue && e.date >= today);
  const onSelectedDay = byDay.get(dayKey(selected)) ?? [];

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  function openLoan(e: ReminderEvent) {
    router.push(`/(tabs)/loans/${e.loan.id}`);
  }

  return (
    <Page refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.brand} />}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
        <ThemedText style={styles.headerTitle}>Reminders</ThemedText>
        <View style={styles.headerSpacer} />
      </View>

      {error && !data ? (
        <ErrorState title="Couldn't load your loans" message={messageFrom(error)} onRetry={() => refetch()} isRetrying={isRefetching && !isRefreshing} />
      ) : isLoading ? (
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      ) : events.length === 0 ? (
        <EmptyState title="Nothing due" message="Due dates for your active loans will appear here." icon="calendar" />
      ) : (
        <>
          <Card style={styles.calendar}>
            <MonthGrid
              year={cursor.year}
              month={cursor.month}
              selected={selected}
              today={today}
              eventsByDay={byDay}
              onSelect={setSelected}
              onShift={shiftMonth}
            />
          </Card>

          <ThemedText style={styles.sectionTitle}>{dayKey(selected) === dayKey(today) ? "Today" : shortDate(selected.toISOString())}</ThemedText>
          {onSelectedDay.length ? (
            <EventCard events={onSelectedDay} onOpen={openLoan} />
          ) : (
            <ThemedText variant="small" color={colors.muted} style={styles.none}>
              No payments due on this day.
            </ThemedText>
          )}

          {overdue.length ? (
            <>
              <ThemedText style={[styles.sectionTitle, { color: colors.red }]}>Overdue</ThemedText>
              <EventCard events={overdue} onOpen={openLoan} />
            </>
          ) : null}

          {upcoming.length ? (
            <>
              <ThemedText style={styles.sectionTitle}>Upcoming</ThemedText>
              <EventCard events={upcoming} onOpen={openLoan} />
            </>
          ) : null}
        </>
      )}
    </Page>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  headerTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.heavy },
  headerSpacer: { width: 44 },
  loader: { marginTop: spacing.xxl },
  calendar: { padding: spacing.lg },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy, marginTop: spacing.xl, marginBottom: spacing.smPlus, paddingHorizontal: spacing.xxs },
  none: { paddingHorizontal: spacing.xxs },
  eventCard: { paddingVertical: spacing.hairline },
  eventRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.mdPlus, borderBottomWidth: 1, borderBottomColor: colors.line },
  eventRight: { alignItems: "flex-end", gap: spacing.xxs },
  loanNo: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  amount: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
