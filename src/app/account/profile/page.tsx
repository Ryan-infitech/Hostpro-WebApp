"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileOverviewCard } from "@/components/account/profile/ProfileOverviewCard";
import { BasicInfoForm } from "@/components/account/profile/BasicInfoForm";
import { AccountSecurity } from "@/components/account/profile/AccountSecurity";
import { NotificationPreferences } from "@/components/account/profile/NotificationPreferences";

export default function AccountProfilePage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Profil Akun</h1>
        <p className="text-sm text-muted-foreground">
          Kelola informasi dasar, keamanan akun, dan preferensi notifikasi Anda.
        </p>
      </header>

      <ProfileOverviewCard />

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="mb-3 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10">
          <TabsTrigger value="basic">Profil Dasar</TabsTrigger>
          <TabsTrigger value="settings">Account Setting</TabsTrigger>
          <TabsTrigger value="notifications">Notification</TabsTrigger>
        </TabsList>
        <TabsContent value="basic" className="focus-visible:outline-none">
          <div className="grid gap-6 md:grid-cols-2">
            <BasicInfoForm />
          </div>
        </TabsContent>
        <TabsContent value="settings" className="focus-visible:outline-none">
          <div className="grid gap-6 md:grid-cols-2">
            <AccountSecurity />
          </div>
        </TabsContent>
        <TabsContent
          value="notifications"
          className="focus-visible:outline-none"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <NotificationPreferences />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
