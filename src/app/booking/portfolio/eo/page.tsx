"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as LucideIcons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  normalizeWhatsappNumber,
  usePrimaryWhatsapp,
} from "@/hooks/usePrimaryWhatsapp";
import {
  Award,
  CheckCircle,
  MessageCircle,
  Quote,
  Star,
  TrendingUp,
} from "lucide-react";
import Image from "next/image";
import { mapEOPortfolioToBookingService } from "@/components/admin/booking/service-mappers";
import type {
  BookingService,
  CaseStudyItem,
  CoreServiceItem,
  TalentPackageItem,
} from "@/components/admin/booking/types";
import type {
  EOPortfolioDto,
  EOPortfolioFaqDto,
  EOPortfolioTestimonialDto,
} from "@/lib/api/admin/bookingServices";
import { API_BASE_URL } from "@/lib/api";
import { EOBookingDialog } from "@/components/booking/EOBookingDialog";

const FALLBACK_HERO_IMAGE = "/images/feature/10.jpg";
const PRIMARY_EO_SLUG = "event-organizer-hostpro";

type ShowcaseResponse = {
  status: string;
  message: string;
  data?: {
    eoPortfolios: EOPortfolioDto[];
  };
};

const resolveIcon = (iconName?: string | null): LucideIcon => {
  if (!iconName) {
    return LucideIcons.Sparkles as LucideIcon;
  }
  const normalized = iconName.replace(/\s+/g, "").toLowerCase();
  const matchedKey = Object.keys(LucideIcons).find(
    (key) => key.toLowerCase() === normalized
  );
  if (matchedKey) {
    const candidate = (LucideIcons as Record<string, unknown>)[matchedKey];
    if (typeof candidate === "function") {
      return candidate as LucideIcon;
    }
  }
  return LucideIcons.Sparkles as LucideIcon;
};

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatRange = (
  min?: number | null,
  max?: number | null
): string | null => {
  if (typeof min === "number" && typeof max === "number") {
    return `${formatCurrency(min)} - ${formatCurrency(max)}`;
  }
  if (typeof min === "number") return formatCurrency(min);
  if (typeof max === "number") return formatCurrency(max);
  return null;
};

const formatPriceRange = (service?: BookingService | null): string => {
  if (!service) return "Harga menyesuaikan";
  if (service.priceRange?.trim().length) return service.priceRange;
  if (service.displayPrice?.trim().length) return service.displayPrice;
  return (
    formatRange(service.minPrice, service.maxPrice) ?? "Harga menyesuaikan"
  );
};

const extractNumeric = (raw: string): number | null => {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) {
    return null;
  }
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
};

const formatManualDisplayPrice = (value: string): string => {
  const segments = value.split("-").map((segment) => segment.trim());
  const formattedSegments = segments.map((segment) => {
    const numeric = extractNumeric(segment);
    if (numeric === null) {
      return segment;
    }
    return formatCurrency(numeric);
  });
  return formattedSegments.join(" - ");
};

const formatPackagePrice = (pkg: TalentPackageItem): string => {
  const manual = pkg.displayPrice?.trim();
  if (manual) {
    return formatManualDisplayPrice(manual);
  }

  const range = formatRange(
    pkg.minPrice ?? undefined,
    pkg.maxPrice ?? undefined
  );
  if (range) {
    return range;
  }

  return "Harga custom";
};

const DEFAULT_EMPTY_STATE = {
  headline:
    "Dari konsep, produksi teknis, hingga eksekusi flawless. Tim kami membantu Anda menciptakan event berkesan dengan standar profesional & measurable impact.",
};

