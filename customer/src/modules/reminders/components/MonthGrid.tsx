import React from "react";
import { View, Pressable, StyleSheet } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { dayKey, monthCells } from "@/modules/reminders/utils/calendar";

import type { ReminderEvent } from "@/modules/reminders/utils/calendar";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

type Props = {
  year: number;
  month: number;
  selected: Date;
  today: Date;
  eventsByDay: Map<string, ReminderEvent[]>;
  onSelect: (d: Date) => void;
  onShift: (delta: number) => void;
};

// Month view with a dot under every day a loan falls due (red when any of them is overdue).
export function MonthGrid({ year, month, selected, today, eventsByDay, onSelect, onShift }: Props) {
  const title = new Date(year, month, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const cells = monthCells(year, month);

  return (
    <View>
      <View style={styles.head}>
        <Pressable onPress={() => onShift(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month">
          <Icon name="chevronLeft" size={20} color={colors.ink} />
        </Pressable>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <Pressable onPress={() => onShift(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next month">
          <Icon name="chevronRight" size={20} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((w, i) => (
          <View key={`w${i}`} style={styles.cell}>
            <ThemedText variant="small" color={colors.muted} style={styles.weekday}>
              {w}
            </ThemedText>
          </View>
        ))}
        {cells.map(({ date, inMonth }) => {
          const key = dayKey(date);
          const events = eventsByDay.get(key);
          const isSelected = key === dayKey(selected);
          const isToday = key === dayKey(today);
          const hasOverdue = !!events?.some((e) => e.isOverdue);
          return (
            <Pressable key={key} style={styles.cell} onPress={() => onSelect(date)} accessibilityRole="button" accessibilityLabel={date.toDateString()}>
              <View style={[styles.day, isSelected && styles.daySelected, !isSelected && isToday && styles.dayToday]}>
                <ThemedText style={styles.dayText} color={isSelected ? colors.white : inMonth ? colors.ink : colors.placeholder}>
                  {date.getDate()}
                </ThemedText>
              </View>
              <View style={[styles.dot, events && { backgroundColor: hasOverdue ? colors.red : colors.brand }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, alignItems: "center", paddingVertical: spacing.xxs },
  weekday: { fontWeight: fontWeight.bold, marginBottom: spacing.xxs },
  day: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  daySelected: { backgroundColor: colors.brandDeep },
  dayToday: { borderWidth: 1, borderColor: colors.brand },
  dayText: { fontSize: fontSize.base, fontWeight: fontWeight.bold },
  dot: { width: 6, height: 6, borderRadius: radius.pill, marginTop: spacing.hairline, backgroundColor: "transparent" },
});
