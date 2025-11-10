"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bell,
  CheckCircle,
  Clock,
  TrendingUp,
  AlertCircle,
  Activity,
} from "lucide-react";
import { useNotifications } from "@/contexts/NotificationContext";
import { NotificationStats } from "@/types/notification";

interface NotificationStatsCardProps {
  /**
   * Show compact view
   */
  compact?: boolean;
}

/**
 * NotificationStatsCard Component
 * 🚀 FULL WEBSOCKET REALTIME - No SWR!
 * All stats are updated in real-time via WebSocket events from NotificationContext
 */
export function NotificationStatsCard({
  compact = false,
}: NotificationStatsCardProps) {
  // 🚀 Get stats from WebSocket-powered context (no SWR!)
  const { stats, isLoading, isConnected } = useNotifications();

  if (isLoading) {
    return <StatsLoadingSkeleton compact={compact} />;
  }

  if (!stats) {
    return (
      <Card className="border-red-200 bg-red-50/50">
        <CardContent className="p-6 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">
            {isConnected
              ? "Statistik tidak tersedia"
              : "Menghubungkan ke server..."}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return <CompactStatsView stats={stats} />;
  }

  return <FullStatsView stats={stats} />;
}

/**
 * Full Stats View - Detailed statistics display
 */
function FullStatsView({ stats }: { stats: NotificationStats }) {
  const unreadPercentage =
    stats.total > 0 ? Math.round((stats.unread / stats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {/* Total Notifications */}
      <Card className="border-0 shadow-lg rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100/50 hover:shadow-xl transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center shadow-lg">
              <Bell className="w-6 h-6 text-white" />
            </div>
            <Badge variant="secondary" className="bg-blue-200 text-blue-700">
              Total
            </Badge>
          </div>
          <div>
            <p className="text-3xl font-bold text-gray-900 mb-1">
              {stats.total.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">Total Notifikasi</p>
          </div>
        </CardContent>
      </Card>

      {/* Unread Notifications */}
      <Card className="border-0 shadow-lg rounded-2xl bg-gradient-to-br from-red-50 to-red-100/50 hover:shadow-xl transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500 flex items-center justify-center shadow-lg">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <Badge variant="secondary" className="bg-red-200 text-red-700">
              {unreadPercentage}%
            </Badge>
          </div>
          <div>
            <p className="text-3xl font-bold text-gray-900 mb-1">
              {stats.unread.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">Belum Dibaca</p>
          </div>
        </CardContent>
      </Card>

      {/* Today's Notifications */}
      <Card className="border-0 shadow-lg rounded-2xl bg-gradient-to-br from-green-50 to-green-100/50 hover:shadow-xl transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-green-500 flex items-center justify-center shadow-lg">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <Badge variant="secondary" className="bg-green-200 text-green-700">
              Hari ini
            </Badge>
          </div>
          <div>
            <p className="text-3xl font-bold text-gray-900 mb-1">
              {stats.today.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">Notifikasi Hari Ini</p>
          </div>
        </CardContent>
      </Card>

      {/* Activity Rate */}
      <Card className="border-0 shadow-lg rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100/50 hover:shadow-xl transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-500 flex items-center justify-center shadow-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <Badge
              variant="secondary"
              className="bg-purple-200 text-purple-700"
            >
              Aktif
            </Badge>
          </div>
          <div>
            <p className="text-3xl font-bold text-gray-900 mb-1">
              {stats.total > 0
                ? Math.round(((stats.total - stats.unread) / stats.total) * 100)
                : 0}
              %
            </p>
            <p className="text-sm text-gray-600">Tingkat Dibaca</p>
          </div>
        </CardContent>
      </Card>

      {/* By Type */}
      {Object.keys(stats.byType).length > 0 && (
        <Card className="border-0 shadow-lg rounded-2xl bg-white/80 backdrop-blur-sm md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              Notifikasi per Tipe
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.byType)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <span className="text-sm font-medium text-gray-700">
                        {type}
                      </span>
                    </div>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* By Priority */}
      {Object.keys(stats.byPriority).length > 0 && (
        <Card className="border-0 shadow-lg rounded-2xl bg-white/80 backdrop-blur-sm md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              Notifikasi per Prioritas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.byPriority)
                .sort(([, a], [, b]) => b - a)
                .map(([priority, count]) => {
                  const color =
                    priority === "high"
                      ? "bg-red-500"
                      : priority === "normal"
                      ? "bg-blue-500"
                      : "bg-gray-500";
                  return (
                    <div
                      key={priority}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${color}`}></div>
                        <span className="text-sm font-medium text-gray-700 capitalize">
                          {priority === "high"
                            ? "Penting"
                            : priority === "normal"
                            ? "Normal"
                            : "Rendah"}
                        </span>
                      </div>
                      <Badge variant="secondary">{count}</Badge>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/**
 * Compact Stats View - Simplified statistics display
 */
function CompactStatsView({ stats }: { stats: NotificationStats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatItem icon={Bell} label="Total" value={stats.total} color="blue" />
      <StatItem
        icon={AlertCircle}
        label="Belum Dibaca"
        value={stats.unread}
        color="red"
      />
      <StatItem
        icon={Clock}
        label="Hari Ini"
        value={stats.today}
        color="green"
      />
      <StatItem
        icon={CheckCircle}
        label="Dibaca"
        value={stats.total - stats.unread}
        color="purple"
      />
    </div>
  );
}

/**
 * Stat Item Component
 */
function StatItem({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any;
  label: string;
  value: number;
  color: string;
}) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    red: "bg-red-100 text-red-600",
    green: "bg-green-100 text-green-600",
    purple: "bg-purple-100 text-purple-600",
  };

  return (
    <Card className="border-0 shadow-md rounded-xl">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon
            className={`w-4 h-4 ${
              colorClasses[color as keyof typeof colorClasses]
            }`}
          />
          <p className="text-xs text-gray-600">{label}</p>
        </div>
        <p className="text-2xl font-bold text-gray-900">
          {value.toLocaleString()}
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * Loading Skeleton
 */
function StatsLoadingSkeleton({ compact }: { compact: boolean }) {
  if (compact) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="border-0 shadow-md rounded-xl">
            <CardContent className="p-4">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {[...Array(4)].map((_, i) => (
        <Card key={i} className="border-0 shadow-lg rounded-2xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="w-12 h-12 rounded-2xl" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-9 w-20 mb-2" />
            <Skeleton className="h-4 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
