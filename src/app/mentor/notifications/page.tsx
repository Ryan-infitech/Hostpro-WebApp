"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Filter,
  Search,
  RefreshCw,
  Inbox,
  ExternalLink,
  ChevronDown,
  Loader2,
  GraduationCap,
  Users,
  BookOpen,
  MessageSquare,
  Eye,
} from "lucide-react";

import { useNotifications } from "@/contexts/NotificationContext";
import {
  Notification,
  NotificationType,
  NotificationPriority,
} from "@/types/notification";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Notification type icons and colors
const notificationTypeConfig: Record<
  NotificationType,
  { icon: string; color: string; label: string }
> = {
  SYSTEM: { icon: "⚙️", color: "bg-gray-500", label: "System" },
  COURSE: { icon: "📚", color: "bg-blue-500", label: "Course" },
  BOOKING: { icon: "📅", color: "bg-green-500", label: "Booking" },
  PAYMENT: { icon: "💰", color: "bg-yellow-500", label: "Payment" },
  CHAT: { icon: "💬", color: "bg-purple-500", label: "Chat" },
  ANNOUNCEMENT: { icon: "📢", color: "bg-red-500", label: "Announcement" },
  MENTORING_MESSAGE: { icon: "👨‍🏫", color: "bg-indigo-500", label: "Mentoring" },
  GROUP_MESSAGE: { icon: "👥", color: "bg-cyan-500", label: "Group" },
};

const priorityConfig: Record<
  NotificationPriority,
  { color: string; label: string }
> = {
  LOW: { color: "bg-gray-400", label: "Low" },
  NORMAL: { color: "bg-blue-500", label: "Normal" },
  HIGH: { color: "bg-orange-500", label: "High" },
  URGENT: { color: "bg-red-600", label: "Urgent" },
};

