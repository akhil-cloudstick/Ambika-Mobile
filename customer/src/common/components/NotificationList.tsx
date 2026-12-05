import React, { useState } from "react";
import { View, Pressable, FlatList, ActivityIndicator, StyleSheet, useWindowDimensions } from "react-native";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { useNotifications } from "@/common/providers/NotificationsProvider";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

import type { Notification } from "@/common/types/notification-types";

// --- Types ---

type NotificationRowProps = {
  notification: Notification;
  onPress: (n: Notification) => void;
};

// --- Helpers ---

// Icon + tint per backend notification type string; anything unrecognised gets the neutral bell.
function lookFor(type: string | null | undefined): { icon: string; fg: string; bg: string } {
  const t = (type ?? "").toLowerCase();
  if (t.includes("esign") || t.includes("bond")) return { icon: "pen", fg: colors.brandDeep, bg: colors.brandPale };
  if (t.includes("payment") || t.includes("paid") || t.includes("receipt")) return { icon: "check", fg: colors.green, bg: colors.greenBg };
  if (t.includes("overdue") || t.includes("due") || t.includes("reminder") || t.includes("auction")) return { icon: "alert", fg: colors.red, bg: colors.redBg };
  if (t.includes("extension") || t.includes("release") || t.includes("request")) return { icon: "clock", fg: colors.ink, bg: colors.soft };
  return { icon: "bell", fg: colors.ink, bg: colors.soft };
}

// --- Sub-components ---

function NotificationRow({ notification: n, onPress }: NotificationRowProps) {
  const look = lookFor(n.type);

  return (
    <Pressable onPress={() => onPress(n)} style={styles.row} accessibilityRole="button">
      <View style={[styles.icon, { backgroundColor: look.bg }]}>
        <Icon name={look.icon} size={18} color={look.fg} />
      </View>
      <View style={styles.flex}>
        <ThemedText style={[styles.title, n.read && styles.titleRead]}>{n.title}</ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.body} numberOfLines={2}>
          {n.body}
        </ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.time}>
          {new Date(n.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" })}
        </ThemedText>
      </View>
      {!n.read ? <View style={styles.unreadDot} accessibilityLabel="Unread" /> : null}
    </Pressable>
  );
}

// --- Main component ---

// The bell sheet's content: the shared live list, paged on scroll; tapping a row opens it and marks it read.
export function NotificationList() {
  const { items, markRead, loadMore, hasMore, loadingMore, isLoading, error, refresh } = useNotifications();
  const { height: windowHeight } = useWindowDimensions();
  const [selected, setSelected] = useState<Notification | null>(null);

  // The host sheet (60% cap) has no definite height, so size the list from the window minus the sheet's chrome.
  const listMaxHeight = Math.max(200, windowHeight * 0.6 - 150);

  function handleOpen(n: Notification) {
    if (!n.read) markRead(n.id);
    setSelected(n);
  }

  function renderItem({ item }: { item: Notification }) {
    return <NotificationRow notification={item} onPress={handleOpen} />;
  }

  function renderEmpty() {
    if (error) {
      return <ErrorState title="Couldn't load notifications" message={messageFrom(error)} onRetry={() => refresh()} isRetrying={isLoading} />;
    }
    if (isLoading) return <ActivityIndicator color={colors.brandDeep} style={styles.spinner} />;
    return <EmptyState title="No notifications yet" message="Updates about your loans and payments will show up here." icon="bell" />;
  }

  return (
    <View>
      <ThemedText variant="h2" style={styles.heading}>
        Notifications
      </ThemedText>
      <FlatList
        // Window-derived max height keeps the list inside the sheet, where Android still delivers touches.
        style={{ maxHeight: listMaxHeight }}
        nestedScrollEnabled
        data={items}
        keyExtractor={(n) => String(n.id)}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.4}
        onEndReached={() => loadMore()}
        // Android's default (true) can leave a dynamically-paged, remounted FlatList unresponsive to touch.
        removeClippedSubviews={false}
        ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brandDeep} style={styles.spinner} /> : undefined}
        ListEmptyComponent={renderEmpty()}
      />
      {!hasMore && items.length > 0 ? (
        <ThemedText variant="small" color={colors.muted} style={styles.end}>
          No more notifications
        </ThemedText>
      ) : null}

      {/* Stacks on top of the list's own sheet; SheetHost keys sheets by id, so two open at once is fine. */}
      <BottomSheetModal visible={!!selected} onClose={() => setSelected(null)} maxHeightPct={50}>
        {selected ? (
          <View style={styles.detail}>
            <ThemedText variant="h3" style={styles.detailTitle}>
              {selected.title}
            </ThemedText>
            <ThemedText variant="small" color={colors.muted} style={styles.detailTime}>
              {new Date(selected.createdAt).toLocaleString("en-IN")}
            </ThemedText>
            <ThemedText variant="body">{selected.body}</ThemedText>
          </View>
        ) : null}
      </BottomSheetModal>
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heading: { marginBottom: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.mdPlus,
    paddingVertical: spacing.mdPlus,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  icon: { width: 42, height: 42, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  title: { fontSize: fontSize.body, fontWeight: fontWeight.heavy },
  titleRead: { color: colors.muted },
  body: { marginTop: spacing.hairline, lineHeight: 18 },
  time: { marginTop: spacing.xs },
  unreadDot: { width: 8, height: 8, borderRadius: radius.pill, marginTop: spacing.xs, backgroundColor: colors.brand },
  spinner: { marginVertical: spacing.md },
  end: { textAlign: "center", marginTop: spacing.sm },
  detail: { paddingBottom: spacing.sm },
  detailTitle: { marginBottom: spacing.sm },
  detailTime: { marginBottom: spacing.md },
});
