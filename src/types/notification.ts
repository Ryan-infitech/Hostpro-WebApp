// Notification types
export type NotificationType =
  | "SYSTEM"
  | "COURSE"
  | "BOOKING"
  | "PAYMENT"
  | "CHAT"
  | "MENTORING_MESSAGE"
  | "GROUP_MESSAGE"
  | "ANNOUNCEMENT";

// Updated to match backend enum (LOW, NORMAL, HIGH, URGENT)
export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string | null;
  entityId?: string | null;
  targetRole?: string | null;
  priority: NotificationPriority;
  actionUrl?: string | null;
  metadata?: Record<string, any> | null;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
    avatar?: string | null;
    role: string;
  };
}

export interface NotificationStats {
  total: number;
  unread: number;
  today: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
}

export interface NotificationFilters {
  page?: number;
  limit?: number;
  type?: NotificationType;
  priority?: NotificationPriority;
  isRead?: boolean;
  includeRead?: boolean;
  targetRole?: string;
  searchTerm?: string;
}

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority?: NotificationPriority;
  actionUrl?: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, any>;
}

export interface CreateBroadcastInput {
  type: NotificationType;
  title: string;
  message: string;
  targetRole?: string;
  priority?: NotificationPriority;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

export interface NotificationResponse {
  status: string;
  message: string;
  data: {
    notifications: Notification[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    unreadCount?: number;
  };
}

export interface StatsResponse {
  status: string;
  message: string;
  data: NotificationStats;
}

// Socket.IO event types
export interface NotificationNewEvent {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  actionUrl?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface NotificationUpdatedEvent extends Notification {}

export interface NotificationBroadcastEvent {
  type: "broadcast";
  notification: {
    type: NotificationType;
    title: string;
    message: string;
    priority: NotificationPriority;
  };
}

export interface NotificationAllReadEvent {
  type: "all_read";
  count: number;
}

export interface NotificationDeletedEvent {
  type: "deleted";
  notificationId: string;
}

export interface NotificationStatsUpdateEvent {
  type: "stats_update";
  stats: NotificationStats;
  userId: string;
}

/**
 * Socket.IO notification payload types
 */
export interface SocketNotificationPayload {
  "notification:new": Notification | { notification: Notification };
  "notification:updated": Notification | { notification: Notification };
  "notification:broadcast": {
    title: string;
    message: string;
    type: NotificationType;
    priority: NotificationPriority;
    targetRole?: string;
  };
  "notification:announcement": {
    title: string;
    message: string;
    targetRole?: string;
  };
  "notification:stats:update": {
    stats: NotificationStats;
    userId: string;
  };
  "notification:delete": {
    notificationId: string;
  };
  "notification:allRead": {
    count: number;
    userId: string;
  };
}

// ===== NEW: Notification Preferences =====

export interface NotificationPreference {
  id: string;
  userId: string;

  // Do Not Disturb
  dndEnabled: boolean;
  dndStartTime?: string | null;
  dndEndTime?: string | null;

  // Channel preferences
  enablePush: boolean;
  enableEmail: boolean;
  enableInApp: boolean;

  // Type-specific preferences
  systemEnabled: boolean;
  courseEnabled: boolean;
  bookingEnabled: boolean;
  paymentEnabled: boolean;
  chatEnabled: boolean;
  announcementEnabled: boolean;

  // Priority filtering
  minPriority: NotificationPriority;

  // Digest mode
  digestMode: boolean;
  digestFrequency?: "daily" | "weekly" | null;

  // Timezone
  timezone: string;

  createdAt: Date;
  updatedAt: Date;
}

export interface UpdatePreferencesInput {
  dndEnabled?: boolean;
  dndStartTime?: string;
  dndEndTime?: string;
  enablePush?: boolean;
  enableEmail?: boolean;
  enableInApp?: boolean;
  systemEnabled?: boolean;
  courseEnabled?: boolean;
  bookingEnabled?: boolean;
  paymentEnabled?: boolean;
  chatEnabled?: boolean;
  announcementEnabled?: boolean;
  minPriority?: NotificationPriority;
  digestMode?: boolean;
  digestFrequency?: "daily" | "weekly";
  timezone?: string;
}

// ===== NEW: Notification Metrics & Analytics =====

export interface NotificationMetrics {
  id: string;
  notificationId: string;
  deliveredAt: Date;
  readAt?: Date | null;
  clickedAt?: Date | null;
  deliveryTimeMs: number;
  readTimeMs?: number | null;
  clickTimeMs?: number | null;
  createdAt: Date;
}

export interface NotificationAnalytics {
  totalSent: number;
  totalDelivered: number;
  totalRead: number;
  totalClicked: number;
  deliveryRate: number;
  readRate: number;
  clickRate: number;
  avgDeliveryTimeMs: number;
  avgReadTimeMs: number;
  avgClickTimeMs: number;
  byType: Record<
    string,
    {
      sent: number;
      delivered: number;
      read: number;
      clicked: number;
      deliveryRate: number;
      readRate: number;
      clickRate: number;
    }
  >;
  byPriority: Record<
    string,
    {
      sent: number;
      delivered: number;
      read: number;
      clicked: number;
      deliveryRate: number;
      readRate: number;
      clickRate: number;
    }
  >;
  byHour: Record<number, number>;
  byDay: Record<string, number>;
}

export interface BroadcastAnalytics {
  broadcastId: string;
  type: NotificationType;
  title: string;
  message: string;
  targetRole?: string | null;
  priority: NotificationPriority;
  totalRecipients: number;
  delivered: number;
  read: number;
  clicked: number;
  deliveryRate: number;
  readRate: number;
  clickRate: number;
  avgDeliveryTimeMs: number;
  avgReadTimeMs: number;
  avgClickTimeMs: number;
  createdAt: Date;
}