export default function EOPortfolioPage() {
  const router = useRouter();
  const [portfolio, setPortfolio] = useState<EOPortfolioDto | null>(null);
  const [service, setService] = useState<BookingService | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] =
    useState<TalentPackageItem | null>(null);
  const { number: primaryWhatsappNumber } = usePrimaryWhatsapp();
  const { user } = useAuth();

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const loadPortfolio = async () => {
      setLoading(true);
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

        const portfolios = payload.data?.eoPortfolios ?? [];
        const matched =
          portfolios.find((item) => item.slug === PRIMARY_EO_SLUG) ??
          portfolios[0] ??
          null;

        if (!matched) {
          setPortfolio(null);
          setService(null);
          return;
        }

        setPortfolio(matched);
        setService(mapEOPortfolioToBookingService(matched));
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Failed to load EO portfolio", error);
        toast({
          title: "Gagal memuat portofolio",
          description:
            "Silakan coba lagi beberapa saat lagi atau hubungi tim HostPro.",
          variant: "destructive",
        });
        if (isMounted) {
          setPortfolio(null);
          setService(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPortfolio();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Load Midtrans Snap script
  useEffect(() => {
    const loadMidtransScript = async () => {
      try {
        // Fetch Midtrans config from backend
        const response = await fetch(`${API_BASE_URL}/config/public`);
        const data = await response.json();

        if (data.status !== "success" || !data.data?.midtrans?.clientKey) {
          throw new Error("Failed to get Midtrans configuration");
        }

        const { clientKey, snapUrl } = data.data.midtrans;

        // Check if script is already loaded
        if (document.getElementById("midtrans-snap-script")) {
          return;
        }

        const script = document.createElement("script");
        script.id = "midtrans-snap-script";
        script.src = snapUrl;
        script.setAttribute("data-client-key", clientKey);
        script.async = true;

        script.onload = () => {
          console.log("✅ Midtrans Snap loaded successfully");
        };

        script.onerror = () => {
          console.error("❌ Failed to load Midtrans Snap");
          toast({
            variant: "destructive",
            title: "Error",
            description:
              "Payment gateway gagal dimuat. Silakan refresh halaman.",
          });
        };

        document.body.appendChild(script);
      } catch (error) {
        console.error("Error loading Midtrans config:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Gagal memuat konfigurasi pembayaran.",
        });
      }
    };

    loadMidtransScript();

    return () => {
      const existingScript = document.getElementById("midtrans-snap-script");
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  const testimonials = useMemo(
    () => portfolio?.testimonials ?? [],
    [portfolio?.testimonials]
  );
  const faqs = useMemo(() => portfolio?.faqs ?? [], [portfolio?.faqs]);
  const caseStudies = useMemo(
    () => service?.caseStudies ?? [],
    [service?.caseStudies]
  );
  const coreServices = useMemo(
    () => service?.coreServices ?? [],
    [service?.coreServices]
  );
  const packages = useMemo(() => service?.packages ?? [], [service?.packages]);

  const heroTags = useMemo(() => {
    const tags = service?.skills.filter((item) => item.trim().length) ?? [];
    return tags.length
      ? tags.slice(0, 5)
      : ["Planning", "Production", "Streaming", "Talent", "Creative"];
  }, [service?.skills]);

  const heroImage = service?.image ?? FALLBACK_HERO_IMAGE;
  const heroSummary = service?.description?.trim().length
    ? service.description ?? ""
    : DEFAULT_EMPTY_STATE.headline;

  const averageRating = useMemo(() => {
    if (!testimonials.length) return null;
    const total = testimonials.reduce((sum, testimonial) => {
      const raw = testimonial.rating;
      const parsed =
        typeof raw === "number"
          ? raw
          : typeof raw === "string"
          ? Number(raw)
          : null;
      const safe = parsed !== null && Number.isFinite(parsed) ? parsed : 5;
      return sum + safe;
    }, 0);
    return parseFloat((total / testimonials.length).toFixed(1));
  }, [testimonials]);

  const whatsappNumber = useMemo(() => {
    const directWhatsapp = normalizeWhatsappNumber(
      service?.contact?.whatsapp ?? null
    );
    if (directWhatsapp) {
      return directWhatsapp;
    }

    const fallbackPhone = normalizeWhatsappNumber(
      service?.contact?.phone ?? null
    );
    if (fallbackPhone) {
      return fallbackPhone;
    }

    return primaryWhatsappNumber;
  }, [
    service?.contact?.whatsapp,
    service?.contact?.phone,
    primaryWhatsappNumber,
  ]);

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

  const handleConsultation = (context?: string) => {
    const message = `Halo HostPro, saya tertarik dengan layanan Event Organizer${
      service?.name ? " " + service.name : ""
    }${context ? ` (paket ${context})` : ""}. Mohon informasi lebih lanjut.`;
    openWhatsapp(message, whatsappNumber);
  };

  const handleBookViaWhatsApp = (pkg: TalentPackageItem) => {
    const priceInfo = formatPackagePrice(pkg);
    const message = `Halo HostPro, saya ingin booking paket "${
      pkg.name
    }" dari ${portfolio?.name || "Event Organizer"}.

Harga: ${priceInfo}
${pkg.description ? `\nDeskripsi: ${pkg.description}` : ""}

Mohon dibantu untuk proses booking lebih lanjut. Terima kasih!`;

    openWhatsapp(message, whatsappNumber);
  };

  const handleBookNow = (pkg: TalentPackageItem) => {
    if (!user) {
      toast({
        title: "Hai! 👋",
        description:
          "Untuk melanjutkan booking, yuk login dulu. Kami akan arahkan kamu ke halaman login.",
      });
      // Redirect to login page with return URL after short delay
      setTimeout(() => {
        router.push(`/auth/login?redirect=/booking/portfolio/eo`);
      }, 1500);
      return;
    }

    setSelectedPackage(pkg);
    setBookingDialogOpen(true);
  };

  const handleBookingSuccess = (bookingData: any) => {
    // Load Midtrans Snap
    if (bookingData.transaction?.snapToken) {
      const snapToken = bookingData.transaction.snapToken;

      // @ts-ignore - Midtrans Snap is loaded globally
      if (window.snap) {
        // @ts-ignore
        window.snap.pay(snapToken, {
          onSuccess: function () {
            toast({
              title: "Pembayaran Berhasil!",
              description: "Terima kasih. Booking Anda telah dikonfirmasi.",
            });
            // Redirect to booking detail or success page
            window.location.href = `/booking/status?order_id=${bookingData.transaction.orderId}`;
          },
          onPending: function () {
            toast({
              title: "Menunggu Pembayaran",
              description: "Silakan selesaikan pembayaran Anda.",
            });
            window.location.href = `/booking/status?order_id=${bookingData.transaction.orderId}`;
          },
          onError: function () {
            toast({
              variant: "destructive",
              title: "Pembayaran Gagal",
              description: "Terjadi kesalahan pada proses pembayaran.",
            });
          },
          onClose: function () {
            // User closed the popup without finishing payment
            toast({
              title: "Pembayaran Dibatalkan",
              description:
                "Anda dapat melanjutkan pembayaran kapan saja dari halaman booking.",
            });
          },
        });
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description:
            "Payment gateway tidak tersedia. Silakan refresh halaman.",
        });
      }
    }
  };

  const heroStats = [
    {
      label: "Rating Klien",
      value: averageRating ? `${averageRating}/5` : "Siap Dinilai",
      description: testimonials.length
        ? `${testimonials.length}+ testimoni`
        : "Menunggu ulasan pertama",
      icon: Star,
    },
    {
      label: "Paket Layanan",
      value: packages.length ? `${packages.length}+` : "Custom",
      description: packages.length
        ? "Siap disesuaikan dengan kebutuhan"
        : "Konsultasi untuk paket khusus",
      icon: Award,
    },
    {
      label: "Studi Kasus",
      value: caseStudies.length ? `${caseStudies.length}+` : "Live",
      description: caseStudies.length
        ? "Berhasil eksekusi berbagai event"
        : "Portofolio terus diperbarui",
      icon: TrendingUp,
    },
  ];

  return (
    <>
      <Header hiddenUntilScroll />
      <main className="bg-white">
        {loading ? (
          <LoadingView />
        ) : !portfolio || !service ? (
          <EmptyView onConsultation={handleConsultation} />
        ) : (
          <>
            <section className="relative min-h-screen flex items-center bg-gradient-to-br from-[#f5dcaf] via-blue-200 to-[#73b4f5] overflow-hidden">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_30%,white,transparent_60%)]" />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 lg:py-32 relative z-10 grid gap-16 lg:grid-cols-2 items-center">
                <div>
                  <Badge className="mb-6 bg-white/30 text-white border-white/40 backdrop-blur">
                    Portfolio EO • {service.name}
                  </Badge>
                  <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-6">
                    {service.name}
                  </h1>
                  <p className="text-lg md:text-xl text-gray-700 max-w-xl mb-6">
                    {heroSummary}
                  </p>
                  <p className="text-sm font-semibold text-blue-700 mb-1">
                    Rentang Harga
                  </p>
                  <p className="text-xl font-bold text-gray-900 mb-8">
                    {formatPriceRange(service)}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button
                      size="lg"
                      className="text-white shadow"
                      style={{
                        background:
                          "linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)",
                      }}
                      onClick={() => handleConsultation()}
                    >
                      <MessageCircle className="w-5 h-5 mr-2" /> Konsultasi
                      Gratis
                    </Button>
                    {packages.length > 0 && (
                      <Button
                        variant="outline"
                        size="lg"
                        className="border-gray-300 hover:bg-white/60 backdrop-blur"
                        onClick={() => {
                          const el = document.getElementById("packages");
                          el?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        Lihat Paket
                      </Button>
                    )}
                  </div>
                  <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 text-sm text-gray-700">
                    {heroStats.map(
                      ({ label, value, description, icon: Icon }) => (
                        <div key={label} className="flex items-start space-x-3">
                          <div className="w-10 h-10 rounded-2xl bg-white/70 backdrop-blur flex items-center justify-center shadow">
                            <Icon className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-gray-500">
                              {label}
                            </p>
                            <p className="text-lg font-semibold text-gray-900">
                              {value}
                            </p>
                            <p className="text-xs text-gray-600">
                              {description}
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
                <div className="relative w-full h-80 md:h-[420px] lg:h-[65vh] xl:h-[70vh] rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/40 transition-all duration-500">
                  <Image
                    src={heroImage}
                    alt={service.name}
                    fill
                    priority
                    className="object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/40 via-transparent to-[#f5dcaf]/20" />
                  <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-3">
                    {heroTags.map((tag) => (
                      <Badge
                        key={tag}
                        className="bg-white/80 text-gray-800 backdrop-blur border-0 text-xs"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {coreServices.length > 0 && (
              <section className="py-16 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center mb-12">
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      Layanan Inti
                    </h2>
                    <p className="text-gray-600 text-lg max-w-2xl mx-auto">
                      Modul kerja komprehensif memastikan setiap aspek acara
                      Anda terkelola profesional.
                    </p>
                  </div>
                  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {coreServices.map((svc: CoreServiceItem) => {
                      const Icon = resolveIcon(svc.icon);
                      return (
                        <Card
                          key={svc.id ?? svc.name}
                          className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 group"
                        >
                          <CardContent className="p-6">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f5dcaf] to-[#73b4f5] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                              <Icon className="w-7 h-7 text-white" />
                            </div>
                            <h3 className="font-semibold text-lg text-gray-900 mb-2">
                              {svc.name}
                            </h3>
                            <p className="text-sm text-gray-600 leading-relaxed">
                              {svc.description}
                            </p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {caseStudies.length > 0 && (
              <section className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
                    <div>
                      <h2 className="text-3xl font-bold text-gray-900 mb-4">
                        Studi Kasus
                      </h2>
                      <p className="text-gray-600 max-w-xl">
                        Cuplikan beberapa event berdampak tinggi yang telah kami
                        eksekusi dengan pendekatan strategis & kreatif.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="border-gray-300"
                      onClick={() => handleConsultation("studi kasus")}
                    >
                      Minta Proposal Lengkap
                    </Button>
                  </div>
                  <div className="grid gap-10 lg:gap-12 md:grid-cols-2 lg:grid-cols-3">
                    {caseStudies.map((cs: CaseStudyItem) => (
                      <Card
                        key={cs.id ?? cs.title}
                        className="overflow-hidden border-0 shadow-lg group hover:shadow-2xl transition-all duration-300"
                      >
                        <div className="relative h-48 w-full overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cs.cover || FALLBACK_HERO_IMAGE}
                            alt={cs.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                          {(cs.client || cs.goal) && (
                            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                              {cs.client && (
                                <Badge className="bg-white/80 text-gray-800 border-0 text-xs">
                                  {cs.client}
                                </Badge>
                              )}
                              {cs.goal && !cs.client && (
                                <Badge className="bg-white/80 text-gray-800 border-0 text-xs">
                                  {cs.goal}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                        <CardContent className="p-6">
                          <h3 className="font-bold text-lg text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                            {cs.title}
                          </h3>
                          {cs.goal && (
                            <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                              Goal: {cs.goal}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-3 mb-4">
                            {cs.metrics.map((metric) => (
                              <div
                                key={`${cs.id ?? cs.title}-${metric.label}`}
                                className="px-3 py-1 rounded-full bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white text-xs font-medium shadow"
                              >
                                <span>{metric.value}</span>{" "}
                                <span className="opacity-90 ml-1">
                                  {metric.label}
                                </span>
                              </div>
                            ))}
                          </div>
                          {cs.result && (
                            <div className="text-sm font-medium text-green-600 flex items-center">
                              <TrendingUp className="w-4 h-4 mr-1" />{" "}
                              {cs.result}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {packages.length > 0 && (
              <section id="packages" className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center mb-12">
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      Paket Layanan
                    </h2>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                      Pilih paket sesuai tujuan & skala acara. Semua paket dapat
                      dikustomisasi setelah konsultasi.
                    </p>
                  </div>
                  <div className="grid gap-8 md:grid-cols-3">
                    {packages.map((pkg: TalentPackageItem) => {
                      return (
                        <Card
                          key={pkg.id ?? pkg.name}
                          className={`relative border-0 shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col ${
                            pkg.highlight ? "ring-2 ring-[#73b4f5]" : ""
                          }`}
                        >
                          {pkg.highlight && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white shadow">
                              Paling Populer
                            </div>
                          )}
                          <CardHeader className="pb-2">
                            <CardTitle className="text-xl font-bold text-gray-900">
                              {pkg.name}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="flex-1 flex flex-col">
                            <p className="text-3xl font-extrabold text-gray-900 mb-4">
                              {formatPackagePrice(pkg)}
                            </p>
                            {pkg.description && (
                              <p className="text-xs text-gray-500 mb-4">
                                {pkg.description}
                              </p>
                            )}
                            {pkg.priceNotes && (
                              <p className="text-xs text-gray-500 mb-4">
                                Catatan: {pkg.priceNotes}
                              </p>
                            )}
                            <Separator className="my-4" />
                            <ul className="space-y-2 mb-6 text-sm">
                              {pkg.features.map((feature) => (
                                <li key={feature} className="flex items-start">
                                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 mr-2" />
                                  <span className="text-gray-600">
                                    {feature}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-auto flex gap-2">
                              <Button
                                variant="outline"
                                className="flex-1 border-[#73b4f5] text-[#73b4f5] hover:bg-[#73b4f5]/10"
                                onClick={() => handleBookViaWhatsApp(pkg)}
                              >
                                <MessageCircle className="w-4 h-4 mr-2" />
                                Book via WA
                              </Button>
                              <Button
                                className="flex-1 text-white"
                                style={{
                                  background:
                                    "linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)",
                                }}
                                onClick={() => handleBookNow(pkg)}
                              >
                                Book Now
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Booking Dialog */}
            {selectedPackage && portfolio && (
              <EOBookingDialog
                open={bookingDialogOpen}
                onOpenChange={setBookingDialogOpen}
                packageData={{
                  id: selectedPackage.id || "",
                  name: selectedPackage.name,
                  description: selectedPackage.description,
                  basePrice: selectedPackage.basePrice,
                  minPrice: selectedPackage.minPrice,
                  maxPrice: selectedPackage.maxPrice,
                  displayPrice: selectedPackage.displayPrice,
                }}
                portfolioName={portfolio.name}
                user={user}
                onSuccess={handleBookingSuccess}
              />
            )}

            {testimonials.length > 0 && (
              <section className="py-20 bg-white">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center mb-14">
                    <Badge className="mb-4 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white border-0">
                      Testimoni Klien
                    </Badge>
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                      Apa Kata Mereka?
                    </h2>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                      Kepercayaan dibangun dari hasil nyata & pengalaman
                      positif. Berikut beberapa feedback autentik dari klien
                      kami.
                    </p>
                  </div>

                  <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {testimonials.map(
                      (testimonial: EOPortfolioTestimonialDto) => (
                        <Card
                          key={testimonial.id}
                          className="relative border-0 shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
                        >
                          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5]" />
                          <CardContent className="p-6 flex flex-col flex-1">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center space-x-3">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={
                                    testimonial.avatarUrl ||
                                    "/images/feature/12.jpg"
                                  }
                                  alt={testimonial.name}
                                  className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow"
                                />
                                <div>
                                  <p className="font-semibold text-gray-900 leading-tight">
                                    {testimonial.name}
                                  </p>
                                  {(testimonial.role || testimonial.event) && (
                                    <p className="text-xs text-blue-600 font-medium">
                                      {testimonial.role || testimonial.event}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <Quote className="w-6 h-6 text-blue-500 opacity-60" />
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed mb-4 flex-1">
                              “{testimonial.quote}”
                            </p>
                            <div className="flex items-center justify-between mt-auto">
                              <div className="flex items-center space-x-1">
                                {Array.from({ length: 5 }).map((_, idx) => (
                                  <Star
                                    key={idx}
                                    className={`w-4 h-4 ${
                                      idx < (testimonial.rating ?? 5)
                                        ? "text-yellow-400 fill-current"
                                        : "text-gray-300"
                                    }`}
                                  />
                                ))}
                              </div>
                              {testimonial.event && (
                                <span className="text-xs text-gray-500 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
                                  {testimonial.event}
                                </span>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    )}
                  </div>
                </div>
              </section>
            )}

            {faqs.length > 0 && (
              <section className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center mb-12">
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      FAQ
                    </h2>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                      Pertanyaan umum seputar layanan Event Organizer kami.
                    </p>
                  </div>
                  <div className="space-y-6">
                    {faqs.map((faq: EOPortfolioFaqDto) => (
                      <Card key={faq.id} className="border-0 shadow-md">
                        <CardContent className="p-6">
                          <h3 className="font-semibold text-gray-900 mb-2">
                            {faq.question}
                          </h3>
                          <p className="text-gray-600 text-sm leading-relaxed">
                            {faq.answer}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <div className="text-center mt-14">
                    <p className="text-sm text-gray-600 mb-4">
                      Punya pertanyaan lain?
                    </p>
                    <Button
                      size="lg"
                      className="text-white"
                      style={{
                        background:
                          "linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)",
                      }}
                      onClick={() => handleConsultation("FAQ")}
                    >
                      <MessageCircle className="w-5 h-5 mr-2" /> Chat Admin
                      Sekarang
                    </Button>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

function LoadingView() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="flex gap-4">
            <Skeleton className="h-12 w-32" />
            <Skeleton className="h-12 w-32" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </div>
        <Skeleton className="h-[360px] w-full" />
      </div>
    </section>
  );
}

function EmptyView({
  onConsultation,
}: {
  onConsultation: (context?: string) => void;
}) {
  return (
    <section className="min-h-[70vh] flex items-center justify-center bg-white">
      <div className="max-w-xl text-center px-4 sm:px-6">
        <Badge className="mb-4 bg-gradient-to-r from-[#f5dcaf] to-[#73b4f5] text-white border-0">
          Portfolio EO
        </Badge>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
          Portofolio EO belum tersedia
        </h1>
        <p className="text-gray-600 mb-6">
          Kami sedang menyiapkan showcase terbaru untuk Anda. Silakan hubungi
          tim HostPro agar kami dapat memberikan rekomendasi layanan secara
          langsung.
        </p>
        <Button
          size="lg"
          className="text-white"
          style={{
            background: "linear-gradient(135deg, #f5dcaf 0%, #73b4f5 100%)",
          }}
          onClick={() => onConsultation("permintaan portofolio")}
        >
          <MessageCircle className="w-5 h-5 mr-2" /> Konsultasi dengan Admin
        </Button>
      </div>
    </section>
  );
}
