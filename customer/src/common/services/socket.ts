import { fromApi } from "./apiContract";
import { WS_BASE_URL } from "./httpClient";
import { getToken } from "./tokenStorage";

import type { NotificationMessage } from "@/common/types/notification-types";

const MAX_BACKOFF_MS = 30000;
const INITIAL_BACKOFF_MS = 2000;

// GET /customer/ws with the Bearer token; acks each push (the backend's Delivered flag), reconnects with backoff; returns a closer.
export function connectNotificationSocket(onNotification: (msg: NotificationMessage) => void): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let backoff = INITIAL_BACKOFF_MS;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  async function connect() {
    if (closed) return;
    const token = await getToken();
    if (!token) return; // Signed out mid-attempt: don't retry.
    if (closed) return;

    // @ts-expect-error React Native's WebSocket takes a third `options` (headers) arg the DOM type doesn't declare.
    ws = new WebSocket(WS_BASE_URL, undefined, { headers: { Authorization: `Bearer ${token}` } });

    ws.onopen = () => {
      backoff = INITIAL_BACKOFF_MS;
    };

    ws.onmessage = (event: any) => {
      let msg: NotificationMessage | null = null;
      // The wire is snake_case (created_at, notif_type); fromApi gives it the same camelCase keys as the REST list.
      try {
        msg = fromApi(JSON.parse(event.data)) as NotificationMessage;
      } catch {
        return;
      }
      if (!msg || msg.type !== "notification") return;
      try {
        ws?.send(JSON.stringify({ type: "ack", notification_id: msg.id }));
      } catch {
        // A failed ack just means the server's resend ticker retries it later.
      }
      onNotification(msg);
    };

    const scheduleReconnect = () => {
      if (closed) return;
      if (reconnectTimer) return;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
        connect();
      }, backoff);
    };

    ws.onerror = scheduleReconnect;
    ws.onclose = scheduleReconnect;
  }

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    ws?.close();
    ws = null;
  };
}
