// Mirrors backend/internal/notification.Notification's JSON shape.
export type Notification = {
  id: number;
  customerId: number;
  type: string;
  title: string;
  body: string;
  relatedEntityType: string;
  relatedEntityId: number;
  delivered: boolean;
  deliveredAt?: string;
  attempts: number;
  lastAttemptAt?: string;
  read: boolean;
  readAt?: string;
  createdAt: string;
};

export type NotificationPage = { items: Notification[]; hasMore: boolean };

// Socket wire shape from backend/internal/notification's Service (documents/api_documentation.md, "Customer App Notifications API").
export type NotificationMessage = {
  type: "notification";
  id: number;
  notifType: string;
  title: string;
  body: string;
  relatedEntityType: string;
  relatedEntityId: number;
  createdAt: string;
};
