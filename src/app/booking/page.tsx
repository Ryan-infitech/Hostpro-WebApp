"use client";

import { useState, useEffect } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DynamicSEO from "@/components/seo/DynamicSEO";
import { generateServiceSchema } from "@/components/seo/StructuredData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarPicker } from "@/components/ui/calendar"; // renamed
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { bookingApi, CreateMCBookingPayload } from "@/lib/api/booking";
import {
  normalizeWhatsappNumber,
  usePrimaryWhatsapp,
} from "@/hooks/usePrimaryWhatsapp";
import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  DollarSign,
  Mic,
  Users,
  Sparkles,
  FileText,
  User as UserIcon,
  Mail,
  Phone,
  Search, // added
  Star, // added
  StarHalf,
  CheckCircle, // added
  CheckCircle2, // added for step 2 button
  Award, // added
  MessageCircle, // added (used in multiple buttons)
  Eye, // added
  Heart, // added
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import {
  mapEOPortfolioToBookingService,
  mapMcProfileToBookingService,
} from "@/components/admin/booking/service-mappers";
import type { BookingService } from "@/components/admin/booking/types";
import type {
  EOPortfolioDto,
  MCProfileDto,
} from "@/lib/api/admin/bookingServices";
import { API_BASE_URL } from "@/lib/api";

type ServiceProfile = BookingService;

type ShowcaseResponse = {
  status: string;
  message: string;
  data?: {
    mcProfiles: MCProfileDto[];
    eoPortfolios: EOPortfolioDto[];
  };
};

const FALLBACK_SERVICE_IMAGE = "/images/feature/10.jpg";

const pickServiceImage = (service: ServiceProfile): string => {
  if (service.image && service.image.trim().length) {
    return service.image;
  }
  const firstPhoto = service.photos?.find((photo) => !!photo?.trim());
  return firstPhoto ?? FALLBACK_SERVICE_IMAGE;
};

interface BookingFormData {
  serviceType: string;
  eventDate: Date | undefined;
  eventTime: string;
  location: string;
  budgetRange: string;
  eventType: string;
  guestCount: string;
  eventDetails: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
}