export default function MentorNotificationsPage() {
  const router = useRouter();

  // ✅ Use NotificationContext - Pure WebSocket, no SWR!
  const {
    allNotifications: notifications,
    unreadCount,
    pagination,
    isLoadingAll: isLoading,
    isConnected,
    filters,
    setFilters,
    setPage,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
  } = useNotifications();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<NotificationType | "ALL">(
    "ALL"
  );
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Debounce search and apply filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters({
        searchTerm: searchTerm || undefined,
        type: selectedType === "ALL" ? undefined : selectedType,
        isRead: showUnreadOnly ? false : undefined,
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedType, showUnreadOnly, setFilters]);

  // Handle notification click
  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  // Handle load more
  const handleLoadMore = () => {
    if (pagination && pagination.page < pagination.totalPages) {
      setPage(pagination.page + 1);
    }
  };

  const hasMore = pagination ? pagination.page < pagination.totalPages : false;

  // Get mentor-specific stats
  const courseNotifications = notifications.filter((n) => n.type === "COURSE");
  const chatNotifications = notifications.filter((n) => n.type === "CHAT");
  const todayNotifications = notifications.filter((n) => {
    const today = new Date();
    const notifDate = new Date(n.createdAt);
    return (
      notifDate.getDate() === today.getDate() &&
      notifDate.getMonth() === today.getMonth() &&
      notifDate.getFullYear() === today.getFullYear()
    );
  });

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <GraduationCap size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Mentor Notifications
              </h1>
              <p className="text-sm text-muted-foreground">
                Stay updated with your students and classes
              </p>
            </div>
          </div>

          {/* Connection status */}
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full transition-colors",
                isConnected ? "bg-green-500 animate-pulse" : "bg-gray-300"
              )}
            />
            <span className="text-sm text-muted-foreground">
              {isConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>

        {/* Mentor Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Unread</p>
                <p className="text-2xl font-bold">{unreadCount}</p>
              </div>
              <Bell className="h-8 w-8 text-blue-600 opacity-50" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Course Updates</p>
                <p className="text-2xl font-bold">
                  {courseNotifications.length}
                </p>
              </div>
              <BookOpen className="h-8 w-8 text-green-600 opacity-50" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Messages</p>
                <p className="text-2xl font-bold">{chatNotifications.length}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-purple-600 opacity-50" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Today</p>
                <p className="text-2xl font-bold">
                  {todayNotifications.length}
                </p>
              </div>
              <Users className="h-8 w-8 text-orange-600 opacity-50" />
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        {unreadCount > 0 && (
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="rounded-full px-3">
              {unreadCount} unread
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsRead()}
              className="text-xs"
            >
              <CheckCheck size={14} className="mr-1.5" />
              Mark all as read
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Type filter */}
          <Select
            value={selectedType}
            onValueChange={(value) =>
              setSelectedType(value as NotificationType | "ALL")
            }
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              <SelectItem value="COURSE">Course</SelectItem>
              <SelectItem value="CHAT">Messages</SelectItem>
              <SelectItem value="BOOKING">Booking</SelectItem>
              <SelectItem value="SYSTEM">System</SelectItem>
              <SelectItem value="ANNOUNCEMENT">Announcement</SelectItem>
            </SelectContent>
          </Select>

          {/* Unread filter */}
          <Button
            variant={showUnreadOnly ? "default" : "outline"}
            size="default"
            onClick={() => setShowUnreadOnly(!showUnreadOnly)}
            className="whitespace-nowrap"
          >
            <Filter size={16} className="mr-2" />
            {showUnreadOnly ? "Unread only" : "All"}
          </Button>

          {/* Refresh */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => refresh()}
            disabled={isLoading}
          >
            <RefreshCw size={16} className={cn(isLoading && "animate-spin")} />
          </Button>
        </div>

        {/* Active filters indicator */}
        {(selectedType !== "ALL" || showUnreadOnly) && (
          <div className="mt-3 pt-3 border-t flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {selectedType !== "ALL" &&
                `Type: ${notificationTypeConfig[selectedType].label}`}
              {selectedType !== "ALL" && showUnreadOnly && " • "}
              {showUnreadOnly && "Unread only"}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedType("ALL");
                setShowUnreadOnly(false);
                setSearchTerm("");
              }}
              className="text-xs h-7"
            >
              Clear filters
            </Button>
          </div>
        )}
      </Card>

      {/* Notification list */}
      <div className="space-y-3">
        {isLoading && notifications.length === 0 ? (
          // Loading skeleton
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex gap-4">
                  <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          // Empty state
          <Card className="p-12">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <Inbox size={32} className="text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">No notifications</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  {showUnreadOnly || selectedType !== "ALL"
                    ? "No notifications match your filters. Try adjusting your search."
                    : "You're all caught up! We'll notify you about student activities and class updates."}
                </p>
              </div>
              {(showUnreadOnly || selectedType !== "ALL") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedType("ALL");
                    setShowUnreadOnly(false);
                    setSearchTerm("");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          </Card>
        ) : (
          // Notification items
          <>
            {notifications.map((notification) => (
              <MentorNotificationCard
                key={notification.id}
                notification={notification}
                onMarkAsRead={markAsRead}
                onDelete={deleteNotification}
                onClick={() => handleNotificationClick(notification)}
              />
            ))}

            {/* Load more */}
            {hasMore && (
              <div className="flex justify-center pt-4">
                <Button
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={isLoading}
                  className="min-w-[200px]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>
                      Load more
                      <ChevronDown size={16} className="ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Pagination info */}
            <div className="text-center text-sm text-muted-foreground pt-2">
              Showing {notifications.length} of {pagination.total} notifications
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Mentor Notification card component with quick actions
interface MentorNotificationCardProps {
  notification: Notification;
  onMarkAsRead: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClick: () => void;
}

const MentorNotificationCard: React.FC<MentorNotificationCardProps> = ({
  notification,
  onMarkAsRead,
  onDelete,
  onClick,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMarking, setIsMarking] = useState(false);

  const config = notificationTypeConfig[notification.type];
  const priorityConf = priorityConfig[notification.priority];

  const handleMarkAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMarking(true);
    try {
      await onMarkAsRead(notification.id);
    } catch (error) {
      // Error already handled in context
    } finally {
      setIsMarking(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    try {
      await onDelete(notification.id);
    } catch (error) {
      // Error already handled in hook
      setIsDeleting(false);
    }
  };

  // Mentor-specific quick actions based on notification type
  const getMentorActions = () => {
    const actions: JSX.Element[] = [];

    if (notification.type === "COURSE") {
      actions.push(
        <Button
          key="view-class"
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            // Navigate to class page
            if (notification.entityId) {
              window.location.href = `/mentor/class/${notification.entityId}`;
            }
          }}
          className="text-xs"
        >
          <Eye size={12} className="mr-1" />
          View Class
        </Button>
      );
    }

    if (notification.type === "CHAT") {
      actions.push(
        <Button
          key="reply"
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            // Navigate to chat
            if (notification.actionUrl) {
              window.location.href = notification.actionUrl;
            }
          }}
          className="text-xs"
        >
          <MessageSquare size={12} className="mr-1" />
          Reply
        </Button>
      );
    }

    return actions;
  };

  return (
    <Card
      className={cn(
        "group cursor-pointer transition-all hover:shadow-md",
        !notification.isRead &&
          "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800"
      )}
      onClick={onClick}
    >
      <div className="p-4">
        <div className="flex gap-4">
          {/* Icon */}
          <div
            className={cn(
              "flex-shrink-0 h-12 w-12 rounded-full flex items-center justify-center text-xl",
              config.color,
              "text-white"
            )}
          >
            {config.icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3
                className={cn(
                  "text-base font-medium line-clamp-1",
                  !notification.isRead && "font-semibold"
                )}
              >
                {notification.title}
              </h3>
              {!notification.isRead && (
                <span className="flex-shrink-0 h-2.5 w-2.5 rounded-full bg-blue-500" />
              )}
            </div>

            <p className="text-sm text-muted-foreground line-clamp-2">
              {notification.message}
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-xs">
                {config.label}
              </Badge>
              <Badge
                variant="outline"
                className={cn("text-xs text-white", priorityConf.color)}
              >
                {priorityConf.label}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(notification.createdAt), {
                  addSuffix: true,
                })}
              </span>
              {notification.actionUrl && (
                <ExternalLink size={12} className="text-muted-foreground" />
              )}
            </div>

            {/* Mentor Quick Actions */}
            {getMentorActions().length > 0 && (
              <div className="flex items-center gap-2 pt-1">
                {getMentorActions()}
              </div>
            )}
          </div>

          {/* Standard Actions */}
          <div className="flex-shrink-0 flex items-start gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <ChevronDown size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!notification.isRead && (
                  <DropdownMenuItem
                    onClick={handleMarkAsRead}
                    disabled={isMarking}
                  >
                    {isMarking ? (
                      <Loader2 size={14} className="mr-2 animate-spin" />
                    ) : (
                      <Check size={14} className="mr-2" />
                    )}
                    Mark as read
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="text-red-600"
                >
                  {isDeleting ? (
                    <Loader2 size={14} className="mr-2 animate-spin" />
                  ) : (
                    <Trash2 size={14} className="mr-2" />
                  )}
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </Card>
  );
};
