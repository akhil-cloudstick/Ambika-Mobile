import { apiRequestEnveloped as apiRequest } from "./httpClient";

import type { NotificationPage } from "@/common/types/notification-types";

// GET /customer/notifications: the REST backfill of everything missed while closed (socket.ts is the live half).
export function listNotifications(params: { limit: number; offset: number }): Promise<NotificationPage> {
  return apiRequest("/notifications", { params });
}

// POST /customer/notifications/:id/ack: REST fallback ack for a notification only seen via listNotifications.
export function ackNotification(id: number): Promise<void> {
  return apiRequest(`/notifications/${id}/ack`, { method: "POST" });
}

// POST /customer/notifications/:id/read: the server-persisted "opened" signal from the detail modal.
export function readNotification(id: number): Promise<void> {
  return apiRequest(`/notifications/${id}/read`, { method: "POST" });
}