export default function BookingPage() {
  const router = useRouter();
  const { user } = useAuth(); // Use AuthContext for user state
  const { number: primaryWhatsappNumber } = usePrimaryWhatsapp();
  const [formData, setFormData] = useState<BookingFormData>({
    serviceType: "",
    eventDate: undefined,
    eventTime: "",
    location: "",
    budgetRange: "",
    eventType: "",
    guestCount: "",
    eventDetails: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
  });
  const [showResults, setShowResults] = useState<boolean>(false);
  const [filteredServices, setFilteredServices] = useState<ServiceProfile[]>(
    []
  );
  const [selectedService, setSelectedService] = useState<ServiceProfile | null>(
    null
  );
  const [mcServices, setMcServices] = useState<ServiceProfile[]>([]);
  const [eoServices, setEoServices] = useState<ServiceProfile[]>([]);
  const [allServices, setAllServices] = useState<ServiceProfile[]>([]);
  const [loadingServices, setLoadingServices] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [openBooking, setOpenBooking] = useState(false); // added
  const [bookingStep, setBookingStep] = useState<1 | 2>(1); // 1 = availability check, 2 = booking form
  const [mcBookingData, setMcBookingData] = useState({
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    eventType: "",
    eventDate: "",
    eventTime: "",
    location: "",
    duration: "",
    audienceSize: "",
    mcStyle: "",
    additionalNotes: "",
  }); // added
  const updateMcBooking = (k: keyof typeof mcBookingData, v: string) =>
    setMcBookingData((p) => ({ ...p, [k]: v }));

  const openWhatsapp = (message?: string, rawNumber?: string | null) => {
    const targetNumber =
      normalizeWhatsappNumber(rawNumber) ?? primaryWhatsappNumber;
    const url = `https://wa.me/${targetNumber}${
      message ? `?text=${encodeURIComponent(message)}` : ""
    }`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  };

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const loadShowcase = async () => {
      setLoadingServices(true);
      try {
        const response = await fetch(`${API_BASE_URL}/booking/showcase`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load showcase (${response.status})`);
        }

        const payload: ShowcaseResponse = await response.json();
        if (!isMounted) return;

        const mcData = (payload.data?.mcProfiles ?? []).map(
          mapMcProfileToBookingService
        );
        const eoData = (payload.data?.eoPortfolios ?? []).map(
          mapEOPortfolioToBookingService
        );
        const combined = [...mcData, ...eoData];

        setMcServices(mcData);
        setEoServices(eoData);
        setAllServices(combined);
        setFilteredServices(combined);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return; // ignore aborted fetch caused by development double render
        }
        console.error("Failed to load booking showcase", error);
        toast({
          title: "Gagal memuat layanan",
          description:
            "Silakan coba lagi beberapa saat lagi atau hubungi tim HostPro.",
          variant: "destructive",
        });
      } finally {
        if (isMounted) {
          setLoadingServices(false);
        }
      }
    };

    loadShowcase();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // can submit MC modal
  const canSubmitMC =
    mcBookingData.clientName &&
    mcBookingData.clientEmail &&
    mcBookingData.eventType &&
    mcBookingData.eventDate &&
    mcBookingData.location;

  // helper pricing (reuse logic from slug page - trimmed)
  function parseMinPrice(range: string): number {
    const first = range.split("-")[0].toLowerCase();
    let num = 0;
    if (first.includes("jt")) {
      num =
        parseFloat(first.replace(/[^0-9.,]/g, "").replace(",", ".")) *
        1_000_000;
    } else if (first.includes("k")) {
      num =
        parseFloat(first.replace(/[^0-9.,]/g, "").replace(",", ".")) * 1_000;
    } else {
      num = parseInt(first.replace(/[^0-9]/g, "") || "0", 10);
    }
    return isNaN(num) ? 0 : Math.round(num);
  }
  function formatRupiah(n: number) {
    return n.toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    });
  }

  const visibleMcServices = (
    showResults ? filteredServices : mcServices
  ).filter((service) => service.category === "mc");
  const visibleEoServices = (
    showResults ? filteredServices : eoServices
  ).filter((service) => service.category === "eo");
  const primaryEoService = visibleEoServices[0] ?? eoServices[0] ?? null;
  const secondaryEoServices = visibleEoServices.filter(
    (service) => service.id !== primaryEoService?.id
  );
  const eoGridServices = showResults ? visibleEoServices : secondaryEoServices;

  const computedPrice = (() => {
    if (!selectedService || !selectedService.priceRange) return null;

    // Get base price
    const base =
      selectedService.numericPrice ?? parseMinPrice(selectedService.priceRange);
    if (!base) return null;

    // Determine pricing type
    const isHourly =
      selectedService.pricingType === "CUSTOM" ||
      selectedService.priceRange?.toLowerCase().includes("/ jam");

    // FIXED price - no calculation needed
    if (!isHourly) {
      return {
        total: base,
        display: formatRupiah(base),
        type: "FIXED" as const,
      };
    }

    // HOURLY price - only need duration (no style multiplier)
    if (!mcBookingData.duration) return null;

    const dur = parseInt(mcBookingData.duration, 10);
    if (isNaN(dur) || dur <= 0) return null;

    // Simple calculation: base price × duration
    const total = base * dur;
    return {
      total,
      display: formatRupiah(total),
      type: "HOURLY" as const,
    };
  })();

  const handleMCBookingSubmit = async () => {
    if (!selectedService || !canSubmitMC) return;

    // Double-check authentication using AuthContext
    if (!user) {
      toast({
        title: "Sesi Login Berakhir",
        description: "Silakan login kembali untuk melanjutkan booking.",
        variant: "destructive",
      });
      setOpenBooking(false);
      router.push(`/auth/login?redirect=/booking`);
      return;
    }

    try {
      setIsSubmitting(true);

      // Prepare booking payload using the CreateMCBookingPayload type
      const bookingPayload: CreateMCBookingPayload = {
        mcProfileId: selectedService.id,
        eventName: mcBookingData.eventType,
        eventDate: mcBookingData.eventDate,
        eventTime: mcBookingData.eventTime || undefined,
        location: mcBookingData.location,
        address: mcBookingData.location, // Using location as address for simplicity
        audienceSize: mcBookingData.audienceSize
          ? parseInt(mcBookingData.audienceSize)
          : undefined,
        duration: mcBookingData.duration
          ? parseInt(mcBookingData.duration)
          : undefined,
        mcStyle: mcBookingData.mcStyle || undefined,
        specialRequest: mcBookingData.additionalNotes || undefined,
        clientName: mcBookingData.clientName,
        clientEmail: mcBookingData.clientEmail,
        clientPhone: mcBookingData.clientPhone || undefined,
        notes: mcBookingData.additionalNotes || undefined,
      };

      // Create booking via bookingApi (handles token automatically)
      const response = await bookingApi.createMCBooking(bookingPayload);

      if (response.status !== "success" || !response.data) {
        throw new Error(response.message || "Failed to create booking");
      }

      // Get snap token and order ID from response
      const snapToken = response.data.transaction?.snapToken;
      const orderId = response.data.transaction?.orderId;

      if (!snapToken) {
        throw new Error("Payment token not received");
      }

      // Close modal BEFORE opening payment snap to prevent z-index conflict
      setOpenBooking(false);
      setBookingStep(1);

      // Open Midtrans payment popup
      if (typeof window !== "undefined" && (window as any).snap) {
        (window as any).snap.pay(snapToken, {
          onSuccess: function (result: any) {
            toast({
              title: "Pembayaran Berhasil! 🎉",
              description: "Mengarahkan ke halaman status pembayaran...",
            });
            // Redirect to booking status page
            setTimeout(() => {
              window.location.href = `/booking/status?order_id=${orderId}`;
            }, 1000);
          },
          onPending: function (result: any) {
            toast({
              title: "Pembayaran Tertunda",
              description: "Mengarahkan ke halaman status pembayaran...",
            });
            // Redirect to booking status page
            setTimeout(() => {
              window.location.href = `/booking/status?order_id=${orderId}`;
            }, 1000);
          },
          onError: function (result: any) {
            toast({
              title: "Pembayaran Gagal",
              description: "Terjadi kesalahan saat memproses pembayaran.",
              variant: "destructive",
            });
          },
          onClose: function () {
            toast({
              title: "Pembayaran Dibatalkan",
              description: "Anda membatalkan proses pembayaran.",
            });
          },
        });
      } else {
        toast({
          title: "Payment Error",
          description:
            "Payment gateway not loaded. Please refresh and try again.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("MC Booking error:", error);
      toast({
        title: "Booking Gagal",
        description: error.message || "Terjadi kesalahan saat membuat booking.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // modify existing handleBooking usage ONLY for EO (keep function for WA)
  const handleBooking = (service: ServiceProfile) => {
    // existing WA flow (used for EO only now)
    setSelectedService(service);
    toast({
      title: "Booking Initiated! 🎉",
      description: `Anda akan dihubungkan dengan ${service.name} via WhatsApp.`,
    });

    // Create WhatsApp message
    const message = `Halo ${
      service.name
    }, saya tertarik untuk booking layanan Anda untuk acara:
    
📅 Tanggal: ${
      formData.eventDate
        ? format(formData.eventDate, "dd MMMM yyyy")
        : "Belum ditentukan"
    }
⏰ Waktu: ${formData.eventTime || "Belum ditentukan"}
📍 Lokasi: ${formData.location || "Belum ditentukan"}
👥 Jumlah Tamu: ${formData.guestCount || "Belum ditentukan"}
💰 Budget: ${formData.budgetRange || "Belum ditentukan"}

Detail Acara:
${formData.eventDetails || "Akan dijelaskan lebih lanjut"}

Mohon informasi ketersediaan dan detail lebih lanjut. Terima kasih!`;

    if (!service.contact?.whatsapp) {
      toast({
        title: "Kontak belum tersedia",
        description:
          "Kami menggunakan nomor pusat HostPro sementara. Tim kami akan mengarahkan Anda ke layanan terkait.",
      });
    }
    openWhatsapp(message, service.contact?.whatsapp ?? primaryWhatsappNumber);
  };

  // Show all services by default when scrolling without form submission
  useEffect(() => {
    if (!showResults) {
      setFilteredServices(allServices);
    }
  }, [showResults, allServices]);

  const handleInputChange = <K extends keyof BookingFormData>(
    field: K,
    value: BookingFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // simulasi loading
    await new Promise((r) => setTimeout(r, 400));

    // tentukan sumber data berdasar jenis layanan
    let pool: ServiceProfile[] = [];
    if (formData.serviceType === "mc") pool = [...mcServices];
    else if (formData.serviceType === "eo") pool = [...eoServices];
    else pool = [...allServices];

    // filter sederhana (bisa ditambah kriteria lain)
    const normalizedEventType = formData.eventType.trim().toLowerCase();
    const filtered = pool.filter((svc) => {
      const keywords = normalizedEventType
        ? [
            svc.name,
            svc.specialty,
            ...(svc.specialties ?? []),
            ...(svc.skills ?? []),
            ...(svc.coreServices ?? []).map((item) => item.name),
          ]
            .filter(
              (value): value is string =>
                typeof value === "string" && value.trim().length > 0
            )
            .map((value) => value.toLowerCase())
        : [];

      const matchEventType = normalizedEventType
        ? keywords.some((value) =>
            value.includes(normalizedEventType.split("-")[0].trim())
          )
        : true;

      const matchLocation = formData.location
        ? true // lokasi tidak tersedia di profil, skip (placeholder)
        : true;

      return matchEventType && matchLocation;
    });

    setFilteredServices(filtered);
    setShowResults(true);
    setIsSubmitting(false);

    // scroll ke hasil
    requestAnimationFrame(() => {
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: "smooth" });
    });
  };

  // SEO Schema for booking services
  const bookingServicesSchema = {
    "@context": "https://schema.org",
    "@graph": [
      generateServiceSchema(
        "Jasa MC Profesional Padang",
        "Layanan Master of Ceremony profesional untuk berbagai acara di Padang dan Sumatera Barat",
        "500000"
      ),
      generateServiceSchema(
        "Event Organizer Padang",
        "Layanan Event Organizer profesional untuk wedding, corporate, dan acara khusus di Sumatera Barat",
        "2000000"
      ),
      {
        "@type": "WebPage",
        "@id": "https://hostpro.vercel.app/booking#webpage",
        url: "https://hostpro.vercel.app/booking",
        name: "Booking MC & EO Profesional Padang - HostPro",
        description:
          "Booking online MC dan Event Organizer profesional di Padang, Sumatera Barat. Harga transparan, talent terverifikasi, proses mudah.",
        isPartOf: {
          "@type": "WebSite",
          "@id": "https://hostpro.vercel.app/#website",
        },
      },
    ],
  };

  return (
    <>
      <DynamicSEO
        title="Booking MC & EO Profesional Padang - Harga Transparan | HostPro"
        description="📅 Booking online MC dan Event Organizer profesional di Padang, Sumatera Barat. Harga mulai 500rb, talent terverifikasi UKKPK UNP, proses booking mudah dan transparan. Wedding MC, Corporate Event, Conference."
        keywords={[
          "booking mc padang online",
          "sewa mc profesional padang",
          "event organizer padang murah",
          "mc wedding padang harga",
          "booking eo sumbar",
          "jasa mc corporate padang",
          "mc acara padang terpercaya",
          "event planner padang booking",
          "mc graduation padang",
          "eo pernikahan padang",
        ]}
        canonicalUrl="https://hostpro.vercel.app/booking"
        ogType="website"
        jsonLd={bookingServicesSchema}
      />

      <Header />
      <main className="pt-20">
        {/* Hero Section with Integrated Search Card */}
        <section className="relative min-h-screen flex items-center justify-center py-20 text-white overflow-hidden">
          {/* Base brand gradient */}
          <div className="absolute inset-0 -z-20 bg-[linear-gradient(135deg,#f5dcaf_0%,#73b4f5_100%)]" />
          {/* Dark overlay for better text contrast (fades to transparent to the right) */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-900/80 via-slate-900/60 to-transparent" />
          {/* Subtle texture / radial glow */}
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_45%,rgba(255,255,255,0.18),transparent_60%)]" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Left side - Hero Content */}
              <div className="text-center lg:text-left">
                <Badge className="mb-6 bg-white/15 backdrop-blur-sm text-white border-white/30 shadow-sm">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  Booking MC & EO
                </Badge>
                <h1 className="text-4xl md:text-5xl font-extrabold mb-6 leading-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
                  Booking MC & EO
                  <span className="block bg-gradient-to-r from-amber-200 via-white to-blue-100 bg-clip-text text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]">
                    Profesional
                  </span>
                </h1>
                <p className="text-lg md:text-xl text-white/85 max-w-lg mx-auto lg:mx-0 leading-relaxed drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]">
                  Temukan MC dan Event Organizer terbaik untuk acara Anda.
                  Proses booking mudah,
                  <span className="whitespace-nowrap"> transparan,</span> dan
                  terpercaya.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Button
                    size="lg"
                    className="relative group overflow-hidden bg-white/10 backdrop-blur-sm border border-white/30 text-white hover:bg-white/20 transition-all duration-300"
                    onClick={() =>
                      document
                        .getElementById("results-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    <span className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-[linear-gradient(135deg,#f5dcaf_0%,#73b4f5_100%)] mix-blend-overlay transition-opacity" />
                    <span className="relative flex items-center">
                      <Search className="w-5 h-5 mr-2" />
                      Mulai Cari Sekarang
                    </span>
                  </Button>
                  <Button
                    size="lg"
                    className="relative overflow-hidden bg-white text-slate-800 font-semibold hover:bg-amber-50 hover:text-slate-900 border border-white/60 shadow-md shadow-black/10 transition-colors"
                    onClick={() =>
                      openWhatsapp(
                        "Halo HostPro, saya ingin konsultasi gratis mengenai layanan MC/EO."
                      )
                    }
                  >
                    <Mail className="w-5 h-5 mr-2 text-amber-500" />
                    Konsultasi Gratis
                  </Button>
                </div>
              </div>

              {/* Right side - Search Card */}
              <div className="w-full">
                <Card className="border-0 shadow-2xl backdrop-blur-sm bg-white/95">
                  <CardHeader className="text-center pb-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="w-8 h-8 text-white" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-gray-900">
                      Apa yang Anda Cari?
                    </CardTitle>
                    <p className="text-gray-600">
                      Ceritakan sedikit tentang acara impian Anda, kami akan
                      carikan yang terbaik! ✨
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {/* Quick Service Selection */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        {
                          value: "mc",
                          label: "MC",
                          icon: Mic,
                          desc: "Master of Ceremony",
                        },
                        {
                          value: "eo",
                          label: "EO",
                          icon: Users,
                          desc: "Event Organizer",
                        },
                        {
                          value: "both",
                          label: "Paket",
                          icon: Sparkles,
                          desc: "MC + EO",
                        },
                      ].map((service) => {
                        const IconComponent = service.icon;
                        return (
                          <button
                            key={service.value}
                            onClick={() =>
                              handleInputChange("serviceType", service.value)
                            }
                            className={`p-4 rounded-xl border-2 transition-all duration-300 text-center group hover:shadow-md ${
                              formData.serviceType === service.value
                                ? "border-[#73b4f5] bg-gradient-to-br from-[#f5dcaf]/20 to-[#73b4f5]/20"
                                : "border-gray-200 hover:border-[#73b4f5]/50"
                            }`}
                          >
                            <IconComponent
                              className={`w-6 h-6 mx-auto mb-2 ${
                                formData.serviceType === service.value
                                  ? "text-[#73b4f5]"
                                  : "text-gray-400 group-hover:text-[#73b4f5]"
                              }`}
                            />
                            <div className="text-sm font-medium text-gray-900">
                              {service.label}
                            </div>
                            <div className="text-xs text-gray-500">
                              {service.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Essential Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">
                          Jenis Acara
                        </Label>
                        <Select
                          onValueChange={(value) =>
                            handleInputChange("eventType", value)
                          }
                        >
                          <SelectTrigger className="border-gray-200 focus:border-[#73b4f5]">
                            <SelectValue placeholder="Pilih jenis acara" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="wedding">🎊 Wedding</SelectItem>
                            <SelectItem value="corporate">
                              🏢 Corporate Event
                            </SelectItem>
                            <SelectItem value="birthday">
                              🎂 Birthday Party
                            </SelectItem>
                            <SelectItem value="conference">
                              🎓 Conference/Seminar
                            </SelectItem>
                            <SelectItem value="festival">
                              🎵 Festival/Entertainment
                            </SelectItem>
                            <SelectItem value="graduation">
                              🎓 Graduation
                            </SelectItem>
                            <SelectItem value="other">📝 Lainnya</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">
                          Kapan Acara?
                        </Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full justify-start text-left font-normal border-gray-200 focus:border-[#73b4f5]"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {formData.eventDate
                                ? format(formData.eventDate, "dd MMM yyyy")
                                : "Pilih tanggal"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <CalendarPicker
                              mode="single"
                              selected={formData.eventDate}
                              onSelect={(date) =>
                                handleInputChange("eventDate", date)
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    {/* Location */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-gray-700">
                        Di mana acara akan diadakan?
                      </Label>
                      <Input
                        placeholder="Contoh: Padang, Hotel Pangeran Beach"
                        value={formData.location}
                        onChange={(e) =>
                          handleInputChange("location", e.target.value)
                        }
                        className="border-gray-200 focus:border-[#73b4f5]"
                      />
                    </div>

                    <Button
                      onClick={handleSubmit}
                      className="w-full text-white font-medium py-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)`,
                      }}
                      size="lg"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Mencari yang terbaik untuk Anda...
                        </>
                      ) : (
                        <>
                          <Search className="w-5 h-5 mr-2" />
                          Temukan MC & EO Terbaik! 🚀
                        </>
                      )}
                    </Button>

                    <p className="text-center text-xs text-gray-500">
                      Gratis konsultasi • Tanpa komitmen • Respon dalam 5 menit
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Results Section */}
        <section id="results-section" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {showResults && (
              <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  Hasil Pencarian
                </h2>
                <p className="text-gray-600">
                  Ditemukan {filteredServices.length} layanan yang sesuai dengan
                  kriteria Anda
                </p>
              </div>
            )}

            {/* Default Services Display */}
            {!showResults && (
              <>
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">
                    MC & EO Profesional Kami
                  </h2>
                  <p className="text-gray-600 max-w-2xl mx-auto">
                    Jelajahi profil lengkap MC dan Event Organizer profesional
                    kami. Setiap talent telah terverifikasi dan berpengalaman.
                  </p>
                </div>

                {/* Special EO Service Card */}
                <div className="mb-16">
                  <div className="text-center mb-8">
                    <Badge className="mb-4 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white border-0">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Layanan Khusus HostPro
                    </Badge>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">
                      Event Organizer Full Service
                    </h3>
                    <p className="text-gray-600 max-w-3xl mx-auto">
                      Layanan event organizer lengkap dengan tim profesional
                      yang menangani semua aspek acara Anda dari konsep hingga
                      eksekusi.
                    </p>
                  </div>

                  {primaryEoService ? (
                    <Card className="max-w-4xl mx-auto border-0 shadow-2xl bg-gradient-to-br from-white via-blue-50 to-purple-50 overflow-hidden">
                      <div className="grid grid-cols-1 lg:grid-cols-2">
                        {/* Image Section */}
                        <div className="relative h-80 lg:h-auto">
                          <img
                            src={pickServiceImage(primaryEoService)}
                            alt={primaryEoService.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-[#f5dcaf]/20 to-[#73b4f5]/20" />
                          <div className="absolute top-4 left-4">
                            <Badge className="bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white border-0">
                              <Award className="w-3 h-3 mr-1" />
                              {primaryEoService.isFeatured
                                ? "Featured Service"
                                : "Premium Service"}
                            </Badge>
                          </div>
                        </div>

                        {/* Content Section */}
                        <CardContent className="p-8 flex flex-col justify-center">
                          <div className="mb-6">
                            <h4 className="text-2xl font-bold text-gray-900 mb-2">
                              {primaryEoService.name}
                            </h4>
                            <p className="text-blue-600 font-medium mb-4">
                              {primaryEoService.specialty ||
                                primaryEoService.headline ||
                                "Full Service Event Management"}
                            </p>
                            <p className="text-gray-600 leading-relaxed mb-6">
                              {primaryEoService.description ??
                                primaryEoService.experienceSummary ??
                                "Tim lengkap dengan creative director, technical specialist, dan project manager berpengalaman siap menangani acara Anda dari konsep hingga eksekusi."}
                            </p>
                          </div>

                          {/* Features */}
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            {(primaryEoService.specialties.length
                              ? primaryEoService.specialties.map((tag) => ({
                                  id: `tag-${tag}`,
                                  label: tag,
                                }))
                              : primaryEoService.coreServices.length
                              ? primaryEoService.coreServices.map(
                                  (service) => ({
                                    id: service.id ?? service.name,
                                    label: service.name,
                                  })
                                )
                              : [
                                  { id: "planning", label: "Event Planning" },
                                  {
                                    id: "production",
                                    label: "Stage Production",
                                  },
                                  {
                                    id: "vendor",
                                    label: "Vendor Management",
                                  },
                                  {
                                    id: "creative",
                                    label: "Creative Concept",
                                  },
                                  {
                                    id: "technical",
                                    label: "Technical Support",
                                  },
                                  { id: "av", label: "Audio Visual" },
                                ]
                            )
                              .slice(0, 6)
                              .map((feature) => (
                                <div
                                  key={feature.id}
                                  className="flex items-center space-x-2"
                                >
                                  <CheckCircle className="w-4 h-4 text-green-500" />
                                  <span className="text-sm text-gray-700">
                                    {feature.label}
                                  </span>
                                </div>
                              ))}
                          </div>

                          {/* Pricing and CTA */}
                          <div className="border-t pt-6">
                            <div className="flex items-center justify-between mb-4">
                              <div>
                                <p className="text-sm text-gray-500">
                                  Paket mulai dari
                                </p>
                                <p className="text-2xl font-bold text-gray-900">
                                  {primaryEoService.priceRange ||
                                    "Hubungi kami"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  *Harga menyesuaikan skala & kebutuhan acara
                                </p>
                              </div>
                              <div className="text-right">
                                <div className="flex items-center space-x-1 mb-1">
                                  {[...Array(5)].map((_, i) => {
                                    const diff = primaryEoService.rating - i;
                                    if (diff >= 1) {
                                      return (
                                        <Star
                                          key={i}
                                          className="w-4 h-4 text-yellow-400 fill-current"
                                        />
                                      );
                                    }
                                    if (diff >= 0.5) {
                                      return (
                                        <StarHalf
                                          key={i}
                                          className="w-4 h-4 text-yellow-400 fill-current"
                                        />
                                      );
                                    }
                                    return (
                                      <Star
                                        key={i}
                                        className="w-4 h-4 text-gray-300"
                                      />
                                    );
                                  })}
                                </div>
                                <p className="text-sm text-gray-500">
                                  {primaryEoService.ratingCount || 0}+ testimoni
                                  klien
                                </p>
                              </div>
                            </div>

                            <div className="flex space-x-3">
                              <Button
                                variant="outline"
                                className="flex-1 border-blue-200 text-blue-600 hover:bg-blue-50"
                                onClick={() =>
                                  (window.location.href =
                                    "/booking/portfolio/eo")
                                }
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Portfolio
                              </Button>
                              <Button
                                className="flex-1 text-white"
                                style={{
                                  background: `linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)`,
                                }}
                                onClick={() => {
                                  const message = `Halo ${primaryEoService.name}, saya ingin konsultasi mengenai layanan EO untuk acara kami.`;
                                  openWhatsapp(
                                    message,
                                    primaryEoService.contact?.whatsapp ??
                                      primaryWhatsappNumber
                                  );
                                }}
                              >
                                <MessageCircle className="w-4 h-4 mr-2" />
                                Konsultasi Gratis
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </div>
                    </Card>
                  ) : (
                    <Card className="max-w-4xl mx-auto border-dashed border-2 border-blue-200 bg-white/70">
                      <CardContent className="p-10 text-center text-sm text-gray-500">
                        Data Event Organizer belum tersedia. Silakan cek kembali
                        beberapa saat lagi.
                      </CardContent>
                    </Card>
                  )}
                </div>
              </>
            )}

            {/* Individual MC Services Section */}
            {!showResults && (
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  Master of Ceremony Individual
                </h3>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Pilih MC profesional sesuai kebutuhan acara Anda dengan harga
                  terjangkau untuk wilayah Sumatera Barat.
                </p>
              </div>
            )}

            {/* Services Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {loadingServices && !visibleMcServices.length ? (
                <div className="col-span-full text-center text-sm text-gray-500">
                  Memuat data layanan...
                </div>
              ) : !visibleMcServices.length ? (
                <div className="col-span-full text-center text-sm text-gray-500">
                  Belum ada data MC tersedia saat ini.
                </div>
              ) : (
                visibleMcServices.map((service, index) => (
                  <Card
                    key={service.id}
                    className="group overflow-hidden border-0 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:scale-105"
                    style={{ animationDelay: `${index * 150}ms` }}
                  >
                    <div className="relative aspect-square overflow-hidden">
                      <img
                        src={pickServiceImage(service)}
                        alt={service.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Rating Badge */}
                      <div className="absolute top-4 right-4">
                        <Badge className="gradient-primary text-white border-0">
                          <Star className="w-3 h-3 mr-1 fill-current" />
                          {service.rating}
                        </Badge>
                      </div>

                      {/* Availability Badge */}
                      <div className="absolute top-4 left-4">
                        <Badge className="bg-green-500 text-white border-0">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Available
                        </Badge>
                      </div>

                      {/* Overlay Content */}
                      <div className="absolute inset-0 flex flex-col justify-end p-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white">
                        <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                          <p className="text-sm mb-2">
                            Klik untuk detail lengkap
                          </p>
                          <div className="flex items-center space-x-4 text-sm">
                            <div className="flex items-center">
                              <Award className="w-4 h-4 mr-1" />
                              {service.totalEvents}+ Events
                            </div>
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1" />
                              {service.experience || "Pengalaman fleksibel"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                          {service.name}
                        </h3>
                        <Heart className="w-5 h-5 text-gray-300 hover:text-red-500 cursor-pointer transition-colors duration-300" />
                      </div>

                      <p className="text-blue-600 font-medium mb-2">
                        {service.specialty}
                      </p>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {service.bio}
                      </p>

                      {/* Skills */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        {service.skills.slice(0, 2).map((skill, skillIndex) => (
                          <Badge
                            key={skillIndex}
                            variant="outline"
                            className="text-xs text-blue-600 border-blue-200"
                          >
                            {skill}
                          </Badge>
                        ))}
                        {service.skills.length > 2 && (
                          <Badge
                            variant="outline"
                            className="text-xs text-gray-500"
                          >
                            +{service.skills.length - 2} more
                          </Badge>
                        )}
                      </div>

                      {/* Price and Stats */}
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm text-gray-500">
                              Harga mulai dari
                            </p>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${
                                service.pricingType === "CUSTOM"
                                  ? "bg-blue-50 text-blue-600 border-blue-200"
                                  : "bg-green-50 text-green-600 border-green-200"
                              }`}
                            >
                              {service.pricingType === "CUSTOM"
                                ? "Per Jam"
                                : "Tetap"}
                            </Badge>
                          </div>
                          <p className="font-bold text-gray-900">
                            {service.priceRange}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center space-x-1">
                            {[...Array(5)].map((_, i) => {
                              const diff = service.rating - i;
                              if (diff >= 1) {
                                return (
                                  <Star
                                    key={i}
                                    className="w-4 h-4 text-yellow-400 fill-current"
                                  />
                                );
                              }
                              if (diff >= 0.5) {
                                return (
                                  <StarHalf
                                    key={i}
                                    className="w-4 h-4 text-yellow-400 fill-current"
                                  />
                                );
                              }
                              return (
                                <Star
                                  key={i}
                                  className="w-4 h-4 text-gray-300"
                                />
                              );
                            })}
                          </div>
                          <p className="text-sm text-gray-500">
                            {service.totalEvents}+ events
                          </p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="space-y-2">
                        {/* Detail Button */}
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full border-blue-200 text-blue-600 hover:bg-blue-50 text-xs sm:text-sm"
                          onClick={() => {
                            if (service.slug) {
                              router.push(`/booking/mc/${service.slug}`);
                            }
                          }}
                        >
                          <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                          <span className="hidden sm:inline">
                            Lihat Detail Lengkap
                          </span>
                          <span className="sm:hidden">Detail</span>
                        </Button>

                        {/* Book Buttons Row */}
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 border-green-200 text-green-600 hover:bg-green-50 text-xs sm:text-sm px-2 sm:px-4"
                            onClick={() => {
                              const msg = `Halo ${service.name}, saya tertarik untuk booking MC untuk acara saya. Mohon informasi lebih lanjut.`;
                              openWhatsapp(msg, service.contact?.whatsapp);
                            }}
                          >
                            <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
                            <span className="hidden sm:inline">
                              Booking via WA
                            </span>
                            <span className="sm:hidden">WhatsApp</span>
                          </Button>
                          <Button
                            size="sm"
                            className="flex-1 gradient-primary hover:opacity-90 transition-opacity duration-300 text-xs sm:text-sm px-2 sm:px-4"
                            onClick={() => {
                              // Check authentication using AuthContext (same as EO)
                              if (!user) {
                                toast({
                                  title: "Hai! 👋",
                                  description:
                                    "Untuk melanjutkan booking, yuk login dulu. Kami akan arahkan kamu ke halaman login.",
                                });
                                // Redirect to login page with return URL after short delay
                                setTimeout(() => {
                                  router.push(`/auth/login?redirect=/booking`);
                                }, 1500);
                                return;
                              }

                              // Proceed with booking
                              setSelectedService(service);
                              setBookingStep(1); // Reset to step 1
                              // Pre-fill form with user data (same as EO)
                              setMcBookingData({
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
                              setOpenBooking(true);
                            }}
                            title={
                              !user
                                ? "Yuk login dulu untuk booking langsung 😊"
                                : "Booking langsung dengan pembayaran online"
                            }
                          >
                            <CalendarIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
                            <span className="hidden sm:inline">
                              Booking Langsung
                            </span>
                            <span className="sm:hidden">Booking</span>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {eoGridServices.length > 0 && (
              <div className="mt-16">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    Event Organizer Team
                  </h3>
                  <p className="text-gray-600 max-w-2xl mx-auto">
                    {showResults
                      ? "Berikut layanan EO yang sesuai dengan pencarian Anda."
                      : "Tim EO kami siap mendampingi acara besar maupun intimate."}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {eoGridServices.map((service) => (
                    <Card
                      key={service.id}
                      className="border-0 shadow-lg hover:shadow-2xl transition-all duration-500"
                    >
                      <div className="relative h-56 w-full overflow-hidden">
                        <img
                          src={pickServiceImage(service)}
                          alt={service.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <div className="absolute top-4 left-4">
                          <Badge className="bg-white/80 text-gray-900 border-0">
                            EO Team
                          </Badge>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <h4 className="text-lg font-semibold">
                            {service.name}
                          </h4>
                          <p className="text-sm text-white/80">
                            {service.specialty ||
                              service.headline ||
                              "Event Organizer"}
                          </p>
                        </div>
                      </div>
                      <CardContent className="p-6 space-y-4">
                        <p className="text-sm text-gray-600">
                          {service.description ??
                            service.experienceSummary ??
                            "EO terpercaya dengan eksekusi end-to-end."}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {service.coreServices.slice(0, 4).map((core) => (
                            <Badge
                              key={`${service.id}-${core.id ?? core.name}`}
                              variant="outline"
                              className="text-xs"
                            >
                              {core.name}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-500">
                              Kisaran harga
                            </p>
                            <p className="font-semibold text-gray-900">
                              {service.priceRange || "Hubungi kami"}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-500">
                              {service.ratingCount}+ testimoni
                            </p>
                            <p className="text-xs text-gray-400">
                              {service.totalEvents}+ event
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className="flex-1 border-blue-200 text-blue-600 hover:bg-blue-50"
                            onClick={() =>
                              (window.location.href = "/booking/portfolio/eo")
                            }
                          >
                            <Eye className="w-4 h-4 mr-2" /> Portfolio
                          </Button>
                          <Button
                            className="flex-1 text-white"
                            style={{
                              background: `linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)`,
                            }}
                            onClick={() => {
                              const message = `Halo ${service.name}, saya ingin konsultasi terkait layanan EO.`;
                              openWhatsapp(
                                message,
                                service.contact?.whatsapp ??
                                  primaryWhatsappNumber
                              );
                            }}
                          >
                            <MessageCircle className="w-4 h-4 mr-2" />{" "}
                            Konsultasi
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* No Results */}
            {showResults && filteredServices.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 gradient-accent-1 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Tidak Ada Hasil Ditemukan
                </h3>
                <p className="text-gray-600 mb-6">
                  Maaf, tidak ada MC/EO yang tersedia sesuai kriteria Anda. Coba
                  ubah filter atau hubungi kami untuk solusi khusus.
                </p>
                <Button
                  onClick={() => setShowResults(false)}
                  className="gradient-primary hover:opacity-90 transition-opacity duration-300"
                >
                  Reset Pencarian
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="py-16 bg-gradient-to-br from-blue-50 to-purple-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Mengapa Pilih HostPro?
              </h2>
              <p className="text-xl text-gray-600">
                Keunggulan platform booking MC & EO terpercaya
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
              {[
                {
                  icon: CheckCircle,
                  title: "Terverifikasi",
                  description:
                    "Semua MC & EO telah melalui proses seleksi ketat",
                  color: "gradient-accent-1",
                },
                {
                  icon: Star,
                  title: "Rating Tinggi",
                  description: "Rata-rata rating 4.8/5 dari ribuan klien puas",
                  color: "gradient-accent-2",
                },
                {
                  icon: DollarSign,
                  title: "Harga Transparan",
                  description:
                    "Tidak ada biaya tersembunyi, harga sesuai kesepakatan",
                  color: "bg-gradient-to-br from-green-400 to-blue-500",
                },
                {
                  icon: MessageCircle,
                  title: "Support 24/7",
                  description: "Tim customer service siap membantu kapan saja",
                  color: "bg-gradient-to-br from-orange-400 to-pink-500",
                },
              ].map((feature, index) => {
                const IconComponent = feature.icon;
                return (
                  <Card
                    key={index}
                    className="text-center border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group"
                  >
                    <CardContent className="p-6">
                      <div
                        className={`w-16 h-16 ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}
                      >
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 text-sm">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* CTA Content */}
            <div className="max-w-4xl mx-auto text-center">
              <h3 className="text-4xl font-bold text-gray-900 mb-6">
                Butuh Konsultasi Khusus?
              </h3>
              <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                Tim kami siap membantu merencanakan acara impian Anda dengan
                solusi yang disesuaikan dengan kebutuhan dan budget.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  size="lg"
                  className="text-white transform hover:scale-105 transition-all duration-300"
                  style={{
                    background: `linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)`,
                  }}
                  onClick={() =>
                    openWhatsapp(
                      "Halo HostPro, saya membutuhkan konsultasi gratis untuk rencana acara kami."
                    )
                  }
                >
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Konsultasi Gratis
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 transform hover:scale-105 transition-all duration-300"
                  onClick={() => (window.location.href = "/contact")}
                >
                  <Mail className="w-5 h-5 mr-2" />
                  Hubungi Kami
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* MC Booking Modal */}
      <Dialog
        open={openBooking}
        onOpenChange={(open) => {
          setOpenBooking(open);
          if (!open) setBookingStep(1); // Reset step when closing
        }}
      >
        <DialogContent className="w-[95%] sm:w-[92%] sm:max-w-2xl max-h-[85vh] sm:max-h-[90vh] rounded-xl sm:rounded-2xl p-0 border border-gray-100 shadow-xl overflow-y-auto hide-scrollbar bg-white focus:outline-none">
          {selectedService && (
            <>
              <div className="relative">
                <div className="h-24 sm:h-28 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5]" />
                <div className="absolute -bottom-8 sm:-bottom-10 left-1/2 -translate-x-1/2">
                  <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl ring-4 ring-white overflow-hidden shadow-lg shadow-black/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pickServiceImage(selectedService)}
                      alt={selectedService.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
              <DialogHeader className="px-4 sm:px-6 pt-12 sm:pt-16 pb-4 sm:pb-5 text-center">
                <DialogTitle className="text-lg sm:text-xl font-bold">
                  {selectedService.name}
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
                            const msg = `Halo ${selectedService.name}, saya ingin booking MC untuk acara saya. Mohon informasi ketersediaan waktu.`;
                            openWhatsapp(
                              msg,
                              selectedService.contact?.whatsapp
                            );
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
                        <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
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
                          <CheckCircle2 className="w-4 h-4 mr-2" />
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
                      <CalendarIcon className="w-3 h-3" /> Informasi Acara
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] sm:text-[11px] font-medium text-gray-600 flex items-center gap-1">
                          <Mic className="w-3 h-3 text-blue-500" />
                          Jenis Acara *
                        </label>
                        <select
                          className="w-full rounded-lg border border-gray-200 bg-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={mcBookingData.eventType}
                          onChange={(e) =>
                            updateMcBooking("eventType", e.target.value)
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
                          <CalendarIcon className="w-3 h-3 text-blue-500" />
                          Tanggal Acara *
                        </label>
                        <input
                          type="date"
                          className="w-full rounded-lg border border-gray-200 px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={mcBookingData.eventDate}
                          onChange={(e) =>
                            updateMcBooking("eventDate", e.target.value)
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
                          value={mcBookingData.eventTime}
                          onChange={(e) =>
                            updateMcBooking("eventTime", e.target.value)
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
                          value={mcBookingData.duration}
                          onChange={(e) =>
                            updateMcBooking("duration", e.target.value)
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
                          value={mcBookingData.location}
                          onChange={(e) =>
                            updateMcBooking("location", e.target.value)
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
                          value={mcBookingData.audienceSize}
                          onChange={(e) =>
                            updateMcBooking("audienceSize", e.target.value)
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
                          value={mcBookingData.mcStyle}
                          onChange={(e) =>
                            updateMcBooking("mcStyle", e.target.value)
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
                          value={mcBookingData.additionalNotes}
                          onChange={(e) =>
                            updateMcBooking("additionalNotes", e.target.value)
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
                          value={mcBookingData.clientName}
                          onChange={(e) =>
                            updateMcBooking("clientName", e.target.value)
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
                          value={mcBookingData.clientEmail}
                          onChange={(e) =>
                            updateMcBooking("clientEmail", e.target.value)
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
                          value={mcBookingData.clientPhone}
                          onChange={(e) =>
                            updateMcBooking("clientPhone", e.target.value)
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
                          ? `Harga tetap (${selectedService.priceRange})`
                          : computedPrice
                          ? `Dihitung dari ${selectedService.priceRange} × ${mcBookingData.duration} jam`
                          : `Harga dasar ${selectedService.priceRange} - Isi durasi untuk kalkulasi`}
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
                        disabled={!canSubmitMC || isSubmitting}
                        onClick={handleMCBookingSubmit}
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
                            <CalendarIcon className="w-4 h-4 mr-2" />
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
      <Footer />

      <style jsx global>{`
        .hide-scrollbar {
          -ms-overflow-style: none; /* IE/Edge */
          scrollbar-width: none; /* Firefox */
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none; /* Chrome/Safari */
        }
      `}</style>
    </>
  );
}
