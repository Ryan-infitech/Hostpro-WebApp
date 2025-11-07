"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Calendar,
  MapPin,
  User,
  Mail,
  Phone,
  Clock,
  Users,
  FileText,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { bookingApi, CreateEOBookingPayload } from "@/lib/api/booking";
import { User as AuthUser } from "@/lib/api";

interface EOBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageData: {
    id: string;
    name: string;
    description?: string | null;
    basePrice?: number | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    displayPrice?: string | null;
  };
  portfolioName: string;
  user?: AuthUser | null;
  onSuccess?: (bookingData: any) => void;
}

interface BookingFormValues {
  eventName: string;
  eventDate: string;
  eventTime: string;
  location: string;
  address: string;
  guestCount: string;
  duration: string;
  specialRequest: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  notes: string;
}

export function EOBookingDialog({
  open,
  onOpenChange,
  packageData,
  portfolioName,
  user,
  onSuccess,
}: EOBookingDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<BookingFormValues>({
    defaultValues: {
      clientName: user?.name || "",
      clientEmail: user?.email || "",
      clientPhone: user?.phone || "",
    },
  });

  const onSubmit = async (data: BookingFormValues) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Anda harus login terlebih dahulu untuk melakukan booking",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreateEOBookingPayload = {
        packageId: packageData.id,
        eventName: data.eventName,
        eventDate: data.eventDate,
        eventTime: data.eventTime,
        location: data.location,
        address: data.address,
        guestCount: data.guestCount ? parseInt(data.guestCount) : undefined,
        duration: data.duration,
        specialRequest: data.specialRequest,
        clientName: data.clientName,
        clientEmail: data.clientEmail,
        clientPhone: data.clientPhone,
        notes: data.notes,
      };

      const response = await bookingApi.createEOBooking(payload);

      if (response.status === "success" && response.data) {
        toast({
          title: "Booking Berhasil!",
          description: "Booking Anda telah dibuat. Silakan lanjutkan pembayaran.",
        });

        // Close dialog and trigger callback
        onOpenChange(false);
        reset();

        // Call success callback with booking data
        if (onSuccess) {
          onSuccess(response.data);
        }
      }
    } catch (error: any) {
      console.error("Booking error:", error);
      toast({
        variant: "destructive",
        title: "Booking Gagal",
        description:
          error.message || "Terjadi kesalahan saat membuat booking. Silakan coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Book EO Package</DialogTitle>
          <DialogDescription>
            Isi formulir di bawah untuk melakukan booking paket{" "}
            <span className="font-semibold">{packageData.name}</span> dari{" "}
            <span className="font-semibold">{portfolioName}</span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Event Information Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Informasi Event
            </h3>

            <div className="space-y-2">
              <Label htmlFor="eventName">
                Nama Event <span className="text-red-500">*</span>
              </Label>
              <Input
                id="eventName"
                placeholder="Contoh: Wedding Anniversary, Corporate Meeting"
                {...register("eventName", {
                  required: "Nama event harus diisi",
                })}
              />
              {errors.eventName && (
                <p className="text-sm text-red-500">{errors.eventName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="eventDate" className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Tanggal Event <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="eventDate"
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  {...register("eventDate", {
                    required: "Tanggal event harus diisi",
                  })}
                />
                {errors.eventDate && (
                  <p className="text-sm text-red-500">{errors.eventDate.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventTime" className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Waktu Event
                </Label>
                <Input
                  id="eventTime"
                  type="time"
                  {...register("eventTime")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Lokasi <span className="text-red-500">*</span>
              </Label>
              <Input
                id="location"
                placeholder="Kota atau area umum"
                {...register("location", {
                  required: "Lokasi harus diisi",
                })}
              />
              {errors.location && (
                <p className="text-sm text-red-500">{errors.location.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Alamat Lengkap</Label>
              <Textarea
                id="address"
                placeholder="Alamat lengkap venue (opsional)"
                rows={2}
                {...register("address")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="guestCount" className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Jumlah Tamu
                </Label>
                <Input
                  id="guestCount"
                  type="number"
                  min="1"
                  placeholder="Estimasi jumlah tamu"
                  {...register("guestCount")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Durasi Event</Label>
                <Input
                  id="duration"
                  placeholder="Contoh: 3 jam, Full day"
                  {...register("duration")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="specialRequest">Permintaan Khusus</Label>
              <Textarea
                id="specialRequest"
                placeholder="Jelaskan permintaan khusus atau detail tambahan untuk event Anda"
                rows={3}
                {...register("specialRequest")}
              />
            </div>
          </div>

          {/* Client Information Section */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <User className="w-5 h-5" />
              Informasi Kontak
            </h3>

            <div className="space-y-2">
              <Label htmlFor="clientName">
                Nama Lengkap <span className="text-red-500">*</span>
              </Label>
              <Input
                id="clientName"
                placeholder="Nama lengkap Anda"
                {...register("clientName", {
                  required: "Nama lengkap harus diisi",
                })}
              />
              {errors.clientName && (
                <p className="text-sm text-red-500">{errors.clientName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientEmail" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="clientEmail"
                type="email"
                placeholder="email@example.com"
                {...register("clientEmail", {
                  required: "Email harus diisi",
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "Format email tidak valid",
                  },
                })}
              />
              {errors.clientEmail && (
                <p className="text-sm text-red-500">{errors.clientEmail.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientPhone" className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                Nomor Telepon <span className="text-red-500">*</span>
              </Label>
              <Input
                id="clientPhone"
                type="tel"
                placeholder="08xxxxxxxxxx"
                {...register("clientPhone", {
                  required: "Nomor telepon harus diisi",
                })}
              />
              {errors.clientPhone && (
                <p className="text-sm text-red-500">{errors.clientPhone.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Catatan Tambahan</Label>
              <Textarea
                id="notes"
                placeholder="Informasi tambahan yang ingin disampaikan"
                rows={2}
                {...register("notes")}
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#73b4f5] hover:bg-[#5ea0e6]"
            >
              {isSubmitting ? "Memproses..." : "Lanjut ke Pembayaran"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
