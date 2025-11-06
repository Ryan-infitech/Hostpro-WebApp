"use client";
import { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/lib/api";
import { toast } from "sonner";

export function ProfileOverviewCard() {
  const { user, refreshUser } = useAuth();

  const name = user?.name || "User";
  const email = user?.email || "";
  const avatarUrl = user?.avatar || undefined;
  const bio = user?.profile?.bio || "";

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [loading, setLoading] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file melebihi 5MB. Pilih gambar lain.");
      return;
    }

    setLoading(true);
    setImgErr(false);

    try {
      const response = await profileApi.updateAvatar(file);

      if (response.status === "success") {
        await refreshUser();
        toast.success("Foto profil berhasil diperbarui");
      } else {
        toast.error(response.message || "Gagal memperbarui foto profil");
      }
    } catch (error: any) {
      toast.error(error?.message || "Gagal memperbarui foto profil");
    } finally {
      setLoading(false);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className="overflow-hidden border-0 shadow-sm ring-1 ring-gray-200/60 bg-gradient-to-br from-white to-gray-50">
      <CardHeader className="flex flex-row items-start gap-4 pb-4">
        <div className="relative">
          <Avatar className="h-20 w-20 ring-2 ring-white shadow-md bg-muted">
            {!imgErr && avatarUrl && (
              <AvatarImage
                src={avatarUrl}
                alt={name}
                onError={() => setImgErr(true)}
              />
            )}
            <AvatarFallback className="text-lg font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>
        <div className="flex-1">
          <CardTitle className="text-xl font-semibold tracking-tight">
            {name}
          </CardTitle>
          <div className="text-sm text-muted-foreground">{email}</div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading}
              className="shadow-sm w-full sm:w-auto"
              onClick={openFilePicker}
            >
              {loading ? "Mengunggah..." : "Ganti Foto"}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-accent/40 hover:bg-accent/60 w-full sm:w-auto"
                >
                  Lihat Profil Publik
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md w-[90%] sm:w-full rounded-xl">
                <DialogHeader>
                  <DialogTitle className="text-base">
                    Pratinjau Profil Publik
                  </DialogTitle>
                  <DialogDescription>
                    Tampilan yang akan dilihat pengguna lain.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-start gap-4 pt-2">
                  <Avatar className="h-16 w-16 ring-2 ring-white shadow bg-muted">
                    {!imgErr && avatarUrl && (
                      <AvatarImage
                        src={avatarUrl}
                        alt={name}
                        onError={() => setImgErr(true)}
                      />
                    )}
                    <AvatarFallback className="text-sm font-medium">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-none">{name}</p>
                    <p className="text-xs text-muted-foreground">{email}</p>
                    {bio ? (
                      <p className="text-xs text-muted-foreground line-clamp-3">
                        {bio}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Belum ada bio.
                      </p>
                    )}
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0 text-sm text-muted-foreground">
        <p>
          {bio
            ? bio
            : "Jaga informasi profil Anda tetap terbaru untuk personalisasi dan keamanan akun yang lebih baik."}
        </p>
      </CardContent>
    </Card>
  );
}
