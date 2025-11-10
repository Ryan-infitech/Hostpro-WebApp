"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Bell,
  Moon,
  Sun,
  Mail,
  Smartphone,
  Monitor,
  Clock,
  Filter,
  Calendar,
  Loader2,
  Save,
  RotateCcw,
  AlertCircle,
} from "lucide-react";

import { notificationAPI } from "@/lib/api/notifications";
import {
  NotificationPreference,
  NotificationType,
  NotificationPriority,
} from "@/types/notification";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface NotificationPreferencesProps {
  /**
   * Callback fired when preferences are successfully saved
   */
  onSave?: (preferences: NotificationPreference) => void;

  /**
   * Show save button at the bottom
   * @default true
   */
  showSaveButton?: boolean;

  /**
   * Custom className for the container
   */
  className?: string;
}

// Timezone options (common timezones)
const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB (Jakarta)" },
  { value: "Asia/Makassar", label: "WITA (Makassar)" },
  { value: "Asia/Jayapura", label: "WIT (Jayapura)" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Asia/Bangkok", label: "Bangkok" },
  { value: "Asia/Tokyo", label: "Tokyo" },
  { value: "Europe/London", label: "London" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Los_Angeles", label: "Los Angeles" },
  { value: "UTC", label: "UTC" },
];

// Time options for DND (format: HH:MM)
const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const hour = i.toString().padStart(2, "0");
  return { value: `${hour}:00`, label: `${hour}:00` };
});

// Default preferences
const DEFAULT_PREFERENCES: Partial<NotificationPreference> = {
  dndEnabled: false,
  dndStartTime: "22:00",
  dndEndTime: "07:00",
  enablePush: true,
  enableEmail: true,
  enableInApp: true,
  systemEnabled: true,
  courseEnabled: true,
  bookingEnabled: true,
  paymentEnabled: true,
  chatEnabled: true,
  announcementEnabled: true,
  minPriority: "LOW",
  digestMode: false,
  digestFrequency: "daily",
  timezone: "Asia/Jakarta",
};

export const NotificationPreferences: React.FC<
  NotificationPreferencesProps
