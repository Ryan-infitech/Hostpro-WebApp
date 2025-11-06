"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  GraduationCap,
  Sparkles,
  Lock,
  Star,
  Users,
  Loader2,
} from "lucide-react";
import { tokenManager } from "@/lib/api";
import { useModuleProgress } from "@/hooks/useModuleProgress";

// Declare Midtrans Snap type
declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: any) => void;
          onPending?: (result: any) => void;
          onError?: (result: any) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

// Types
interface OnlineClassPackage {
  id: string;
  title: string;
  subtitle: string | null;
  level: "TRIAL" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  originalPrice: number;
  discountPrice: number;
  studentsCount: number;
  rating: number;
  modules?: any[]; // Modules array from API
  imageUrl?: string | null; // Package image
  isActive: boolean;
}

interface Enrollment {
  id: string;
  packageId: string;
  studentId: string;
  packageLevel: string;
  isActive: boolean;
  enrolledAt: string;
  package: OnlineClassPackage;
}

// Level order for sorting
const LEVEL_ORDER = {
  TRIAL: 0,
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
};

// Level colors configuration
const LEVEL_COLORS = {
  TRIAL: {
    badge: "bg-gray-100 text-gray-700 border-gray-300",
    card: "border-gray-200",
    gradient: "from-gray-50 to-gray-100",
    button: "bg-gray-600 hover:bg-gray-700",
  },
  BEGINNER: {
    badge: "bg-blue-100 text-blue-700 border-blue-300",
    card: "border-blue-200",
    gradient: "from-blue-50 to-indigo-100",
    button: "bg-blue-600 hover:bg-indigo-600",
  },
  INTERMEDIATE: {
    badge: "bg-purple-100 text-purple-700 border-purple-300",
    card: "border-purple-200",
    gradient: "from-purple-50 to-violet-100",
    button: "bg-purple-600 hover:bg-violet-600",
  },
  ADVANCED: {
    badge: "bg-amber-100 text-amber-700 border-amber-300",
    card: "border-amber-200",
    gradient: "from-amber-50 to-yellow-100",
    button: "bg-amber-500 hover:bg-amber-600",
  },
};

// Map package level to slug for navigation
const levelToSlug: Record<string, string> = {
  TRIAL: "trial",
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced",
};

// Map package id to its GIF asset in /public/images/paket
const gifMap: Record<string, string> = {
  beginner: "/images/paket/beginer.gif",
  intermediate: "/images/paket/intermediet.gif",
  advanced: "/images/paket/advance.gif",
};

