import React, { useMemo, useState } from "react";
import { View, StyleSheet, ActivityIndicator, useWindowDimensions } from "react-native";

import Svg, { Circle, Defs, LinearGradient, Line, Polygon, Polyline, Stop } from "react-native-svg";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { IconButton } from "@/common/components/ui/IconButton";
import { SegmentedTabs } from "@/common/components/ui/SegmentedTabs";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { useGoldRateHistory } from "@/modules/home/hooks/use-gold-rate-history";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { dayMonth, money } from "@/common/utils/loanDisplay";

import type { GoldRate } from "@/modules/home/types/gold-rate-types";

// --- Constants ---

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
] as const;

const CHART_H = 170;
const HISTORY_LIMIT = 30;

// --- Types ---

type RangeValue = (typeof RANGES)[number]["value"];

type Props = { visible: boolean; onClose: () => void; latest: GoldRate | null };

// --- Component ---

// 24K rate history: today's rate and change, a line chart over the chosen range, and high / low / change.
export function GoldRateSheet({ visible, onClose, latest }: Props) {
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<RangeValue>("30");
  const { data, isLoading, error, refetch, isRefetching } = useGoldRateHistory(HISTORY_LIMIT, visible);

  const chartW = width - 2 * spacing.xl; // BottomSheetModal's side padding.
  const history = useMemo(() => data?.items ?? [], [data]);
  // History arrives newest first; the chart reads oldest → newest.
  const series = useMemo(() => history.slice(0, Number(range)).slice().reverse(), [history, range]);
  const current = latest ?? history[0] ?? null;
  const prev = history[1];
  const dayChange = current && prev ? current.k24 - prev.k24 : null;

  const values = series.map((r) => r.k24);
  const hi = values.length ? Math.max(...values) : 0;
  const lo = values.length ? Math.min(...values) : 0;
  const rangeChange = values.length > 1 ? ((values[values.length - 1] - values[0]) / values[0]) * 100 : null;

  const points = useMemo(() => {
    if (series.length < 2) return [];
    const span = hi - lo || 1;
    return series.map((r, i) => ({
      x: (i / (series.length - 1)) * (chartW - 8) + 4,
      y: 12 + (1 - (r.k24 - lo) / span) * (CHART_H - 36),
    }));
  }, [series, hi, lo, chartW]);
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const last = points[points.length - 1];

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View style={styles.head}>
        <ThemedText style={styles.eyebrow} color={colors.muted}>
          24K gold · per gram
        </ThemedText>
        <IconButton icon="close" variant="soft" size={40} onPress={onClose} accessibilityLabel="Close" />
      </View>
      <ThemedText style={styles.rate}>{current ? money(current.k24) : "—"}</ThemedText>
      {dayChange != null ? (
        <StatusChip
          label={`${dayChange >= 0 ? "▲" : "▼"} ${money(Math.abs(dayChange))} · ${((Math.abs(dayChange) / (prev?.k24 || 1)) * 100).toFixed(1)}% today`}
          tone={dayChange >= 0 ? "green" : "red"}
          style={styles.dayChip}
        />
      ) : (
        <View style={{ height: spacing.lg }} />
      )}

      <SegmentedTabs options={RANGES} value={range} onChange={setRange} />

      {isLoading ? (
        <ActivityIndicator color={colors.brand} style={{ height: CHART_H }} />
      ) : error && !data ? (
        <ErrorState
          title="Couldn't load rate history"
          message={messageFrom(error)}
          onRetry={() => refetch()}
          isRetrying={isRefetching}
          style={styles.state}
        />
      ) : !history.length ? (
        <EmptyState title="No rate history yet" message="Published 24K rates will show here." icon="coin" style={styles.state} />
      ) : points.length ? (
        <Svg width={chartW} height={CHART_H} accessibilityLabel={`24K rate from ${money(values[0])} to ${money(values[values.length - 1])}`}>
          <Defs>
            <LinearGradient id="rateArea" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.brand} stopOpacity={0.28} />
              <Stop offset="1" stopColor={colors.brand} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.55, 0.85].map((f) => (
            <Line key={f} x1="0" x2={chartW} y1={CHART_H * f} y2={CHART_H * f} stroke={colors.soft} />
          ))}
          <Polygon points={`${points[0].x},${CHART_H - 14} ${line} ${last.x},${CHART_H - 14}`} fill="url(#rateArea)" />
          <Polyline points={line} stroke={colors.brandDeep} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Circle cx={last.x} cy={last.y} r={6} fill={colors.white} stroke={colors.brandDeep} strokeWidth={2.4} />
        </Svg>
      ) : (
        <ThemedText variant="small" color={colors.muted} style={{ height: 60 }}>
          Not enough history to chart yet.
        </ThemedText>
      )}
      {series.length > 1 ? (
        <View style={styles.axis}>
          <ThemedText variant="small" color={colors.muted}>
            {dayMonth(series[0].date)}
          </ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            {dayMonth(series[series.length - 1].date)}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <ThemedText style={styles.statLbl} color={colors.muted}>
            High
          </ThemedText>
          <ThemedText style={styles.statVal}>{values.length ? money(hi) : "—"}</ThemedText>
        </View>
        <View style={styles.stat}>
          <ThemedText style={styles.statLbl} color={colors.muted}>
            Low
          </ThemedText>
          <ThemedText style={styles.statVal}>{values.length ? money(lo) : "—"}</ThemedText>
        </View>
        <View style={[styles.stat, rangeChange != null && { backgroundColor: rangeChange >= 0 ? colors.greenBg : colors.redBg }]}>
          <ThemedText style={styles.statLbl} color={rangeChange == null ? colors.muted : rangeChange >= 0 ? colors.green : colors.red}>
            {range} days
          </ThemedText>
          <ThemedText style={styles.statVal} color={rangeChange == null ? colors.ink : rangeChange >= 0 ? colors.green : colors.red}>
            {rangeChange == null ? "—" : `${rangeChange >= 0 ? "+" : ""}${rangeChange.toFixed(1)}%`}
          </ThemedText>
        </View>
      </View>
    </BottomSheetModal>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  rate: { fontSize: fontSize.jumbo, fontWeight: fontWeight.heavy, letterSpacing: -1 },
  dayChip: { marginTop: spacing.xs, marginBottom: spacing.lg },
  state: { paddingVertical: spacing.lg, marginTop: spacing.md },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.hairline },
  stats: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  stat: { flex: 1, borderRadius: radius.xl, backgroundColor: colors.bg, padding: spacing.md },
  statLbl: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  statVal: { fontSize: fontSize.body, fontWeight: fontWeight.heavy, marginTop: spacing.xxs },
});
