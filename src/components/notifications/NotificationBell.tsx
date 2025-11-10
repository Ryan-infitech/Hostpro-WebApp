"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  Trash2,
  X,
  ExternalLink,
  Shield,
  GraduationCap,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { useNotifications } from "@/contexts/NotificationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Notification, NotificationType } from "@/types/notification";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import NotificationDetailModal from "@/components/notifications/NotificationDetailModal";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { debugLog, debugError } from "@/lib/logger";

// Notification type icons mapping
const notificationTypeIcons: Record<NotificationType, string> = {
  SYSTEM: "⚙️",
  COURSE: "📚",
  BOOKING: "📅",
  PAYMENT: "💰",
  CHAT: "💬",
  MENTORING_MESSAGE: "👨‍🏫",
  GROUP_MESSAGE: "👥",
  ANNOUNCEMENT: "📢",
};

// Notification type colors for badges
const notificationTypeColors: Record<NotificationType, string> = {
  SYSTEM: "bg-gray-500",
  COURSE: "bg-blue-500",
  BOOKING: "bg-green-500",
  PAYMENT: "bg-yellow-500",
  CHAT: "bg-purple-500",
  MENTORING_MESSAGE: "bg-indigo-500",
  GROUP_MESSAGE: "bg-cyan-500",
  ANNOUNCEMENT: "bg-red-500",
};

// Notification priority colors
const notificationPriorityColors: Record<string, string> = {
  LOW: "bg-gray-400",
  NORMAL: "bg-blue-500",
  HIGH: "bg-orange-500",
  URGENT: "bg-red-600",
};

interface NotificationBellProps {
  /**
   * Maximum number of notifications to display in dropdown
   * @default 10
   */
  maxDisplayCount?: number;

  /**
   * Show notification bell for specific roles only
   * @default undefined (show for all authenticated users)
   */
  allowedRoles?: string[];

  /**
   * Custom className for the bell button
   */
  className?: string;

  /**
   * Size variant for the bell icon
   * @default "default"
   */
  size?: "sm" | "default" | "lg";

  /**
   * Role-specific variant for customizing UI
   * @default undefined (auto-detect from user role)
   */
  variant?: "default" | "mentor" | "admin";
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  maxDisplayCount = 10,
  allowedRoles,
  className,
  size = "default",
  variant,
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState<
    Notification[]
  >([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Modal state
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    isLoading,
    isConnected,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  // Auto-detect role variant if not provided
  const effectiveVariant =
    variant ||
    (user?.role === "MENTOR"
      ? "mentor"
      : user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "admin"
      : "default");

  // Get role-specific "View All" link
  const getViewAllLink = () => {
    switch (effectiveVariant) {
      case "admin":
        return "/admin/notifications";
      case "mentor":
        return "/mentor/notifications";
      default:
        return "/account/notifications";
    }
  };

  // Get role-specific footer text
  const getViewAllText = () => {
    switch (effectiveVariant) {
      case "admin":
        return "View Admin Dashboard";
      case "mentor":
        return "View All Student Activities";
      default:
        return "View all notifications";
    }
  };

  // Get role-specific icon
  const getViewAllIcon = () => {
    switch (effectiveVariant) {
      case "admin":
        return <Shield size={14} className="ml-1.5" />;
      case "mentor":
        return <GraduationCap size={14} className="ml-1.5" />;
      default:
        return <ExternalLink size={14} className="ml-1.5" />;
    }
  };

  // Fetch notifications when popover opens (only once)
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (isOpen && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      fetchNotifications();
    }

    // Reset when popover closes
    if (!isOpen) {
      hasLoadedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]); // ✅ Only depend on isOpen, fetchNotifications is stable

  // 🔍 DEBUG: Log unreadCount changes
  useEffect(() => {
    debugLog(
      `🔔 [NotificationBell] unreadCount updated: ${unreadCount} (isConnected: ${isConnected})`
    );
  }, [unreadCount, isConnected]);

  // Update recent notifications from context
  useEffect(() => {
    if (notifications.length > 0) {
      const recent = notifications
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, maxDisplayCount);
      setRecentNotifications(recent);
    } else {
      setRecentNotifications([]);
    }
  }, [notifications, maxDisplayCount]);

