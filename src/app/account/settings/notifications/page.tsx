"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Settings } from "lucide-react";
import Link from "next/link";

import { NotificationPreferences } from "@/components/notifications";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function NotificationSettingsPage() {
  const router = useRouter();

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="space-y-4">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="gap-2"
        >
          <ArrowLeft size={16} />
          Back
        </Button>

        {/* Page title */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Settings size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Notification Settings
              </h1>
              <p className="text-sm text-muted-foreground">
                Customize how and when you receive notifications
              </p>
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Preferences Component */}
      <NotificationPreferences
        onSave={(preferences) => {
          console.log("Preferences saved:", preferences);
        }}
        showSaveButton={true}
      />

      {/* Additional Help Text */}
      <div className="bg-muted/50 border border-muted rounded-lg p-6 space-y-3">
        <div className="flex items-start gap-3">
          <Bell className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">
              About Notification Preferences
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1.5">
              <li>
                • <strong>Do Not Disturb:</strong> Mutes notifications during
                specific hours while still receiving them
              </li>
              <li>
                • <strong>Channels:</strong> Control whether you receive
                notifications in-app, via push, or email
              </li>
              <li>
                • <strong>Types:</strong> Enable or disable specific
                notification categories
              </li>
              <li>
                • <strong>Priority Filter:</strong> Only show notifications
                above a certain importance level
              </li>
              <li>
                • <strong>Digest Mode:</strong> Get daily or weekly summaries
                instead of real-time notifications
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/account/notifications">
            <Bell size={14} className="mr-2" />
            View Notifications
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/account/profile">
            <Settings size={14} className="mr-2" />
            Account Settings
          </Link>
        </Button>
      </div>
    </div>
  );
}
