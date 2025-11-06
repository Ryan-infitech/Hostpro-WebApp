"use client";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/lib/api";
import { AlertCircle, CheckCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

interface BasicInfoFormData {
  name: string;
  phone: string;
  bio: string;
}

export function BasicInfoForm() {
  const { user, refreshUser } = useAuth();

  const [form, setForm] = useState<BasicInfoFormData>({
    name: "",
    phone: "",
    bio: "",
  });
  const [original, setOriginal] = useState<BasicInfoFormData>(form);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  // Initialize form with user data
  useEffect(() => {
    if (user) {
      const initialData: BasicInfoFormData = {
        name: user.name || "",
        phone: user.phone || "",
        bio: user.profile?.bio || "",
      };
      setForm(initialData);
      setOriginal(initialData);
    }
  }, [user]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setSaved(false);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;

    setError("");
    setSaving(true);

    try {
      // Call API to update profile
      const response = await profileApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        bio: form.bio.trim() ? form.bio.trim() : null,
      });

      if (response.status === "success") {
        // Update local user state
        await refreshUser();

        setSaved(true);
        setOriginal(form);
        setEditing(false);

        // Hide success message after 3 seconds
        setTimeout(() => setSaved(false), 3000);
      } else {
        setError(response.message || "Failed to update profile");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setForm(original);
    setEditing(false);
    setSaved(false);
    setError("");
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Informasi Dasar</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Error Alert */}
        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Success Alert */}
        {saved && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-600">
              Profil berhasil diperbarui!
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Nama Lengkap
            </label>
            <Input
              name="name"
              placeholder="Masukkan nama lengkap"
              value={form.name}
              onChange={handleChange}
              disabled={!editing || saving}
              required
            />
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Nomor Telepon
            </label>
            <Input
              name="phone"
              type="tel"
              placeholder="08xxxxxxxxxx"
              value={form.phone}
              onChange={handleChange}
              disabled={!editing || saving}
            />
            <p className="text-xs text-muted-foreground">
              Format: 08xxx atau +62xxx
            </p>
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Email
            </label>
            <Input value={user?.email || ""} disabled className="bg-gray-50" />
            <p className="text-xs text-muted-foreground">
              Email tidak dapat diubah
            </p>
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Bio
            </label>
            <Textarea
              name="bio"
              placeholder="Ceritakan secara singkat tentang diri Anda"
              value={form.bio}
              onChange={handleChange}
              disabled={!editing || saving}
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground">
              Maksimal 500 karakter. Tampilkan keahlian atau minat utama Anda.
            </p>
          </div>
          <div className="flex items-center gap-3 pt-2">
            {!editing && (
              <Button
                type="button"
                size="sm"
                onClick={() => setEditing(true)}
                className="bg-[#f5dcaf] text-gray-800 hover:bg-[#f5dcaf]/90 shadow-sm"
              >
                Edit Informasi
              </Button>
            )}
            {editing && (
              <>
                <Button
                  type="submit"
                  size="sm"
                  disabled={saving}
                  className="bg-[#73b4f5] text-white hover:bg-[#73b4f5]/90 shadow-sm"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  Batal
                </Button>
              </>
            )}
            {saved && !editing && (
              <span className="text-xs text-green-600">Tersimpan</span>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
