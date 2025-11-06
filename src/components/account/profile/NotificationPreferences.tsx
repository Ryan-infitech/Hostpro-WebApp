"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Bell, ExternalLink, Settings } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PrefState {
  emailUpdates: boolean;
  marketing: boolean;
  reminders: boolean;
}

export function NotificationPreferences() {
  const [prefs, setPrefs] = useState<PrefState>({
    emailUpdates: true,
    marketing: false,
    reminders: true,
  });
  const [draft, setDraft] = useState<PrefState>(prefs);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  function toggle<K extends keyof PrefState>(key: K) {
    if (!editing) return; // prevent change when not editing
    setDraft((p) => ({ ...p, [key]: !p[key] }));
    setSaved(false);
  }

  function startEdit() {
    setDraft(prefs);
    setEditing(true);
    setSaved(false);
  }

  function cancelEdit() {
    setDraft(prefs);
    setEditing(false);
  }

  async function saveChanges() {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    setPrefs(draft);
    setSaved(true);
    setEditing(false);
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-base">Preferensi Notifikasi</CardTitle>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              className="h-8 px-3 text-xs font-medium rounded-md bg-[#f5dcaf] text-gray-800 hover:bg-[#f5dcaf]/90 transition-colors shadow-sm"
            >
              Edit
            </button>
          )}
        </div>
        <CardDescription className="text-xs">
          Atur preferensi dasar atau{" "}
          <Link
            href="/account/settings/notifications"
            className="text-blue-600 hover:underline inline-flex items-center gap-1"
          >
            buka pengaturan lengkap
            <ExternalLink className="h-3 w-3" />
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        {/* Alert: New Settings Available */}
        <Alert className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
          <Settings className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-xs">
            <strong>New!</strong> Advanced notification settings are now
            available.{" "}
            <Link
              href="/account/settings/notifications"
              className="text-blue-600 hover:underline font-medium"
            >
              Configure DND mode, priority filters, and more →
            </Link>
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-md border p-3 bg-muted/20">
            <div>
              <p className="font-medium text-foreground">Update Platform</p>
              <p className="text-xs text-muted-foreground">
                Dapatkan kabar fitur dan perubahan penting.
              </p>
            </div>
            <Switch
              disabled={!editing}
              checked={(editing ? draft : prefs).emailUpdates}
              onCheckedChange={() => toggle("emailUpdates")}
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-md border p-3 bg-muted/20">
            <div>
              <p className="font-medium text-foreground">Konten & Promo</p>
              <p className="text-xs text-muted-foreground">
                Rekomendasi kursus dan penawaran khusus.
              </p>
            </div>
            <Switch
              disabled={!editing}
              checked={(editing ? draft : prefs).marketing}
              onCheckedChange={() => toggle("marketing")}
            />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-md border p-3 bg-muted/20">
            <div>
              <p className="font-medium text-foreground">Pengingat Belajar</p>
              <p className="text-xs text-muted-foreground">
                Notifikasi untuk jadwal / modul baru.
              </p>
            </div>
            <Switch
              disabled={!editing}
              checked={(editing ? draft : prefs).reminders}
              onCheckedChange={() => toggle("reminders")}
            />
          </div>
        </div>

        {editing && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={saveChanges}
              disabled={saving}
              className="h-8 px-3 text-xs font-medium rounded-md bg-[#73b4f5] text-white hover:bg-[#73b4f5]/90 transition-colors shadow-sm disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              disabled={saving}
              className="h-8 px-3 text-xs font-medium rounded-md border bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              Batal
            </button>
          </div>
        )}

        {saved && !editing && (
          <div className="text-xs text-green-600">Preferensi tersimpan.</div>
        )}
      </CardContent>
    </Card>
  );
}
