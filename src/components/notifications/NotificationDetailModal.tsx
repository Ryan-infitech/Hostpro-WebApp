"use client";

import { useEffect, useCallback } from "react";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Bell,
  Calendar,
  MessageSquare,
  User,
  Settings,
  AlertCircle,
  Clock,
  X,
} from "lucide-react";
import {
  Notification,
  NotificationType,
  NotificationPriority,
} from "@/types/notification";
import { useNotifications } from "@/contexts/NotificationContext";
import { toast } from "sonner";

interface NotificationDetailModalProps {
  notification: Notification | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkAsRead?: (id: string) => Promise<void> | void;
}

// Icon mapping untuk notification types
const typeIconMap: Record<NotificationType, any> = {
  SYSTEM: Settings,
  COURSE: Calendar,
  BOOKING: Calendar,
  PAYMENT: User,
  CHAT: MessageSquare,
  MENTORING_MESSAGE: MessageSquare,
  GROUP_MESSAGE: MessageSquare,
  ANNOUNCEMENT: Bell,
};

// Color mapping untuk notification types
const typeColorMap: Record<NotificationType, string> = {
  SYSTEM: "text-orange-600 bg-orange-50 border-orange-200",
  COURSE: "text-purple-600 bg-purple-50 border-purple-200",
  BOOKING: "text-blue-600 bg-blue-50 border-blue-200",
  PAYMENT: "text-emerald-600 bg-emerald-50 border-emerald-200",
  CHAT: "text-pink-600 bg-pink-50 border-pink-200",
  MENTORING_MESSAGE: "text-indigo-600 bg-indigo-50 border-indigo-200",
  GROUP_MESSAGE: "text-cyan-600 bg-cyan-50 border-cyan-200",
  ANNOUNCEMENT: "text-indigo-600 bg-indigo-50 border-indigo-200",
};

// Color mapping untuk priority
const priorityColorMap: Record<string, string> = {
  URGENT: "bg-red-100 text-red-800 border-red-200",
  HIGH: "bg-orange-100 text-orange-800 border-orange-200",
  NORMAL: "bg-blue-100 text-blue-800 border-blue-200",
  LOW: "bg-gray-100 text-gray-800 border-gray-200",
};

export default function NotificationDetailModal({
  notification,
  open,
  onOpenChange,
  onMarkAsRead,
}: NotificationDetailModalProps) {
  const { markAsRead: markNotificationAsRead } = useNotifications();

  const handleMarkAsRead = useCallback(async () => {
    if (!notification || notification.isRead) return;

    try {
      await markNotificationAsRead(notification.id, { silent: true });

      if (onMarkAsRead) {
        await Promise.resolve(onMarkAsRead(notification.id));
      }
    } catch (error) {
      console.error("Failed to mark as read:", error);
      toast.error("Gagal menandai notifikasi sebagai dibaca");
    }
  }, [markNotificationAsRead, notification, onMarkAsRead]);

  // Auto mark as read when modal opens
  useEffect(() => {
    if (open && notification && !notification.isRead) {
      handleMarkAsRead();
    }
  }, [open, notification, handleMarkAsRead]);

  if (!notification) return null;

  const IconComponent = typeIconMap[notification.type] || Bell;
  const typeColor = typeColorMap[notification.type] || typeColorMap.SYSTEM;
  const priorityColor =
    priorityColorMap[notification.priority] || priorityColorMap.NORMAL;

  const formattedDate = new Date(notification.createdAt).toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  const timeAgo = formatDistanceToNow(new Date(notification.createdAt), {
    addSuffix: true,
    locale: localeId,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        {/* Header */}
        <DialogHeader>
          <div className="flex items-start gap-3 sm:gap-4">
            <div
              className={`p-2 sm:p-3 rounded-lg sm:rounded-xl ${typeColor} shadow-sm flex-shrink-0`}
            >
              <IconComponent className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 space-y-2 sm:space-y-3 min-w-0">
              <DialogTitle className="text-lg sm:text-2xl font-bold text-gray-900 leading-tight pr-2">
                {notification.title}
              </DialogTitle>
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className={`text-xs font-medium ${typeColor}`}
                >
                  {notification.type}
                </Badge>
                <Badge
                  variant="outline"
                  className={`text-xs font-medium ${priorityColor}`}
                >
                  {notification.priority}
                </Badge>
                {!notification.isRead && (
                  <Badge className="text-xs bg-blue-500 text-white">
                    🔔 Baru
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <Separator className="my-3 sm:my-4" />

        {/* Content */}
        <div className="space-y-4 sm:space-y-6">
          {/* Message */}
          <div className="space-y-2 sm:space-y-3">
            <h4 className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-2">
              <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
              Pesan
            </h4>
            <DialogDescription className="text-sm sm:text-base text-gray-800 leading-relaxed whitespace-pre-wrap bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-100">
              {notification.message}
            </DialogDescription>
          </div>

          {/* Metadata - Only show if exists */}
          {notification.metadata &&
            Object.keys(notification.metadata).length > 0 && (
              <div className="space-y-2 sm:space-y-3">
                <h4 className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600" />
                  Detail Tambahan
                </h4>
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 border border-gray-200">
                  {Object.entries(notification.metadata).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-4"
                    >
                      <span className="text-xs sm:text-sm text-gray-600 font-medium capitalize">
                        {key.replace(/([A-Z])/g, " $1").trim()}:
                      </span>
                      <span className="text-xs sm:text-sm text-gray-900 font-semibold sm:text-right break-words">
                        {typeof value === "object"
                          ? JSON.stringify(value, null, 2)
                          : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Timestamp */}
          <div className="space-y-2 sm:space-y-3">
            <h4 className="text-xs sm:text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
              Waktu
            </h4>
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-3 sm:p-4 border border-blue-100">
              <p className="text-xs sm:text-sm text-gray-900 font-medium">
                {formattedDate}
              </p>
              <p className="text-xs text-gray-600 mt-1">{timeAgo}</p>
            </div>
          </div>
        </div>

        <Separator className="my-3 sm:my-4" />

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2 sm:gap-3 pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto sm:px-6"
          >
            <X className="w-4 h-4 mr-2" />
            Tutup
          </Button>
          {!notification.isRead && (
            <Button
              onClick={handleMarkAsRead}
              className="w-full sm:w-auto sm:px-6 bg-blue-600 hover:bg-blue-700"
            >
              <Clock className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Tandai Sudah Dibaca</span>
              <span className="sm:hidden">Tandai Dibaca</span>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