export default function AccountOnlineClassPage() {
  const router = useRouter();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [availablePackages, setAvailablePackages] = useState<
    OnlineClassPackage[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState<OnlineClassPackage | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);

  // Progress tracking
  const { getPackageProgress } = useModuleProgress();
  const [progressMap, setProgressMap] = useState<Map<string, number>>(
    new Map()
  );

  // Fetch user enrollments and available packages
  useEffect(() => {
    fetchData();
    loadMidtransScript();
  }, []);

  // Load Midtrans Snap script
  const loadMidtransScript = async () => {
    try {
      // Fetch Midtrans config from backend
      const response = await fetch(`${API_BASE_URL}/api/config/public`);
      const data = await response.json();

      if (data.status !== "success" || !data.data?.midtrans?.clientKey) {
        console.warn("Midtrans configuration not available");
        return;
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

      script.onerror = () => {
        console.error("❌ Failed to load Midtrans Snap");
        toast({
          title: "⚠️ Peringatan",
          description: "Payment gateway gagal dimuat. Silakan refresh halaman.",
        });
      };

      document.body.appendChild(script);
    } catch (error) {
      console.error("Error loading Midtrans config:", error);
    }
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const token = tokenManager.getAccessToken();

      if (!token) {
        toast({
          title: "Error",
          description: "Anda harus login terlebih dahulu",
          variant: "destructive",
        });
        router.push("/login");
        return;
      }

      // Fetch enrollments
      const enrollmentsUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/online-class/enrollments`;

      const enrollmentsRes = await fetch(enrollmentsUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!enrollmentsRes.ok) {
        const errorText = await enrollmentsRes.text();

        // If 401, token expired - redirect to login
        if (enrollmentsRes.status === 401) {
          toast({
            title: "Sesi Berakhir",
            description: "Silakan login kembali",
            variant: "destructive",
          });
          tokenManager.clearAll();
          router.push("/login");
          return;
        }

        throw new Error(
          `Failed to fetch enrollments: ${enrollmentsRes.status}`
        );
      }

      const enrollmentsData = await enrollmentsRes.json();
      const enrollmentsRaw = enrollmentsData.data || [];

      // Sort enrollments by level order
      const sortedEnrollments = enrollmentsRaw.sort(
        (a: Enrollment, b: Enrollment) => {
          const orderA =
            LEVEL_ORDER[a.packageLevel as keyof typeof LEVEL_ORDER] ?? 999;
          const orderB =
            LEVEL_ORDER[b.packageLevel as keyof typeof LEVEL_ORDER] ?? 999;
          return orderA - orderB;
        }
      );

      setEnrollments(sortedEnrollments);

      // Fetch all packages
      const packagesUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/online-class/packages`;

      const packagesRes = await fetch(packagesUrl);

      if (!packagesRes.ok) {
        const errorText = await packagesRes.text();
        throw new Error(`Failed to fetch packages: ${packagesRes.status}`);
      }

      const packagesData = await packagesRes.json();
      const allPackages = packagesData.data || [];

      // Filter out enrolled packages and trial packages
      const enrolledPackageIds = new Set(
        enrollmentsRaw.map((e: Enrollment) => e.packageId)
      );

      const available = allPackages.filter(
        (pkg: OnlineClassPackage) =>
          !enrolledPackageIds.has(pkg.id) &&
          pkg.level !== "TRIAL" &&
          pkg.isActive
      );

      // Sort available packages by level order
      const sortedAvailable = available.sort(
        (a: OnlineClassPackage, b: OnlineClassPackage) => {
          const orderA = LEVEL_ORDER[a.level] ?? 999;
          const orderB = LEVEL_ORDER[b.level] ?? 999;
          return orderA - orderB;
        }
      );

      setAvailablePackages(sortedAvailable);

      // Fetch progress for each enrollment
      await fetchAllProgress(sortedEnrollments);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal memuat data kelas",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch progress for all enrollments
  const fetchAllProgress = async (enrollmentsList: Enrollment[]) => {
    const newProgressMap = new Map<string, number>();

    for (const enrollment of enrollmentsList) {
      const result = await getPackageProgress(enrollment.packageId);

      if (result.success && result.data) {
        newProgressMap.set(
          enrollment.packageId,
          result.data.progress.percentage
        );
      } else {
        // Default to 0 if failed to fetch
        newProgressMap.set(enrollment.packageId, 0);
      }
    }

    setProgressMap(newProgressMap);
  };

  const openPurchase = (pkg: OnlineClassPackage) => {
    setSelectedPkg(pkg);
    setShowPurchaseModal(true);
  };

  const confirmPurchase = async () => {
    if (!selectedPkg) return;

    try {
      setIsProcessing(true);
      const token = tokenManager.getAccessToken();

      if (!token) {
        toast({
          title: "Error",
          description: "Anda harus login terlebih dahulu",
          variant: "destructive",
        });
        router.push("/login");
        return;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/online-class/enrollments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            packageId: selectedPkg.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create enrollment");
      }

      const data = await response.json();

      if (data.data.isFree) {
        // Free enrollment successful
        toast({
          title: "Berhasil!",
          description: "Anda berhasil terdaftar di kelas ini",
        });
        setShowPurchaseModal(false);
        fetchData(); // Refresh data
      } else {
        // Paid enrollment - redirect to Midtrans
        const snapToken = data.data.snapToken;

        if (!snapToken) {
          throw new Error("Snap token tidak ditemukan");
        }

        // Check if Midtrans Snap is loaded
        if (!window.snap) {
          console.error("❌ Midtrans Snap not loaded");
          toast({
            title: "Error",
            description:
              "Payment gateway belum siap. Silakan refresh halaman dan coba lagi.",
            variant: "destructive",
          });
          setIsProcessing(false);
          return;
        }

        // Close modal before opening Snap
        setShowPurchaseModal(false);

        // Use Midtrans Snap to process payment
        window.snap.pay(snapToken, {
          onSuccess: function (result: any) {
            console.log("✅ Payment success:", result);
            router.push(
              `/online-class/payment-status?transaction_id=${data.data.transaction.id}`
            );
          },
          onPending: function (result: any) {
            console.log("⏳ Payment pending:", result);
            router.push(
              `/online-class/payment-status?transaction_id=${data.data.transaction.id}`
            );
          },
          onError: function (result: any) {
            console.error("❌ Payment error:", result);
            toast({
              title: "Pembayaran Gagal",
              description: "Terjadi kesalahan saat memproses pembayaran",
              variant: "destructive",
            });
          },
          onClose: function () {
            console.log("🔒 Payment popup closed");
            toast({
              title: "Pembayaran Dibatalkan",
              description:
                "Anda dapat melanjutkan pembayaran dari halaman transaksi",
            });
          },
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal membuat enrollment",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Calculate progress (dummy for now - will be calculated based on module completion)
  const calculateProgress = (enrollment: Enrollment) => {
    return progressMap.get(enrollment.packageId) || 0;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-yellow-500" />
          Dashboard Kelas Online
        </h1>
        <p className="text-gray-600 text-sm">Lanjutkan pembelajaran Anda.</p>
      </div>

      {/* User Enrollments */}
      {enrollments.length > 0 && (
        <div className="grid md:grid-cols-3 gap-6">
          {enrollments.map((enrollment, idx) => {
            const progress = calculateProgress(enrollment);
            const slug = levelToSlug[enrollment.packageLevel] || "trial";
            const colors =
              LEVEL_COLORS[
                enrollment.packageLevel as keyof typeof LEVEL_COLORS
              ] || LEVEL_COLORS.TRIAL;

            return (
              <Card
                key={enrollment.id}
                className={`relative overflow-hidden shadow-sm transition hover:shadow-lg hover:-translate-y-0.5 card-enter ${colors.card}`}
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                {/* Package Image as Background */}
                {enrollment.package.imageUrl && (
                  <div className="absolute inset-0 opacity-10">
                    <img
                      src={enrollment.package.imageUrl}
                      alt={enrollment.package.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Gradient Overlay */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${colors.gradient} opacity-90`}
                />

                <CardHeader className="relative z-10">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <CardTitle className="text-sm flex items-center gap-2 mb-2">
                        <GraduationCap className="w-4 h-4" />
                        {enrollment.package.title}
                      </CardTitle>
                      {enrollment.package.subtitle && (
                        <p className="text-xs text-gray-600 mt-1">
                          {enrollment.package.subtitle}
                        </p>
                      )}
                    </div>
                    {enrollment.package.imageUrl && (
                      <img
                        src={enrollment.package.imageUrl}
                        alt=""
                        className="w-12 h-12 rounded-lg object-cover shadow-sm"
                      />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="relative z-10 text-sm space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Level</span>
                    <Badge variant="outline" className={colors.badge}>
                      {enrollment.packageLevel}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Status</span>
                    <Badge
                      variant="outline"
                      className={
                        enrollment.isActive
                          ? "text-green-600 border-green-300 bg-green-50"
                          : "text-gray-600 border-gray-300 bg-gray-50"
                      }
                    >
                      {enrollment.isActive ? "Aktif" : "Tidak Aktif"}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Progress</span>
                    <span className="font-semibold">
                      {Math.round(progress)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded overflow-hidden">
                    <div
                      className="h-full rounded progress-fill"
                      style={{ width: `${Math.round(progress)}%` }}
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => router.push(`/account/online-class/${slug}`)}
                    className={`w-full ${colors.button} text-white shadow-md`}
                  >
                    Lanjutkan
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Available Packages */}
      {availablePackages.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-800">
            {enrollments.length > 0 ? "Kelas Lainnya" : "Kelas Tersedia"}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {availablePackages.map((pkg, idx) => {
              const slug = levelToSlug[pkg.level] || pkg.level.toLowerCase();
              const colors = LEVEL_COLORS[pkg.level] || LEVEL_COLORS.BEGINNER;

              const borderGradient =
                pkg.level === "BEGINNER"
                  ? "linear-gradient(90deg, rgba(59,130,246,.45), rgba(99,102,241,.45), rgba(59,130,246,.35))"
                  : pkg.level === "INTERMEDIATE"
                  ? "linear-gradient(90deg, rgba(124,58,237,.45), rgba(168,85,247,.45), rgba(139,92,246,.35))"
                  : "linear-gradient(90deg, rgba(251,191,36,.55), rgba(245,158,11,.55), rgba(217,119,6,.45))";
              const stripeColor =
                pkg.level === "BEGINNER"
                  ? "rgba(59,130,246,0.1)"
                  : pkg.level === "INTERMEDIATE"
                  ? "rgba(139,92,246,0.1)"
                  : "rgba(245,158,11,0.12)";
              const tintBackground =
                pkg.level === "BEGINNER"
                  ? "linear-gradient(120deg, rgba(59,130,246,0.35), rgba(59,130,246,0.18))"
                  : pkg.level === "INTERMEDIATE"
                  ? "linear-gradient(120deg, rgba(139,92,246,0.38), rgba(168,85,247,0.2))"
                  : "linear-gradient(120deg, rgba(245,158,11,0.4), rgba(251,191,36,0.2))";
              const buttonClass =
                pkg.level === "BEGINNER"
                  ? "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_12px_24px_-12px_rgba(37,99,235,0.6)]"
                  : pkg.level === "INTERMEDIATE"
                  ? "bg-violet-600 hover:bg-violet-500 text-white shadow-[0_12px_24px_-12px_rgba(124,58,237,0.6)]"
                  : "bg-amber-400 hover:bg-amber-300 text-gray-900 shadow-[0_12px_24px_-12px_rgba(245,158,11,0.6)]";

              const finalPrice =
                pkg.discountPrice > 0 ? pkg.discountPrice : pkg.originalPrice;

              return (
                <div
                  key={pkg.id}
                  className="rounded-xl p-[1px] gradient-border transition group hover:-translate-y-0.5 card-enter"
                  style={{
                    animationDelay: `${idx * 80}ms`,
                    backgroundImage: borderGradient,
                  }}
                >
                  <Card className="relative overflow-hidden shadow-sm hover:shadow-lg bg-transparent text-white">
                    {/* Background Image fills entire card */}
                    {pkg.imageUrl ? (
                      <img
                        src={pkg.imageUrl}
                        alt={`${pkg.title} cover`}
                        className="absolute inset-0 w-full h-full object-cover"
                        loading="lazy"
                        aria-hidden
                      />
                    ) : (
                      <img
                        src={gifMap[slug] ?? ""}
                        alt={`${pkg.title} animation`}
                        className="absolute inset-0 w-full h-full object-cover"
                        loading="lazy"
                        aria-hidden
                      />
                    )}
                    {/* Color tint and readability gradients */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{ background: tintBackground }}
                      aria-hidden
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      aria-hidden
                      style={{
                        background:
                          "linear-gradient(to bottom, rgba(17,24,39,0.45), rgba(17,24,39,0.18), rgba(17,24,39,0.5))",
                      }}
                    />
                    {/* Animated overlays */}
                    <div
                      className="absolute inset-0 rounded-xl opacity-70"
                      aria-hidden
                      style={{
                        backgroundImage: `repeating-linear-gradient(45deg, ${stripeColor} 0px, ${stripeColor} 10px, transparent 10px, transparent 20px)`,
                        animation: "stripeShift 8s linear infinite",
                      }}
                    />
                    <div className="absolute inset-0 sheen opacity-0 group-hover:opacity-100" />
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/90 border border-gray-200 flex items-center justify-center lock-badge">
                      <Lock className="w-4 h-4 text-gray-700" />
                    </div>

                    <CardHeader className="relative z-10">
                      <CardTitle className="text-sm">{pkg.title}</CardTitle>
                      {pkg.subtitle && (
                        <p className="text-xs text-white/90 mt-1">
                          {pkg.subtitle}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="relative z-10 text-sm space-y-3">
                      {/* Stats to match main page */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 text-white/85">
                          <span className="inline-block w-2 h-2 rounded-full bg-white/80" />
                          {pkg.modules?.length || 0} sesi
                        </span>
                        <span className="flex items-center gap-1 text-white/85">
                          <Users className="w-3.5 h-3.5" />
                          {pkg.studentsCount.toLocaleString("id-ID")}
                        </span>
                        <span className="flex items-center gap-1 text-white/85">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {pkg.rating.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/80">Level</span>
                        <span className="text-xs font-medium">{pkg.level}</span>
                      </div>
                      {/* Durasi dihapus (lifetime access) */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/80">Harga</span>
                        <span className="text-right">
                          {pkg.discountPrice > 0 &&
                            pkg.discountPrice < pkg.originalPrice && (
                              <span className="block text-[11px] text-white/70 line-through">
                                Rp {pkg.originalPrice.toLocaleString("id-ID")}
                              </span>
                            )}
                          <span className="block text-sm font-semibold">
                            Rp {finalPrice.toLocaleString("id-ID")}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-white/90">
                        <Lock className="w-4 h-4 text-white" />
                        Terkunci — Buka untuk mulai belajar
                      </div>
                      <Button
                        onClick={() => openPurchase(pkg)}
                        size="sm"
                        className={`w-full ${buttonClass}`}
                      >
                        Buka Kelas
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Purchase Modal */}
      <Dialog open={showPurchaseModal} onOpenChange={setShowPurchaseModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Konfirmasi Pembelian
            </DialogTitle>
            <DialogDescription>
              Tinjau rincian paket sebelum melanjutkan pembayaran.
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm space-y-2">
            <div className="flex justify-between">
              <span>Paket</span>
              <span className="font-medium">{selectedPkg?.title}</span>
            </div>
            <div className="flex justify-between">
              <span>Level</span>
              <span className="font-medium">{selectedPkg?.level}</span>
            </div>
            <div className="flex justify-between">
              <span>Sesi</span>
              <span className="font-medium">
                {selectedPkg?.modules?.length || 0} sesi
              </span>
            </div>
            {selectedPkg &&
              selectedPkg.discountPrice > 0 &&
              selectedPkg.discountPrice < selectedPkg.originalPrice && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Harga Normal</span>
                  <span className="line-through">
                    Rp {selectedPkg.originalPrice.toLocaleString("id-ID")}
                  </span>
                </div>
              )}
            <div className="flex justify-between">
              <span className="font-semibold">Total Bayar</span>
              <span className="font-bold text-lg text-blue-600">
                Rp{" "}
                {((selectedPkg?.discountPrice || 0) > 0
                  ? selectedPkg?.discountPrice
                  : selectedPkg?.originalPrice
                )?.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button
              variant="ghost"
              onClick={() => setShowPurchaseModal(false)}
              disabled={isProcessing}
            >
              Batal
            </Button>
            <Button
              onClick={confirmPurchase}
              disabled={isProcessing}
              className="bg-blue-600 hover:bg-indigo-600 text-white"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Memproses...
                </>
              ) : (
                "Konfirmasi & Bayar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <style jsx>{`
        .stripe-overlay {
          background-image: repeating-linear-gradient(
            45deg,
            rgba(99, 102, 241, 0.08) 0px,
            rgba(99, 102, 241, 0.08) 10px,
            transparent 10px,
            transparent 20px
          );
          animation: stripeShift 8s linear infinite;
        }
        @keyframes stripeShift {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: 100% 0;
          }
        }
        .lock-badge {
          box-shadow: 0 10px 20px rgba(0, 0, 0, 0.08);
          animation: lockWiggle 2.2s ease-in-out infinite;
        }
        @keyframes lockWiggle {
          0%,
          100% {
            transform: rotate(0deg);
          }
          20% {
            transform: rotate(-8deg);
          }
          40% {
            transform: rotate(8deg);
          }
          60% {
            transform: rotate(-4deg);
          }
          80% {
            transform: rotate(2deg);
          }
        }
        .card-enter {
          animation: fadeUp 420ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
        }
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .progress-fill {
          background-image: linear-gradient(
            90deg,
            rgba(59, 130, 246, 1),
            rgba(99, 102, 241, 1)
          );
          background-size: 200% 100%;
          animation: progressShimmer 2.2s linear infinite;
        }
        @keyframes progressShimmer {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: -200% 50%;
          }
        }
        .gradient-border {
          background-image: linear-gradient(
            90deg,
            rgba(59, 130, 246, 0.45),
            rgba(99, 102, 241, 0.45),
            rgba(168, 85, 247, 0.35)
          );
        }
        .sheen {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background-image: linear-gradient(
            110deg,
            transparent 0%,
            rgba(255, 255, 255, 0.35) 20%,
            transparent 40%
          );
          background-size: 200% 100%;
          animation: sheenSlide 2.4s ease-in-out infinite;
        }
        @keyframes sheenSlide {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }
      `}</style>
    </div>
  );
}
