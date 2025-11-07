"use client";

import { useParams, useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { mapMcProfileToBookingService } from "@/components/admin/booking/service-mappers";
import type { BookingService } from "@/components/admin/booking/types";
import type { MCProfileDto } from "@/lib/api/admin/bookingServices";
import { API_BASE_URL, type ApiResponse } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  MessageCircle,
  MapPin,
  Mail,
  Phone,
  Mic,
  Share2,
  Users,
  UserIcon,
  Quote,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useState, useEffect, useMemo } from "react";
import {
  normalizeWhatsappNumber,
  usePrimaryWhatsapp,
} from "@/hooks/usePrimaryWhatsapp";
import { toast } from "@/hooks/use-toast";

const FALLBACK_SERVICE_IMAGE = "/images/feature/10.jpg";

type McDetailResponse = ApiResponse<MCProfileDto>;
type ShowcaseResponse = ApiResponse<{
  mcProfiles: MCProfileDto[];
  eoPortfolios?: unknown[];
}>;

function parseMinPrice(range?: string | null): number {
  if (!range) return 0;
  const first = range.split("-")[0].toLowerCase();
  let num = 0;
  if (first.includes("jt")) {
    const cleaned = first.replace(/[^0-9.,]/g, "").replace(",", ".");
    num = parseFloat(cleaned) * 1_000_000;
  } else if (first.includes("k")) {
    const cleaned = first.replace(/[^0-9.,]/g, "").replace(",", ".");
    num = parseFloat(cleaned) * 1_000;
  } else {
    const cleaned = first.replace(/[^0-9]/g, "");
    num = parseInt(cleaned || "0", 10);
  }
  return Number.isNaN(num) ? 0 : Math.round(num);
}

