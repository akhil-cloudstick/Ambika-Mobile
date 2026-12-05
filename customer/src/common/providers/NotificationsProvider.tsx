import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import * as notificationsApi from "@/common/services/notificationService";
import { connectNotificationSocket } from "@/common/services/socket";

import type { Notification, NotificationMessage } from "@/common/types/notification-types";

import { useAuth } from "./AuthProvider";

const PAGE_SIZE = 20;

// Unread state is server-truth (`read`, flipped by POST /customer/notifications/:id/read), not a client watermark.
type NotificationsState = {
  items: Notification[];
  unseenCount: number;
  markRead: (id: number) => void;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  hasMore: boolean;
  loadingMore: boolean;
  // True while refresh() (the first page) is in flight.
  isLoading: boolean;
  // The last refresh() failure, cleared by the next successful one.
  error: unknown;
};

type NotificationsProviderProps = { children: React.ReactNode };

function fromLiveMessage(msg: NotificationMessage): Notification {
  return {
    id: msg.id,
    customerId: 0, // Not on the wire message; the list is always the caller's own anyway.
    type: msg.notifType,
    title: msg.title,
    body: msg.body,
    relatedEntityType: msg.relatedEntityType,
    relatedEntityId: msg.relatedEntityId,
    delivered: true, // socket.ts has just acked it.
    attempts: 1,
    read: false, // Just arrived live, so not opened yet.
    createdAt: msg.createdAt,
  };
}

const NotificationsContext = createContext<NotificationsState | undefined>(undefined);

// Mounted once at the root: opens the socket while signed in; refresh() backfills page one, loadMore() pages back.
export function NotificationsProvider({ children }: NotificationsProviderProps) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const disconnectRef = useRef<(() => void) | null>(null);
  // A ref, not items.length, because live pushes also grow `items`.
  const offsetRef = useRef(0);

  const unseenCount = items.filter((n) => !n.read).length;

  // Optimistic; a failed POST is re-synced by the next refresh().
  const markRead = useCallback((id: number) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    notificationsApi.readNotification(id).catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await notificationsApi.listNotifications({ limit: PAGE_SIZE, offset: 0 });
      setItems(res.items);
      setHasMore(res.hasMore);
      setError(null);
      offsetRef.current = res.items.length;
    } catch (err) {
      // Keep what's in memory (e.g. live-pushed items) rather than clearing it on a transient failure.
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Appends; a no-op while a page is in flight or none remain.
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await notificationsApi.listNotifications({ limit: PAGE_SIZE, offset: offsetRef.current });
      setItems((prev) => {
        const seen = new Set(prev.map((n) => n.id));
        return [...prev, ...res.items.filter((n) => !seen.has(n.id))];
      });
      offsetRef.current += res.items.length;
      setHasMore(res.hasMore);
    } catch {
      // Leave hasMore as-is; the next scroll-to-end retries.
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore]);

  useEffect(() => {
    // Wait for the cold-start bootstrap; only a resolved signed-out state clears anything.
    if (authLoading) return;

    if (!isAuthenticated) {
      disconnectRef.current?.();
      disconnectRef.current = null;
      setItems([]);
      setHasMore(false);
      setError(null);
      offsetRef.current = 0;
      return;
    }

    refresh();
    disconnectRef.current = connectNotificationSocket((msg) => {
      setItems((prev) => [fromLiveMessage(msg), ...prev.filter((n) => n.id !== msg.id)]);
      offsetRef.current += 1;
    });

    return () => {
      disconnectRef.current?.();
      disconnectRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authLoading]);

  // Memoized so unrelated re-renders don't re-render every notification bell.
  const value = useMemo<NotificationsState>(
    () => ({ items, unseenCount, markRead, refresh, loadMore, hasMore, loadingMore, isLoading, error }),
    [items, unseenCount, markRead, refresh, loadMore, hasMore, loadingMore, isLoading, error]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsState {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider");
  return ctx;
}