  // Handle mark as read
  const handleMarkAsRead = async (
    notificationId: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    try {
      await markAsRead(notificationId);
      toast.success("Marked as read");
    } catch (error) {
      toast.error("Failed to mark as read");
      debugError("Error marking notification as read:", error);
    }
  };

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Failed to mark all as read");
      debugError("Error marking all as read:", error);
    }
  };

  // Handle delete notification
  const handleDelete = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteNotification(notificationId);
      toast.success("Notification deleted");
    } catch (error) {
      toast.error("Failed to delete notification");
      debugError("Error deleting notification:", error);
    }
  };

  // Handle notification click
  const handleNotificationClick = async (notification: Notification) => {
    // Open modal instead of navigation
    setSelectedNotification(notification);
    setModalOpen(true);
    setIsOpen(false); // Close dropdown
  };

  const handleModalMarkedAsRead = useCallback((id: string) => {
    setSelectedNotification((prev) =>
      prev && prev.id === id
        ? { ...prev, isRead: true, readAt: new Date() }
        : prev
    );
  }, []);

  // Get icon size based on size prop
  const getIconSize = () => {
    switch (size) {
      case "sm":
        return 16;
      case "lg":
        return 24;
      default:
        return 20;
    }
  };

  // Get badge size based on size prop
  const getBadgeSize = () => {
    switch (size) {
      case "sm":
        return "h-4 min-w-[16px] text-[10px]";
      case "lg":
        return "h-6 min-w-[24px] text-sm";
      default:
        return "h-5 min-w-[20px] text-xs";
    }
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size={size === "sm" ? "sm" : size === "lg" ? "lg" : "default"}
            className={cn(
              "relative rounded-full hover:bg-accent transition-colors",
              className
            )}
            aria-label={`Notifications ${
              unreadCount > 0 ? `(${unreadCount} unread)` : ""
            }`}
          >
            <Bell size={getIconSize()} />

            {/* Unread count badge - Real-time via WebSocket */}
            {unreadCount > 0 && (
              <Badge
                variant="destructive"
                className={cn(
                  "absolute -top-1 -right-1 flex items-center justify-center px-1.5 rounded-full",
                  getBadgeSize()
                )}
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          ref={popoverRef}
          className="w-[380px] p-0"
          align="end"
          sideOffset={8}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-base">Notifications</h3>
              {unreadCount > 0 && (
                <Badge variant="secondary" className="rounded-full">
                  {unreadCount}
                </Badge>
              )}
            </div>

            <div className="flex items-center">
              {/* Mark all as read button */}
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  className="h-8 text-xs"
                >
                  <Check size={14} className="mr-1" />
                  Mark all read
                </Button>
              )}
            </div>
          </div>

          {/* Notification list */}
          <ScrollArea className="h-[400px]">
            {isLoading && recentNotifications.length === 0 ? (
              // Loading skeleton
              <div className="p-4 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentNotifications.length === 0 ? (
              // Empty state
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <Bell size={24} className="text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  No notifications yet
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  We'll notify you when something new arrives
                </p>
              </div>
            ) : (
              // Notification items
              <div className="divide-y">
                {recentNotifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkAsRead={handleMarkAsRead}
                    onDelete={handleDelete}
                    onClick={() => handleNotificationClick(notification)}
                  />
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Footer - Role-aware "View All" link */}
          {recentNotifications.length > 0 && (
            <>
              <Separator />
              <div className="p-3">
                <Link
                  href={getViewAllLink()}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center w-full text-sm font-medium text-primary hover:text-primary/80 transition-colors py-2"
                >
                  {getViewAllText()}
                  {getViewAllIcon()}
                </Link>
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>

      {/* Notification Detail Modal */}
      {selectedNotification && (
        <NotificationDetailModal
          notification={selectedNotification}
          open={modalOpen}
          onOpenChange={(open) => {
            setModalOpen(open);
            if (!open) {
              setSelectedNotification(null);
            }
          }}
          onMarkAsRead={handleModalMarkedAsRead}
        />
      )}
    </>
  );
};

// NotificationItem component
interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onClick: () => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onMarkAsRead,
  onDelete,
  onClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={cn(
        "relative flex gap-3 p-4 cursor-pointer transition-colors",
        !notification.isRead && "bg-blue-50 dark:bg-blue-950/20",
        "hover:bg-accent"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      {/* Icon */}
      <div
        className={cn(
          "flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-lg",
          notificationTypeColors[notification.type],
          "text-white"
        )}
      >
        {notificationTypeIcons[notification.type]}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-sm font-medium line-clamp-1",
              !notification.isRead && "font-semibold"
            )}
          >
            {notification.title}
          </p>

          {/* Unread indicator */}
          {!notification.isRead && (
            <span className="flex-shrink-0 h-2 w-2 rounded-full bg-blue-500 mt-1.5" />
          )}
        </div>

        <p className="text-xs text-muted-foreground line-clamp-2">
          {notification.message}
        </p>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            {formatDistanceToNow(new Date(notification.createdAt), {
              addSuffix: true,
            })}
          </span>
          <span>•</span>
          <Badge variant="outline" className="text-xs px-1.5 py-0">
            {notification.type}
          </Badge>
        </div>
      </div>

      {/* Action buttons (show on hover) */}
      {isHovered && (
        <div className="flex-shrink-0 flex items-start gap-1">
          {!notification.isRead && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => onMarkAsRead(notification.id, e)}
              className="h-7 w-7 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/30"
              title="Mark as read"
            >
              <Check size={14} className="text-blue-600 dark:text-blue-400" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => onDelete(notification.id, e)}
            className="h-7 w-7 p-0 hover:bg-red-100 dark:hover:bg-red-900/30"
            title="Delete"
          >
            <Trash2 size={14} className="text-red-600 dark:text-red-400" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