function formatRupiah(value: number) {
  return value.toLocaleString("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });
}

const StarRatingIcon = ({
  filled,
  className,
}: {
  filled: boolean;
  className?: string;
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`${filled ? "text-yellow-400" : "text-gray-300"} ${
      className ?? "w-4 h-4"
    }`}
    aria-hidden="true"
  >
    <path
      d="M12 .75l3.09 6.26 6.91 1.01-5 4.87 1.18 6.88L12 16.77l-6.18 3.25 1.18-6.88-5-4.87 6.91-1.01L12 .75z"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={filled ? 0 : 1.5}
    />
  </svg>
);

export default function MCProfilePage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) ?? "";
  const { user } = useAuth(); // Use AuthContext for user state

  const [mcProfile, setMcProfile] = useState<MCProfileDto | null>(null);
  const [mc, setMc] = useState<BookingService | null>(null);
  const [recommendations, setRecommendations] = useState<BookingService[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);
  const { number: primaryWhatsappNumber } = usePrimaryWhatsapp();

  const openWhatsapp = (message?: string, rawNumber?: string | null) => {
    const sanitizedNumber =
      normalizeWhatsappNumber(rawNumber ?? null) ?? primaryWhatsappNumber;
    if (typeof window === "undefined") {
      return;
    }
    const url = `https://wa.me/${sanitizedNumber}${
      message ? `?text=${encodeURIComponent(message)}` : ""
    }`;
    window.open(url, "_blank");
  };

  useEffect(() => {
    if (!slug) return;

    let isMounted = true;
    const controller = new AbortController();
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;

    const fetchRecommendations = async (excludeId: string) => {
      try {
        const res = await fetch(`${API_BASE_URL}/booking/showcase`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Failed to load showcase (${res.status})`);
        }

        const payload: ShowcaseResponse = await res.json();
        if (!isMounted) return;

        const mcList = (payload.data?.mcProfiles ?? [])
          .filter((item) => item.id !== excludeId && item.isActive)
          .map(mapMcProfileToBookingService);

        setRecommendations(mcList.slice(0, 3));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("Failed to load MC recommendations", err);
      }
    };

    const loadProfile = async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const res = await fetch(`${API_BASE_URL}/booking/mc/${slug}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (res.status === 404) {
          if (!isMounted) return;
          setMc(null);
          setMcProfile(null);
          setNotFound(true);
          redirectTimer = setTimeout(() => router.replace("/booking"), 2000);
          return;
        }

        if (!res.ok) {
          throw new Error(`Failed to load MC profile (${res.status})`);
        }

        const payload: McDetailResponse = await res.json();
        if (!isMounted) return;

        const profile = payload.data ?? null;
        if (!profile) {
          setMc(null);
          setMcProfile(null);
          setNotFound(true);
          redirectTimer = setTimeout(() => router.replace("/booking"), 2000);
          return;
        }

        setMcProfile(profile);
        const mapped = mapMcProfileToBookingService(profile);
        setMc(mapped);

        await fetchRecommendations(profile.id);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("Failed to load MC profile", err);
        if (!isMounted) return;
        setError("Gagal memuat data MC. Silakan coba lagi.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
      controller.abort();
      if (redirectTimer) {
        clearTimeout(redirectTimer);
      }
    };
  }, [slug, router]);

  // Booking modal state
  const [openBooking, setOpenBooking] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2>(1); // 1 = availability check, 2 = booking form
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingData, setBookingData] = useState({
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    eventType: "",
    eventDate: "",
    eventTime: "",
    location: "",
    duration: "", // jam (string -> number saat kalkulasi)
    audienceSize: "",
    mcStyle: "",
    additionalNotes: "",
  }); // removed budgetRange
  const updateBooking = (k: keyof typeof bookingData, v: string) =>
    setBookingData((p) => ({ ...p, [k]: v }));

  const canSubmit =
    bookingData.clientName &&
    bookingData.clientEmail &&
    bookingData.eventType &&
    bookingData.eventDate &&
    bookingData.location;

  // Kalkulasi harga otomatis (sama dengan halaman booking utama)
  const computedPrice = useMemo(() => {
    if (!mc || !mc.priceRange) return null;

    // Get base price
    const base = mc.numericPrice ?? parseMinPrice(mc.priceRange);
    if (!base) return null;

    // Determine pricing type
    const isHourly =
      mc.pricingType === "CUSTOM" ||
      mc.priceRange?.toLowerCase().includes("/ jam");

    // FIXED price - no calculation needed
    if (!isHourly) {
      return {
        total: base,
        display: formatRupiah(base),
        type: "FIXED" as const,
      };
    }

    // HOURLY price - only need duration (no style multiplier)
    if (!bookingData.duration) return null;

    const dur = parseInt(bookingData.duration, 10);
    if (isNaN(dur) || dur <= 0) return null;

    // Simple calculation: base price × duration
    const total = base * dur;
    return {
      total,
      display: formatRupiah(total),
      type: "HOURLY" as const,
    };
  }, [bookingData.duration, mc]);

  const handleBookingSubmit = async () => {
    if (!canSubmit || !mc) return;
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 800));

    const msg = `Halo ${mc.name}, saya ingin booking Anda sebagai MC.

Detail Acara:
• Jenis Acara: ${bookingData.eventType}
• Style MC: ${bookingData.mcStyle || "-"}
• Tanggal: ${bookingData.eventDate}
• Waktu: ${bookingData.eventTime || "-"}
• Durasi: ${bookingData.duration || "-"} jam
• Lokasi: ${bookingData.location}
• Perkiraan Audiens: ${bookingData.audienceSize || "-"}
• Perkiraan Biaya (otomatis): ${computedPrice?.display || "Belum terhitung"}

Kontak Client:
• Nama: ${bookingData.clientName}
• Email: ${bookingData.clientEmail}
• Telepon: ${bookingData.clientPhone || "-"}

Catatan Tambahan:
${bookingData.additionalNotes || "-"}

Mohon konfirmasi ketersediaan & proposal. Terima kasih.`;

    openWhatsapp(msg, mc.contact.whatsapp);
    setIsSubmitting(false);
    setOpenBooking(false);
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-24 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-gray-600">Memuat profil MC...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (notFound) {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-24 flex items-center justify-center">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">
              MC tidak ditemukan
            </h1>
            <p className="text-gray-600 text-sm">
              Mengarahkan kembali ke halaman booking...
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-24 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                Gagal memuat data MC
              </h1>
              <p className="text-gray-600 text-sm">{error}</p>
            </div>
            <Button onClick={() => router.push("/booking")}>
              Kembali ke Booking
            </Button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!mc || !mcProfile) {
    return (
      <>
        <Header />
        <main className="min-h-screen pt-24 flex items-center justify-center">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">
              Data MC belum tersedia
            </h1>
            <p className="text-gray-600 text-sm">
              Silakan kembali ke halaman booking untuk memilih MC lainnya.
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const availabilityMessage = `Halo ${mc.name}, saya ingin memastikan ketersediaan Anda untuk acara kami.`;
  const galleryRequestMessage = `Halo ${mc.name}, boleh dibagikan contoh dokumentasi/portfolio lengkap?`;

  const galleryItems = mc.historyGallery ?? [];
  const testimonials = mcProfile.testimonials ?? [];
  const displayedSkills = (mc.skills ?? []).slice(0, 3);
  const profileImage = mc.image ?? FALLBACK_SERVICE_IMAGE;
  const priceRangeLabel = mc.priceRange || "Hubungi untuk detail";
  const portfolioItems = mc.portfolio ?? [];
  const totalEventsLabel = mc.totalEvents ?? 0;
  const ratingLabel = mc.rating.toFixed(1).replace(/\.0$/, "");
  const experienceLabel = mc.experience?.trim().length
    ? mc.experience
    : mc.yearsExperience
    ? `${mc.yearsExperience}+ tahun`
    : "Pengalaman disesuaikan";
  const bioText = mc.bio?.trim().length
    ? mc.bio
    : "Profil MC akan diperbarui oleh tim HostPro.";
  const formatWhatsappDisplay = (value?: string | null) => {
    if (!value || !value.trim()) return "-";
    return value.startsWith("+") ? value : `+${value}`;
  };
  const formatContactDisplay = (value?: string | null) =>
    value && value.trim().length ? value : "-";

  return (
    <>
      <Header />
      <main className="pt-24">
        {/* HERO PROFILE */}
        <section className="relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center mb-6">
              <Button
                variant="ghost"
                size="sm"
                className="pr-2"
                onClick={() => router.push("/booking")} // changed from router.back()
              >
                <ArrowLeft className="w-4 h-4 mr-1" /> Kembali
              </Button>
            </div>
            <div className="grid gap-10 lg:grid-cols-3">
              {/* Left - Photo */}
              <div className="lg:col-span-1">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl ring-1 ring-blue-100 aspect-[3/4] group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profileImage}
                    alt={mc.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                    {mc.specialty && (
                      <Badge className="bg-white/90 text-gray-800 border-0 text-xs shadow">
                        {mc.specialty}
                      </Badge>
                    )}
                    <Badge className="gradient-primary text-white border-0 text-xs">
                      Rating {ratingLabel}
                    </Badge>
                  </div>
                  {displayedSkills.length > 0 && (
                    <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
                      {displayedSkills.map((skill) => (
                        <Badge
                          key={skill}
                          className="bg-white/80 text-gray-800 border-0 text-[10px]"
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right - Details */}
              <div className="lg:col-span-2 flex flex-col">
                <div className="mb-6">
                  <Badge className="mb-4 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white border-0">
                    Profil MC
                  </Badge>
                  <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-gray-900 mb-4 leading-tight">
                    {mc.name}
                  </h1>
                  <p className="text-lg text-gray-600 max-w-2xl mb-6 leading-relaxed">
                    {bioText}
                  </p>
                  <div className="flex flex-wrap gap-6 text-sm text-gray-700 mb-6">
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 text-blue-600 mr-2" />{" "}
                      {experienceLabel}
                    </div>
                    <div className="flex items-center">
                      <Award className="w-4 h-4 text-blue-600 mr-2" />{" "}
                      {totalEventsLabel}+ Event
                    </div>
                    <div className="flex items-center">
                      <StarRatingIcon filled className="w-4 h-4 mr-1" />{" "}
                      {ratingLabel}
                    </div>
                    <div className="flex items-center">
                      <Mic className="w-4 h-4 text-blue-600 mr-2" />{" "}
                      {mc.skills?.length ?? 0} Keahlian
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button
                      size="lg"
                      className="text-white"
                      style={{
                        background:
                          "linear-gradient(135deg,#f5dcaf 0%,#73b4f5 100%)",
                      }}
                      onClick={() => {
                        // Pre-fill form with user data if logged in
                        if (user) {
                          setBookingData({
                            clientName: user?.name || "",
                            clientEmail: user?.email || "",
                            clientPhone: user?.phone || "",
                            eventType: "",
                            eventDate: "",
                            eventTime: "",
                            location: "",
                            duration: "",
                            audienceSize: "",
                            mcStyle: "",
                            additionalNotes: "",
                          });
                        }
                        setBookingStep(1); // Reset to step 1
                        setOpenBooking(true);
                      }}
                    >
                      <MessageCircle className="w-5 h-5 mr-2" />
                      Ajukan Booking
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() =>
                        navigator.share?.({
                          title: mc.name,
                          text: bioText || mc.specialty || mc.name,
                          url: window.location.href,
                        })
                      }
                    >
                      <Share2 className="w-5 h-5 mr-2" /> Bagikan
                    </Button>
                  </div>
                </div>

                {/* Availability */}
                <div className="grid md:grid-cols-2 gap-8">
                  <Card className="border-0 shadow-lg">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <Calendar className="w-4 h-4 mr-2" /> Ketersediaan
                        (Konfirmasi WA)
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Jadwal dapat berubah secara dinamis. Silakan konfirmasi
                        langsung lewat WhatsApp untuk memastikan tanggal yang
                        Anda inginkan masih tersedia.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-blue-200 text-blue-700 hover:bg-blue-50"
                        onClick={() =>
                          openWhatsapp(availabilityMessage, mc.contact.whatsapp)
                        }
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Tanya Ketersediaan
                      </Button>
                      <p className="mt-3 text-[11px] text-gray-500">
                        * Respons biasanya &lt; 10 menit pada jam kerja.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-lg">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <Users className="w-4 h-4 mr-2" /> Portfolio
                      </h3>
                      {portfolioItems.length > 0 ? (
                        <ul className="space-y-2 text-sm text-gray-600">
                          {portfolioItems.map((item) => (
                            <li key={item} className="flex items-start">
                              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 mr-2" />{" "}
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">
                          Portfolio akan diperbarui segera.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Pricing & Contact */}
                <div className="mt-8 grid gap-8">
                  <Card className="border-0 shadow-lg">
                    <CardContent className="p-6">
                      <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <Award className="w-4 h-4 mr-2" /> Harga & Paket
                      </h3>
                      <p className="text-2xl font-bold text-gray-900 mb-1">
                        {priceRangeLabel}
                      </p>
                      <p className="text-xs text-gray-500 mb-4">
                        *Variatif tergantung jenis & durasi acara
                      </p>
                      <Button
                        className="text-white w-full"
                        style={{
                          background:
                            "linear-gradient(135deg,#f5dcaf 0%,#73b4f5 100%)",
                        }}
                        onClick={() =>
                          openWhatsapp(availabilityMessage, mc.contact.whatsapp)
                        }
                      >
                        Cek Ketersediaan
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GALLERY SECTION */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-3">
                  Galeri Riwayat MC
                </h2>
                <p className="text-gray-600 max-w-xl text-sm md:text-base">
                  Beberapa dokumentasi visual dari berbagai jenis acara yang
                  pernah dibawakan.
                </p>
              </div>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
                onClick={() =>
                  openWhatsapp(galleryRequestMessage, mc.contact.whatsapp)
                }
              >
                Minta Contoh Lengkap
              </Button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleryItems.length > 0 ? (
                galleryItems.map((item, index) => {
                  const imageSource = item.image?.trim().length
                    ? item.image
                    : profileImage;
                  const caption =
                    item.caption?.trim() ||
                    item.title?.trim() ||
                    "Dokumentasi Acara";
                  const key = item.id ?? `gallery-${index}`;
                  return (
                    <div
                      key={key}
                      className="group relative overflow-hidden rounded-2xl shadow-md hover:shadow-xl transition-all"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageSource}
                        alt={caption}
                        className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 group-hover:opacity-70 transition-opacity" />
                      <div className="absolute bottom-4 left-4">
                        <span className="px-3 py-1 text-xs font-medium rounded-full bg-white/90 text-gray-800 shadow">
                          {caption}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <Card className="border-dashed border-2 border-gray-200 bg-gray-50 shadow-none">
                  <CardContent className="py-12 text-center text-gray-500 text-sm">
                    Dokumentasi galeri akan segera tersedia untuk {mc.name}.
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS SECTION */}
        <section className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-4 gradient-primary text-white border-0">
                Testimoni
              </Badge>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Apa Kata Klien?
              </h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Feedback nyata yang mencerminkan konsistensi kualitas performa{" "}
                {mc.name}.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {testimonials.length > 0 ? (
                testimonials.map((testimonial, index) => {
                  const avatar = testimonial.avatarUrl?.trim().length
                    ? testimonial.avatarUrl
                    : profileImage;
                  const clientRole = testimonial.clientRole?.trim() ?? "Klien";
                  const eventLabel = testimonial.eventType?.trim() ?? "Acara";
                  const rawRating = testimonial.rating as unknown;
                  let ratingValueCandidate: number | null = null;

                  if (rawRating === null || rawRating === undefined) {
                    ratingValueCandidate = null;
                  } else if (typeof rawRating === "number") {
                    ratingValueCandidate = rawRating;
                  } else if (typeof rawRating === "string") {
                    const parsed = Number.parseFloat(rawRating);
                    ratingValueCandidate = Number.isFinite(parsed)
                      ? parsed
                      : null;
                  } else if (
                    typeof rawRating === "object" &&
                    rawRating !== null &&
                    typeof (rawRating as { toString?: () => string })
                      .toString === "function"
                  ) {
                    const stringified = (
                      rawRating as { toString: () => string }
                    ).toString();
                    const parsed = Number.parseFloat(stringified);
                    ratingValueCandidate = Number.isFinite(parsed)
                      ? parsed
                      : null;
                  }

                  const ratingValue = ratingValueCandidate ?? 0;
                  const filledStars = Math.max(
                    0,
                    Math.min(5, Math.round(ratingValue))
                  );
                  const key = testimonial.id ?? `testimonial-${index}`;

                  return (
                    <Card
                      key={key}
                      className="border-0 shadow-lg hover:shadow-xl transition-all relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5]" />
                      <CardContent className="p-6 flex flex-col h-full">
                        <div className="flex items-center gap-3 mb-4">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={avatar}
                            alt={testimonial.clientName}
                            className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow"
                          />
                          <div>
                            <p className="font-semibold text-gray-900 text-sm leading-tight">
                              {testimonial.clientName}
                            </p>
                            <p className="text-[11px] text-blue-600 font-medium">
                              {clientRole}
                            </p>
                          </div>
                          <Quote className="w-6 h-6 ml-auto text-blue-400 opacity-40" />
                        </div>
                        <p className="text-sm text-gray-600 leading-relaxed mb-4 flex-1">
                          “{testimonial.feedback}”
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-1">
                            {[...Array(5)].map((_, starIndex) => (
                              <StarRatingIcon
                                key={starIndex}
                                filled={starIndex < filledStars}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-medium bg-white/70 backdrop-blur px-2 py-1 rounded-full text-gray-700">
                            {eventLabel}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card className="md:col-span-3 border-dashed border-2 border-blue-200 bg-white/60 shadow-none">
                  <CardContent className="py-12 text-center text-sm text-blue-600">
                    Belum ada testimoni yang ditampilkan. Jadilah klien pertama
                    yang memberikan ulasan untuk {mc.name}.
                  </CardContent>
                </Card>
              )}
            </div>
            <div className="text-center mt-12">
              <Button
                size="lg"
                className="gradient-primary text-white hover:opacity-90"
                onClick={() => openWhatsapp()}
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                Konsultasi & Booking
              </Button>
            </div>
          </div>
        </section>

        {/* MORE MC SUGGESTIONS */}
        <section className="py-20 bg-gradient-to-br from-blue-50 to-purple-50 mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-2xl font-bold text-gray-900">MC Lainnya</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/booking")}
              >
                Lihat Semua
              </Button>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {recommendations.length > 0 ? (
                recommendations.map((other) => {
                  const otherImage = other.image ?? FALLBACK_SERVICE_IMAGE;
                  const otherExperience = other.experience?.trim().length
                    ? other.experience
                    : other.yearsExperience
                    ? `${other.yearsExperience}+ tahun`
                    : "Pengalaman fleksibel";
                  const otherRating = other.rating
                    .toFixed(1)
                    .replace(/\.0$/, "");
                  return (
                    <Card
                      key={other.id}
                      className="group overflow-hidden border-0 shadow hover:shadow-lg transition-all duration-300"
                    >
                      <div className="relative h-56 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={otherImage}
                          alt={other.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        {other.specialty && (
                          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                            <Badge className="bg-white/80 text-gray-800 border-0 text-[10px]">
                              {other.specialty}
                            </Badge>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-5">
                        <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-blue-600">
                          {other.name}
                        </h3>
                        <p className="text-xs text-gray-600 line-clamp-2 mb-3">
                          {other.bio || "Profil akan segera diperbarui."}
                        </p>
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                          <span className="flex items-center">
                            <StarRatingIcon filled className="w-3 h-3 mr-1" />{" "}
                            {otherRating}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 text-blue-600 mr-1" />{" "}
                            {otherExperience}
                          </span>
                          <span className="flex items-center">
                            <Award className="w-3 h-3 text-blue-600 mr-1" />{" "}
                            {`${other.totalEvents ?? 0}+ evt`}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          className="w-full text-white"
                          style={{
                            background:
                              "linear-gradient(135deg,#f5dcaf 0%,#73b4f5 100%)",
                          }}
                          onClick={() =>
                            router.push(`/booking/mc/${other.slug}`)
                          }
                        >
                          Lihat Profil
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card className="md:col-span-3 border-dashed border-2 border-blue-200 bg-white/60 shadow-none">
                  <CardContent className="py-12 text-center text-sm text-blue-600">
                    MC rekomendasi akan muncul setelah profil lainnya aktif.
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Booking Modal */}
      <Dialog
        open={openBooking}
        onOpenChange={(open) => {
          setOpenBooking(open);
          if (!open) setBookingStep(1); // Reset step when closing
        }}
      >
        <DialogContent className="w-[95%] sm:w-[92%] sm:max-w-2xl max-h-[85vh] sm:max-h-[90vh] rounded-xl sm:rounded-2xl p-0 border border-gray-100 shadow-xl overflow-y-auto hide-scrollbar bg-white focus:outline-none">
          {mc && (
            <>
              <div className="relative">
                <div className="h-24 sm:h-28 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5]" />
                <div className="absolute -bottom-8 sm:-bottom-10 left-1/2 -translate-x-1/2">
                  <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl ring-4 ring-white overflow-hidden shadow-lg shadow-black/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={profileImage}
                      alt={mc.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
              <DialogHeader className="px-4 sm:px-6 pt-12 sm:pt-16 pb-4 sm:pb-5 text-center">
                <DialogTitle className="text-lg sm:text-xl font-bold">
                  {mc.name}
                </DialogTitle>
                <DialogDescription className="text-xs sm:text-sm text-gray-600 leading-relaxed px-2">
                  {bookingStep === 1
                    ? "Pastikan ketersediaan MC sebelum melanjutkan booking"
                    : "Lengkapi detail acara Anda untuk melakukan pembayaran"}
                </DialogDescription>
              </DialogHeader>

              {/* STEP 1: Availability Check */}
              {bookingStep === 1 && (
                <div className="px-4 sm:px-6 pb-6 space-y-4 sm:space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6 space-y-3 sm:space-y-4">
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm sm:text-base text-gray-900 mb-1 sm:mb-2">
                          Langkah 1: Cek Ketersediaan
                        </h4>
                        <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4">
                          Sebelum melakukan booking dan pembayaran, pastikan
                          terlebih dahulu ketersediaan MC pada tanggal yang Anda
                          inginkan melalui WhatsApp.
                        </p>
                        <Button
                          className="w-full h-12 sm:h-11 bg-green-500 hover:bg-green-600 text-white text-base sm:text-base font-semibold"
                          onClick={() => {
                            const msg = `Halo ${mc.name}, saya ingin booking MC untuk acara saya. Mohon informasi ketersediaan waktu.`;
                            openWhatsapp(msg, mc.contact.whatsapp);
                          }}
                        >
                          <MessageCircle className="w-4 h-4 mr-2" />
                          <span className="hidden sm:inline">
                            Tanya Ketersediaan via WhatsApp
                          </span>
                          <span className="sm:hidden">Tanya via WhatsApp</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg p-4 sm:p-6 text-white space-y-3 sm:space-y-4">
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm sm:text-base mb-1 sm:mb-2">
                          Langkah 2: Booking di Platform
                        </h4>
                        <p className="text-xs sm:text-sm text-white/90 mb-3 sm:mb-4">
                          Setelah memastikan ketersediaan, lanjutkan dengan form
                          booking dan lakukan pembayaran langsung di platform
                          kami.
                        </p>
                        <Button
                          className="w-full h-12 sm:h-11 bg-white text-blue-600 hover:bg-gray-100 text-base sm:text-base font-semibold"
                          onClick={() => setBookingStep(2)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          <span className="hidden sm:inline">
                            Sudah Tanya? Booking Sekarang
                          </span>
                          <span className="sm:hidden">Booking Sekarang</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Booking Form */}
              {bookingStep === 2 && (
                <div className="px-4 sm:px-6 pb-6 space-y-6 sm:space-y-8">
                  {/* Informasi Acara */}
                  <div className="space-y-3 sm:space-y-4">
                    <h4 className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1 sm:gap-2">
                      <Calendar className="w-3 h-3" /> Informasi Acara
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Mic className="w-3 h-3 text-blue-500" />
                          Jenis Acara *
                        </label>
                        <select
                          className="w-full rounded-lg border border-gray-200 bg-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.eventType}
                          onChange={(e) =>
                            updateBooking("eventType", e.target.value)
                          }
                        >
                          <option value="">Pilih...</option>
                          <option>Wedding</option>
                          <option>Corporate Event</option>
                          <option>Conference / Seminar</option>
                          <option>Product Launch</option>
                          <option>Festival / Entertainment</option>
                          <option>Graduation</option>
                          <option>Lainnya</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-blue-500" />
                          Tanggal Acara *
                        </label>
                        <input
                          type="date"
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.eventDate}
                          onChange={(e) =>
                            updateBooking("eventDate", e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-500" />
                          Waktu (perkiraan)
                        </label>
                        <input
                          type="time"
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.eventTime}
                          onChange={(e) =>
                            updateBooking("eventTime", e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-500" />
                          Durasi (jam)
                        </label>
                        <input
                          type="number"
                          min={1}
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.duration}
                          onChange={(e) =>
                            updateBooking("duration", e.target.value)
                          }
                          placeholder="cth: 4"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-blue-500" />
                          Lokasi / Venue *
                        </label>
                        <input
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.location}
                          onChange={(e) =>
                            updateBooking("location", e.target.value)
                          }
                          placeholder="Hotel / Gedung / Kota"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Users className="w-3 h-3 text-blue-500" />
                          Perkiraan Audiens
                        </label>
                        <input
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.audienceSize}
                          onChange={(e) =>
                            updateBooking("audienceSize", e.target.value)
                          }
                          placeholder="cth: 300"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-blue-500" />
                          Style MC
                        </label>
                        <select
                          className="w-full rounded-lg border border-gray-200 bg-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.mcStyle}
                          onChange={(e) =>
                            updateBooking("mcStyle", e.target.value)
                          }
                        >
                          <option value="">Pilih...</option>
                          <option value="Formal">Formal</option>
                          <option value="Semi-Formal">Semi-Formal</option>
                          <option value="Santai / Non-Formal">
                            Santai / Non-Formal
                          </option>
                          <option value="Fleksibel (Menyesuaikan)">
                            Fleksibel (Menyesuaikan)
                          </option>
                        </select>
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <FileText className="w-3 h-3 text-blue-500" />
                          Catatan Tambahan
                        </label>
                        <textarea
                          rows={3}
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                          value={bookingData.additionalNotes}
                          onChange={(e) =>
                            updateBooking("additionalNotes", e.target.value)
                          }
                          placeholder="Rundown singkat / kebutuhan khusus / bahasa / dresscode ..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Data Kontak */}
                  <div className="space-y-3 sm:space-y-4">
                    <h4 className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1 sm:gap-2">
                      <UserIcon className="w-3 h-3" /> Data Kontak
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <UserIcon className="w-3 h-3 text-blue-500" />
                          Nama Lengkap *
                        </label>
                        <input
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.clientName}
                          onChange={(e) =>
                            updateBooking("clientName", e.target.value)
                          }
                          placeholder="Nama Anda"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Mail className="w-3 h-3 text-blue-500" />
                          Email *
                        </label>
                        <input
                          type="email"
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.clientEmail}
                          onChange={(e) =>
                            updateBooking("clientEmail", e.target.value)
                          }
                          placeholder="email@example.com"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-blue-500" />
                          No. Telepon / WA
                        </label>
                        <input
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={bookingData.clientPhone}
                          onChange={(e) =>
                            updateBooking("clientPhone", e.target.value)
                          }
                          placeholder="08xxxxxxxxxx"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="space-y-3 pt-3 sm:pt-4 border-t">
                    <div className="text-center">
                      <p className="text-[10px] sm:text-xs font-semibold tracking-wide text-gray-500 uppercase">
                        Total Biaya
                      </p>
                      <p className="text-lg sm:text-xl font-bold text-gray-900">
                        {computedPrice?.display || "Isi durasi terlebih dahulu"}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-gray-500 px-2">
                        {computedPrice?.type === "FIXED"
                          ? `Harga tetap (${mc.priceRange})`
                          : computedPrice
                          ? `Dihitung dari ${mc.priceRange} × ${bookingData.duration} jam`
                          : `Harga dasar ${mc.priceRange} - Isi durasi untuk kalkulasi`}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-3 pt-2">
                      <Button
                        variant="outline"
                        className="flex-1 h-12 sm:h-11 rounded-lg text-base sm:text-base font-semibold border-2"
                        onClick={() => {
                          setBookingStep(1);
                          setOpenBooking(false);
                        }}
                        disabled={isSubmitting}
                      >
                        Batal
                      </Button>
                      <Button
                        className="flex-1 h-12 sm:h-11 text-white rounded-lg disabled:opacity-60 text-base sm:text-base font-semibold"
                        style={{
                          background:
                            "linear-gradient(135deg,#f5dcaf 0%,#73b4f5 100%)",
                        }}
                        disabled={!canSubmit || isSubmitting}
                        onClick={handleBookingSubmit}
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            <span className="hidden sm:inline">
                              Memproses...
                            </span>
                            <span className="sm:hidden">Proses...</span>
                          </>
                        ) : (
                          <>
                            <Calendar className="w-4 h-4 mr-2" />
                            <span className="hidden sm:inline">
                              Bayar & Booking Sekarang
                            </span>
                            <span className="sm:hidden">Bayar Sekarang</span>
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-gray-500 text-center px-2">
                      Pembayaran menggunakan Midtrans (Aman & Terpercaya)
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <style jsx global>{`
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <Footer />
    </>
  );
}