> = ({ onSave, showSaveButton = true, className }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [preferences, setPreferences] =
    useState<Partial<NotificationPreference>>(DEFAULT_PREFERENCES);
  const [originalPreferences, setOriginalPreferences] =
    useState<Partial<NotificationPreference>>(DEFAULT_PREFERENCES);

  // Fetch preferences on mount
  useEffect(() => {
    fetchPreferences();
  }, []);

  // Track changes
  useEffect(() => {
    const changed =
      JSON.stringify(preferences) !== JSON.stringify(originalPreferences);
    setHasChanges(changed);
  }, [preferences, originalPreferences]);

  const fetchPreferences = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await notificationAPI.getPreferences();
      setPreferences(data);
      setOriginalPreferences(data);
    } catch (error: any) {
      console.error("Error fetching preferences:", error);
      // If preferences don't exist (404), use defaults
      if (error?.response?.status === 404) {
        setPreferences(DEFAULT_PREFERENCES);
        setOriginalPreferences(DEFAULT_PREFERENCES);
      } else {
        setError("Failed to load preferences. Using default settings.");
        toast.error("Failed to load preferences");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    try {
      // Remove null values before sending
      const prefsToSend = {
        ...preferences,
        dndStartTime: preferences.dndStartTime || undefined,
        dndEndTime: preferences.dndEndTime || undefined,
        digestFrequency: preferences.digestFrequency || undefined,
      };
      const updated = await notificationAPI.updatePreferences(prefsToSend);
      setPreferences(updated);
      setOriginalPreferences(updated);
      setHasChanges(false);
      toast.success("Preferences saved successfully!");
      onSave?.(updated);
    } catch (error: any) {
      console.error("Error saving preferences:", error);
      setError(error?.message || "Failed to save preferences");
      toast.error("Failed to save preferences");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setPreferences(originalPreferences);
    setHasChanges(false);
    toast.info("Changes discarded");
  };

  const updatePreference = <K extends keyof NotificationPreference>(
    key: K,
    value: NotificationPreference[K]
  ) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return <PreferencesSkeleton />;
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Do Not Disturb Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-purple-600" />
            <CardTitle>Do Not Disturb</CardTitle>
          </div>
          <CardDescription>
            Set quiet hours when you don't want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* DND Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="dnd-enabled">Enable Do Not Disturb</Label>
              <p className="text-sm text-muted-foreground">
                Mute notifications during specific hours
              </p>
            </div>
            <Switch
              id="dnd-enabled"
              checked={preferences.dndEnabled}
              onCheckedChange={(checked) =>
                updatePreference("dndEnabled", checked)
              }
            />
          </div>

          {/* DND Time Settings */}
          {preferences.dndEnabled && (
            <>
              <Separator />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Start Time */}
                <div className="space-y-2">
                  <Label htmlFor="dnd-start">Start Time</Label>
                  <Select
                    value={preferences.dndStartTime || "22:00"}
                    onValueChange={(value) =>
                      updatePreference("dndStartTime", value)
                    }
                  >
                    <SelectTrigger id="dnd-start">
                      <Clock className="h-4 w-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_OPTIONS.map((time) => (
                        <SelectItem key={time.value} value={time.value}>
                          {time.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* End Time */}
                <div className="space-y-2">
                  <Label htmlFor="dnd-end">End Time</Label>
                  <Select
                    value={preferences.dndEndTime || "07:00"}
                    onValueChange={(value) =>
                      updatePreference("dndEndTime", value)
                    }
                  >
                    <SelectTrigger id="dnd-end">
                      <Clock className="h-4 w-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_OPTIONS.map((time) => (
                        <SelectItem key={time.value} value={time.value}>
                          {time.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Timezone */}
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={preferences.timezone || "Asia/Jakarta"}
                  onValueChange={(value) => updatePreference("timezone", value)}
                >
                  <SelectTrigger id="timezone">
                    <Sun className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Notification Channels Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-600" />
            <CardTitle>Notification Channels</CardTitle>
          </div>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* In-App Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Monitor className="h-5 w-5 text-blue-600" />
              </div>
              <div className="space-y-0.5">
                <Label htmlFor="enable-in-app">In-App Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Show notifications within the application
                </p>
              </div>
            </div>
            <Switch
              id="enable-in-app"
              checked={preferences.enableInApp}
              onCheckedChange={(checked) =>
                updatePreference("enableInApp", checked)
              }
            />
          </div>

          <Separator />

          {/* Push Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Smartphone className="h-5 w-5 text-green-600" />
              </div>
              <div className="space-y-0.5">
                <Label htmlFor="enable-push">Push Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Receive push notifications on your device
                </p>
              </div>
            </div>
            <Switch
              id="enable-push"
              checked={preferences.enablePush}
              onCheckedChange={(checked) =>
                updatePreference("enablePush", checked)
              }
            />
          </div>

          <Separator />

          {/* Email Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Mail className="h-5 w-5 text-purple-600" />
              </div>
              <div className="space-y-0.5">
                <Label htmlFor="enable-email">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Receive important notifications via email
                </p>
              </div>
            </div>
            <Switch
              id="enable-email"
              checked={preferences.enableEmail}
              onCheckedChange={(checked) =>
                updatePreference("enableEmail", checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification Types Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-orange-600" />
            <CardTitle>Notification Types</CardTitle>
          </div>
          <CardDescription>
            Control which types of notifications you want to receive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <NotificationTypeToggle
            label="System Notifications"
            description="Updates about system maintenance and changes"
            icon="⚙️"
            checked={preferences.systemEnabled ?? true}
            onChange={(checked) => updatePreference("systemEnabled", checked)}
          />
          <Separator />
          <NotificationTypeToggle
            label="Course Notifications"
            description="Updates about courses, classes, and lessons"
            icon="📚"
            checked={preferences.courseEnabled ?? true}
            onChange={(checked) => updatePreference("courseEnabled", checked)}
          />
          <Separator />
          <NotificationTypeToggle
            label="Booking Notifications"
            description="Updates about MC & EO bookings"
            icon="📅"
            checked={preferences.bookingEnabled ?? true}
            onChange={(checked) => updatePreference("bookingEnabled", checked)}
          />
          <Separator />
          <NotificationTypeToggle
            label="Payment Notifications"
            description="Updates about payments and transactions"
            icon="💰"
            checked={preferences.paymentEnabled ?? true}
            onChange={(checked) => updatePreference("paymentEnabled", checked)}
          />
          <Separator />
          <NotificationTypeToggle
            label="Chat Notifications"
            description="New messages and chat updates"
            icon="💬"
            checked={preferences.chatEnabled ?? true}
            onChange={(checked) => updatePreference("chatEnabled", checked)}
          />
          <Separator />
          <NotificationTypeToggle
            label="Announcements"
            description="Important announcements from admin"
            icon="📢"
            checked={preferences.announcementEnabled ?? true}
            onChange={(checked) =>
              updatePreference("announcementEnabled", checked)
            }
          />
        </CardContent>
      </Card>

      {/* Priority Filter Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <CardTitle>Priority Filter</CardTitle>
          </div>
          <CardDescription>
            Set minimum priority level for notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="min-priority">Minimum Priority</Label>
            <Select
              value={preferences.minPriority || "LOW"}
              onValueChange={(value) =>
                updatePreference("minPriority", value as NotificationPriority)
              }
            >
              <SelectTrigger id="min-priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LOW">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-gray-400" />
                    Low (Show all notifications)
                  </div>
                </SelectItem>
                <SelectItem value="NORMAL">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    Normal (Hide low priority)
                  </div>
                </SelectItem>
                <SelectItem value="HIGH">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                    High (Only high & urgent)
                  </div>
                </SelectItem>
                <SelectItem value="URGENT">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Urgent (Only critical alerts)
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Only show notifications at or above this priority level
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Digest Mode Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            <CardTitle>Digest Mode</CardTitle>
          </div>
          <CardDescription>
            Receive grouped notification summaries instead of real-time alerts
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Digest Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="digest-mode">Enable Digest Mode</Label>
              <p className="text-sm text-muted-foreground">
                Get periodic summaries instead of instant notifications
              </p>
            </div>
            <Switch
              id="digest-mode"
              checked={preferences.digestMode}
              onCheckedChange={(checked) =>
                updatePreference("digestMode", checked)
              }
            />
          </div>

          {/* Digest Frequency */}
          {preferences.digestMode && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="digest-frequency">Digest Frequency</Label>
                <Select
                  value={preferences.digestFrequency || "daily"}
                  onValueChange={(value) =>
                    updatePreference(
                      "digestFrequency",
                      value as "daily" | "weekly"
                    )
                  }
                >
                  <SelectTrigger id="digest-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily (Once per day)</SelectItem>
                    <SelectItem value="weekly">
                      Weekly (Once per week)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  How often you want to receive notification summaries
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Save/Reset Buttons */}
      {showSaveButton && (
        <div className="flex items-center justify-between gap-4 sticky bottom-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4 border-t -mx-4 -mb-4">
          <p className="text-sm text-muted-foreground">
            {hasChanges ? "You have unsaved changes" : "All changes saved"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={!hasChanges || isSaving}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className="min-w-[120px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

// NotificationTypeToggle sub-component
interface NotificationTypeToggleProps {
  label: string;
  description: string;
  icon: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const NotificationTypeToggle: React.FC<NotificationTypeToggleProps> = ({
  label,
  description,
  icon,
  checked,
  onChange,
}) => {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="text-2xl">{icon}</div>
        <div className="space-y-0.5">
          <Label>{label}</Label>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
};

// Loading skeleton
const PreferencesSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full max-w-md" />
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-6 w-12 rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default NotificationPreferences;
