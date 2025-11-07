"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DynamicSEO from "@/components/seo/DynamicSEO";
import { generateEducationalOrganizationSchema } from "@/components/seo/StructuredData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getOnlineClassHero,
  OnlineClassHeroData,
  getAllPackages,
  OnlineClassPackageData,
  PackageLevel,
  createEnrollment,
} from "@/lib/api/online-class";
import { API_BASE_URL } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  GraduationCap,
  Clock,
  Users,
  Star,
  CheckCircle,
  Play,
  BookOpen,
  Award,
  Target,
  Lightbulb,
  MessageCircle,
  Calendar,
  Video,
  FileText,
  Headphones,
  Download,
  Trophy,
  TrendingUp,
  Heart,
  Share2,
  Sparkles,
  Eye,
} from "lucide-react";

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

const learningFeatures = [
  {
    icon: Video,
    title: "Live Interactive Sessions",
    description:
      "Kelas langsung dengan mentor via Zoom dengan interaksi real-time",
  },
  {
    icon: FileText,
    title: "Comprehensive Materials",
    description: "Modul lengkap, worksheet, dan template yang bisa diunduh",
  },
  {
    icon: Users,
    title: "Small Class Size",
    description:
      "Maksimal 15 peserta per kelas untuk perhatian personal optimal",
  },
  {
    icon: Award,
    title: "Industry Certification",
    description:
      "Sertifikat resmi yang diakui industri dan dapat digunakan untuk CV",
  },
  {
    icon: Headphones,
    title: "Recorded Sessions",
    description: "Akses rekaman kelas untuk review dan pembelajaran berulang",
  },
  {
    icon: MessageCircle,
    title: "Mentor Support",
    description:
      "Akses langsung ke mentor untuk konsultasi dan feedback personal",
  },
];

export default function OnlineClassPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [selectedPackage, setSelectedPackage] = useState("trial");
  const [heroData, setHeroData] = useState<OnlineClassHeroData | null>(null);
  const [isLoadingHero, setIsLoadingHero] = useState(true);

  // State untuk paket dari API
  const [packages, setPackages] = useState<OnlineClassPackageData[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);

  // Removed unused enrollmentData state
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedPurchasePkg, setSelectedPurchasePkg] =
    useState<OnlineClassPackageData | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Testimonials/Reviews state
  const [liveTestimonials, setLiveTestimonials] = useState<any[]>([]);
  const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(false);

  // Rate limiting state
  const [lastFetchTime, setLastFetchTime] = useState(0);
  const FETCH_COOLDOWN = 3000; // 3 seconds cooldown

  // Refs & state for dynamic learning path connector lines (desktop)
  const pathContainerRef = useRef<HTMLDivElement | null>(null);
  const iconRefs = useRef<HTMLDivElement[]>([]);
  const [connectionPaths, setConnectionPaths] = useState<
    { d: string; startColor: string; endColor: string }[]
  >([]);
  const pathRefs = useRef<SVGPathElement[]>([]);
  // Mobile timeline refs & paths
  const mobileTimelineRef = useRef<HTMLDivElement | null>(null);
  const mobileIconRefs = useRef<HTMLDivElement[]>([]);
  const mobilePathRefs = useRef<SVGPathElement[]>([]);
  const [mobileConnectionPaths, setMobileConnectionPaths] = useState<
    { d: string; startColor: string; endColor: string }[]
  >([]);

  // Helper functions defined before useMemo (will be moved up)
  const getModulesCount = useCallback((modules: any): number => {
    try {
      // Handle if modules is a JSON string
      if (typeof modules === "string") {
        // Sanitize and validate before parsing
        const sanitized = modules.trim();
        if (!sanitized) return 0;

        // Additional check for valid JSON structure
        if (!sanitized.startsWith("[") && !sanitized.startsWith("{")) {
          console.warn(
            "Invalid JSON format for modules:",
            sanitized.substring(0, 50)
          );
          return 0;
        }

        const parsed = JSON.parse(sanitized);
        if (Array.isArray(parsed)) {
          return parsed.length;
        }
      }
      // Handle if modules is already an array
      if (Array.isArray(modules)) {
        return modules.length;
      }
      // Handle if modules is a number (with validation)
      if (typeof modules === "number" && !isNaN(modules) && modules >= 0) {
        return Math.floor(modules); // Ensure integer
      }
    } catch (error) {
      console.error("Error parsing modules:", error);
      // In production, could log to monitoring service
    }
    // Default fallback
    return 0;
  }, []);

  const getPackageFeatures = useCallback((features: any): string[] => {
    try {
      // Handle if features is a JSON string
      if (typeof features === "string") {
        // Sanitize and validate before parsing
        const sanitized = features.trim();
        if (!sanitized) return [];

        // Check for valid JSON array structure
        if (!sanitized.startsWith("[")) {
          console.warn(
            "Invalid JSON format for features:",
            sanitized.substring(0, 50)
          );
          return [];
        }

        const parsed = JSON.parse(sanitized);
        if (Array.isArray(parsed)) {
          // Validate that all items are strings
          return parsed.filter((item) => typeof item === "string");
        }
      }
      // Handle if features is already an array
      if (Array.isArray(features)) {
        // Ensure all items are strings
        return features.filter((item) => typeof item === "string");
      }
    } catch (error) {
      console.error("Error parsing features:", error);
      // In production, could log to monitoring service
    }
    // Default fallback
    return [];
  }, []);

  // Memoized parsed packages to avoid repeated JSON parsing
  const parsedPackages = useMemo(() => {
    return packages.map((pkg) => ({
      ...pkg,
      parsedFeatures: getPackageFeatures(pkg.features),
      parsedModulesCount: getModulesCount(pkg.modules),
    }));
  }, [packages, getPackageFeatures, getModulesCount]);

  // Memoized learning path packages: first package of each level, ordered by level hierarchy
  const learningPathPackages = useMemo(() => {
    // Define level order
    const levelOrder: PackageLevel[] = [
      "TRIAL",
      "BEGINNER",
      "INTERMEDIATE",
      "ADVANCED",
    ];

    // Group packages by level and get the first (lowest position) of each level
    const packagesByLevel = new Map<PackageLevel, OnlineClassPackageData>();

    packages.forEach((pkg) => {
      const existingPkg = packagesByLevel.get(pkg.level);
      // If no package for this level yet, or this package has lower position, use it
      if (!existingPkg || pkg.position < existingPkg.position) {
        packagesByLevel.set(pkg.level, pkg);
      }
    });

    // Sort by level order and limit to 4
    return levelOrder
      .map((level) => packagesByLevel.get(level))
      .filter((pkg): pkg is OnlineClassPackageData => pkg !== undefined)
      .slice(0, 4);
  }, [packages]);

  useEffect(() => {
    setIsVisible(true);
    fetchHeroData();
    fetchPackages();
    fetchTestimonials();
    loadMidtransScript();
  }, []);

  // Load Midtrans Snap script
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
          title: "⚠️ Error",
          description: "Payment gateway gagal dimuat. Silakan refresh halaman.",
        });
      };

      document.body.appendChild(script);
    } catch (error) {
      console.error("Error loading Midtrans config:", error);
      toast({
        title: "⚠️ Error",
        description: "Gagal memuat konfigurasi pembayaran.",
      });
    }
  };

  // Fetch hero data from API
  const fetchHeroData = async () => {
    try {
      setIsLoadingHero(true);
      const data = await getOnlineClassHero();
      setHeroData(data);
    } catch (error) {
      console.error("Failed to fetch hero data:", error);
      // Use fallback data or show error
      toast({
        title: "⚠️ Koneksi Bermasalah",
        description:
          "Tidak dapat memuat data terbaru. Jangan khawatir, kami menggunakan data cadangan untuk sementara.",
      });
    } finally {
      setIsLoadingHero(false);
    }
  };

  // Fetch packages from API with rate limiting
  const fetchPackages = async () => {
    // Rate limiting check
    const now = Date.now();
    if (now - lastFetchTime < FETCH_COOLDOWN) {
      toast({
        title: "⏳ Tunggu Sebentar",
        description: "Mohon tunggu beberapa detik sebelum memuat ulang data.",
      });
      return;
    }

    try {
      setIsLoadingPackages(true);
      setLastFetchTime(now);

      const data = await getAllPackages({ isActive: true });
      // Sort by position
      const sortedData = data.sort((a, b) => a.position - b.position);
      setPackages(sortedData);

      // Set first package as selected if available
      if (sortedData.length > 0) {
        setSelectedPackage(sortedData[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch packages:", error);
      toast({
        title: "😔 Ups, Ada Kendala",
        description:
          "Gagal memuat paket kursus. Silakan refresh halaman atau coba lagi dalam beberapa saat.",
      });
    } finally {
      setIsLoadingPackages(false);
    }
  };

  // Fetch testimonials/reviews from API
  const fetchTestimonials = async () => {
    try {
      setIsLoadingTestimonials(true);
      const { reviewAPI } = await import("@/lib/api/review");
      const reviews = await reviewAPI.getLatestReviews(6); // Get latest 6 reviews
      setLiveTestimonials(reviews);
    } catch (error) {
      console.error("Failed to fetch testimonials:", error);
      // Silent fail - use static testimonials as fallback
    } finally {
      setIsLoadingTestimonials(false);
    }
  };

  // Helper function to convert API data to display format
  const getPackageDisplayLevel = (level: PackageLevel): string => {
    const levelMap: Record<PackageLevel, string> = {
      TRIAL: "Trial",
      BEGINNER: "Beginner",
      INTERMEDIATE: "Intermediate",
      ADVANCED: "Advanced",
    };
    return levelMap[level] || "Trial";
  };

  const isPackageTrial = (level: PackageLevel): boolean => {
    return level === "TRIAL";
  };

  const isPackagePopular = (level: PackageLevel): boolean => {
    // Beginner is typically the most popular
    return level === "BEGINNER";
  };

  const formatPrice = (price: number): string => {
    if (price === 0) return "GRATIS";
    return `Rp ${price.toLocaleString("id-ID")}`;
  };

  const getPackageDuration = (level: PackageLevel): string => {
    const durationMap: Record<PackageLevel, string> = {
      TRIAL: "1 minggu",
      BEGINNER: "4 minggu",
      INTERMEDIATE: "6 minggu",
      ADVANCED: "8 minggu",
    };
    return durationMap[level] || "Lifetime";
  };

  const getPackageSessions = (modules: any): number => {
    // Return actual module count without fallback
    return getModulesCount(modules);
  };

  // Compute dynamic curved paths between learning path step icons (desktop only)
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let rafId: number | null = null;

    const levelColor = (level: string) => {
      switch (level) {
        case "Trial":
          return "#4b5563"; // gray-600
        case "Beginner":
          return "#3b82f6"; // blue-500
        case "Intermediate":
          return "#8b5cf6"; // purple-500
        case "Advanced":
          return "#f59e0b"; // amber-500
        default:
          return "#6366f1";
      }
    };

    const computePaths = () => {
      if (!pathContainerRef.current) return;
      const containerRect = pathContainerRef.current.getBoundingClientRect();
      const nodes = iconRefs.current.filter(Boolean);
      if (nodes.length < 2) {
        setConnectionPaths([]);
        return;
      }
      // Limit to first 4 packages only
      const maxNodes = Math.min(4, nodes.length);
      const newPaths: { d: string; startColor: string; endColor: string }[] =
        [];
      for (let i = 0; i < maxNodes - 1; i++) {
        const startRect = nodes[i].getBoundingClientRect();
        const endRect = nodes[i + 1].getBoundingClientRect();
        const sx = startRect.left + startRect.width / 2 - containerRect.left;
        const sy = startRect.top + startRect.height / 2 - containerRect.top;
        const ex = endRect.left + endRect.width / 2 - containerRect.left;
        const ey = endRect.top + endRect.height / 2 - containerRect.top;
        // Control points: smooth S curve
        const midX = (sx + ex) / 2;
        const verticalOffset = Math.max(
          40,
          Math.min(140, Math.abs(ey - sy) * 0.55)
        );
        const cp1x = midX;
        const cp2x = midX;
        const cp1y = sy < ey ? sy + verticalOffset : sy - verticalOffset;
        const cp2y = sy < ey ? ey - verticalOffset : ey + verticalOffset;
        const d = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${ex} ${ey}`;
        const startColor = levelColor(
          learningPathPackages[i]?.level || "Trial"
        );
        const endColor = levelColor(
          learningPathPackages[i + 1]?.level || "Trial"
        );
        newPaths.push({ d, startColor, endColor });
      }
      setConnectionPaths(newPaths);
    };

    const scheduleCompute = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computePaths);
    };

    // Debounced version for scroll/resize to reduce computation
    let debounceTimer: NodeJS.Timeout | null = null;
    const debouncedCompute = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(scheduleCompute, 100); // 100ms debounce
    };

    // Initial compute after short delay (layout / font / image settle)
    const timeout = setTimeout(scheduleCompute, 250);
    window.addEventListener("resize", debouncedCompute);
    window.addEventListener("scroll", debouncedCompute, { passive: true });

    if (typeof ResizeObserver !== "undefined" && pathContainerRef.current) {
      resizeObserver = new ResizeObserver(debouncedCompute);
      resizeObserver.observe(pathContainerRef.current);
    }

    // Recompute after images load (in case mentor/package images shift layout)
    const images = Array.from(document.images).filter((img) => !img.complete);
    images.forEach((img) => img.addEventListener("load", scheduleCompute));

    return () => {
      clearTimeout(timeout);
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener("resize", debouncedCompute);
      window.removeEventListener("scroll", debouncedCompute);
      images.forEach((img) => img.removeEventListener("load", scheduleCompute));
      if (resizeObserver) resizeObserver.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [learningPathPackages]); // Use learningPathPackages as dependency

  // Scroll-based progressive draw animation for connection lines
  useEffect(() => {
    if (connectionPaths.length === 0) return;

    let rAF: number | null = null;
    const schedule = () => {
      if (rAF != null) return; // already scheduled
      rAF = requestAnimationFrame(() => {
        rAF = null;
        // Sequential draw: next path waits until previous is fully drawn
        let previousComplete = true;
        pathRefs.current.forEach((path) => {
          if (!path) return;
          const length = path.getTotalLength();
          if (!path.dataset.dashInit) {
            path.style.strokeDasharray = `${length}`;
            path.dataset.dashInit = "1";
            path.style.transition = "stroke-dashoffset 0.15s linear";
            path.style.opacity = "0";
          }
          if (!previousComplete) {
            // Keep hidden until prior is complete
            path.style.strokeDashoffset = `${length}`;
            path.style.opacity = "0";
            return;
          }
          const rect = path.getBoundingClientRect();
          const vh = window.innerHeight;
          const start = vh * 0.1;
          const end = vh * 0.9;
          const pos = rect.top;
          const raw = (end - pos) / (end - start);
          const progress = Math.min(1, Math.max(0, raw));
          const offset = length * (1 - progress);
          path.style.strokeDashoffset = `${offset}`;
          if (progress > 0) path.style.opacity = "1";
          else path.style.opacity = "0";
          if (progress < 1) previousComplete = false; // block following paths
        });
      });
    };

    // Initialize
    pathRefs.current.forEach((p) => {
      if (!p) return;
      const length = p.getTotalLength();
      p.style.strokeDasharray = `${length}`;
      p.style.strokeDashoffset = `${length}`;
      p.style.opacity = "0";
    });
    schedule();

    const onScroll = () => schedule();
    const onResize = () => schedule();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rAF) cancelAnimationFrame(rAF);
    };
  }, [connectionPaths]);

  // Helper color resolver (shared)
  const levelColor = (level: string) => {
    switch (level) {
      case "Trial":
        return "#4b5563"; // gray-600
      case "Beginner":
        return "#3b82f6"; // blue-500
      case "Intermediate":
        return "#8b5cf6"; // purple-500
      case "Advanced":
        return "#f59e0b"; // amber-500
      default:
        return "#6366f1";
    }
  };

  // Compute dynamic curved paths for MOBILE timeline
  useEffect(() => {
    // Only run on mobile viewport (<1024px)
    const isDesktop = () => window.matchMedia("(min-width:1024px)").matches;
    if (isDesktop()) return; // skip when desktop timeline active

    let resizeObserver: ResizeObserver | null = null;
    let rafId: number | null = null;

    const computeMobilePaths = () => {
      if (!mobileTimelineRef.current) return;
      const containerRect = mobileTimelineRef.current.getBoundingClientRect();
      const nodes = mobileIconRefs.current.filter(Boolean);
      if (nodes.length < 2) {
        setMobileConnectionPaths([]);
        return;
      }
      // Limit to first 4 packages only
      const maxNodes = Math.min(4, nodes.length);
      const paths: { d: string; startColor: string; endColor: string }[] = [];
      for (let i = 0; i < maxNodes - 1; i++) {
        const startRect = nodes[i].getBoundingClientRect();
        const endRect = nodes[i + 1].getBoundingClientRect();
        const sx = startRect.left + startRect.width / 2 - containerRect.left;
        const sy = startRect.top + startRect.height / 2 - containerRect.top;
        const ex = endRect.left + endRect.width / 2 - containerRect.left;
        const ey = endRect.top + endRect.height / 2 - containerRect.top;
        const dy = ey - sy;
        // Reverse curve direction so it arcs toward the side of the next card
        const lateralOffset =
          (i % 2 === 0 ? 1 : -1) * Math.min(80, Math.max(40, dy * 0.3));
        // Create gentle S curve shifting left/right alternating
        const cp1x = sx + lateralOffset;
        const cp2x = ex - lateralOffset;
        const cp1y = sy + dy * 0.35;
        const cp2y = sy + dy * 0.65;
        const d = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${ex} ${ey}`;
        const startColor = levelColor(
          learningPathPackages[i]?.level || "Trial"
        );
        const endColor = levelColor(
          learningPathPackages[i + 1]?.level || "Trial"
        );
        paths.push({ d, startColor, endColor });
      }
      setMobileConnectionPaths(paths);
    };

    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computeMobilePaths);
    };

    // Debounced version for scroll/resize
    let debounceTimer: NodeJS.Timeout | null = null;
    const debouncedSchedule = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(schedule, 100); // 100ms debounce
    };

    schedule();
    window.addEventListener("resize", debouncedSchedule);
    window.addEventListener("scroll", debouncedSchedule, { passive: true });
    if (typeof ResizeObserver !== "undefined" && mobileTimelineRef.current) {
      resizeObserver = new ResizeObserver(debouncedSchedule);
      resizeObserver.observe(mobileTimelineRef.current);
    }

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener("resize", debouncedSchedule);
      window.removeEventListener("scroll", debouncedSchedule);
      if (resizeObserver) resizeObserver.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [learningPathPackages]); // Use learningPathPackages as dependency

  // Scroll draw animation for mobile paths
  useEffect(() => {
    if (mobileConnectionPaths.length === 0) return;
    let raf: number | null = null;
    const draw = () => {
      if (raf != null) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        let previousComplete = true;
        mobilePathRefs.current.forEach((p) => {
          if (!p) return;
          const length = p.getTotalLength();
          if (!p.dataset.dashInit) {
            p.style.strokeDasharray = `${length}`;
            p.dataset.dashInit = "1";
            p.style.transition = "stroke-dashoffset 0.15s linear";
            p.style.opacity = "0";
          }
          if (!previousComplete) {
            p.style.strokeDashoffset = `${length}`;
            p.style.opacity = "0";
            return;
          }
          const rect = p.getBoundingClientRect();
          const vh = window.innerHeight;
          const start = vh * 0.05;
          const end = vh * 0.85;
          const pos = rect.top;
          const raw = (end - pos) / (end - start);
          const progress = Math.min(1, Math.max(0, raw));
          const offset = length * (1 - progress);
          p.style.strokeDashoffset = `${offset}`;
          if (progress > 0) p.style.opacity = "1";
          else p.style.opacity = "0";
          if (progress < 1) previousComplete = false;
        });
      });
    };
    // init
    mobilePathRefs.current.forEach((p) => {
      if (!p) return;
      const length = p.getTotalLength();
      p.style.strokeDasharray = `${length}`;
      p.style.strokeDashoffset = `${length}`;
      p.style.opacity = "0";
    });
    draw();
    const onScroll = () => draw();
    const onResize = () => draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [mobileConnectionPaths]);

  const openPurchaseModal = (packageId: string) => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      toast({
        title: "🔐 Login Diperlukan",
        description:
          "Yuk login dulu untuk melanjutkan pendaftaran kelas! Kamu hanya perlu beberapa detik untuk memulai perjalanan belajarmu.",
      });
      // Add small delay before redirect for better UX
      setTimeout(() => {
        router.push("/auth/login");
      }, 500);
      return;
    }

    const pkg = packages.find((p) => p.id === packageId) || null;
    if (!pkg) return;
    setSelectedPurchasePkg(pkg);
    setShowPurchaseModal(true);
  };

  const handleConfirmEnrollment = async () => {
    if (!selectedPurchasePkg) return;

    setIsEnrolling(true);

    try {
      // Call create enrollment API
      const result = await createEnrollment(selectedPurchasePkg.id);

      setIsEnrolling(false);

      // TRIAL PACKAGE - Free enrollment
      if (result.isFree) {
        toast({
          title: "🎉 Selamat! Kelas Trial Berhasil Diaktifkan",
          description:
            "Yuk mulai belajar! Kamu akan dialihkan ke dashboard untuk mengakses materi intro dan video pembelajaran.",
        });
        setShowPurchaseModal(false);

        setTimeout(() => {
          router.push("/account/online-class");
        }, 800);
        return;
      }

      // PAID PACKAGE - Open Midtrans payment
      if (result.snapToken) {
        setShowPurchaseModal(false);

        // Store transaction ID for status page
        const transactionId = result.transaction?.id;

        // Check if Midtrans Snap is loaded
        if (!window.snap) {
          toast({
            title: "⚠️ Error",
            description:
              "Payment gateway belum siap. Silakan refresh halaman dan coba lagi.",
          });
          return;
        }

        // Open Midtrans Snap payment modal
        window.snap.pay(result.snapToken, {
          onSuccess: (result) => {
            console.log("Payment success:", result);
            // Redirect to payment status page
            router.push(
              `/online-class/payment-status?transaction_id=${transactionId}&order_id=${result.order_id}`
            );
          },
          onPending: (result) => {
            console.log("Payment pending:", result);
            // Redirect to payment status page
            router.push(
              `/online-class/payment-status?transaction_id=${transactionId}&order_id=${result.order_id}`
            );
          },
          onError: (result) => {
            console.error("Payment error:", result);
            toast({
              title: "❌ Pembayaran Gagal",
              description:
                "Terjadi kesalahan saat memproses pembayaran. Cek halaman transaksi untuk mencoba lagi.",
            });
            // Redirect to transactions page
            setTimeout(() => {
              router.push("/account/transactions");
            }, 2000);
          },
          onClose: () => {
            console.log("Payment modal closed");
            toast({
              title: "ℹ️ Pembayaran Dibatalkan",
              description:
                "Kamu menutup halaman pembayaran. Transaksi masih tersimpan dan bisa dilanjutkan dari halaman transaksi.",
            });
            // Redirect to transactions page
            setTimeout(() => {
              router.push("/account/transactions");
            }, 1500);
          },
        });
      }
    } catch (error: any) {
      setIsEnrolling(false);
      console.error("Error creating enrollment:", error);

      const errorMessage =
        error?.message ||
        error?.response?.data?.message ||
        "Gagal mendaftar kelas";

      toast({
        title: "❌ Gagal Mendaftar",
        description: errorMessage,
      });
    }
  };

  // Removed unused handleInputChange function

  // Convert YouTube/Vimeo URL to embed URL
  const getEmbedUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;

    // YouTube formats:
    // - https://www.youtube.com/watch?v=VIDEO_ID
    // - https://youtu.be/VIDEO_ID
    const youtubeMatch = url.match(
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/
    );
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1&rel=0`;
    }

    // Vimeo formats:
    // - https://vimeo.com/VIDEO_ID
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
    }

    // If already embed URL or unknown format, return as is
    return url;
  };

  const handlePlayVideo = () => {
    if (heroData?.videoUrl) {
      setShowVideoModal(true);
    }
  };

  // SEO Schema for online courses
  const onlineClassSchema = {
    "@context": "https://schema.org",
    "@graph": [
      generateEducationalOrganizationSchema(),
      {
        "@type": "Course",
        name: "Public Speaking & MC Professional Training",
        description:
          "Pelatihan online public speaking dan MC profesional dari UKKPK UNP dengan sertifikat resmi",
        provider: {
          "@type": "EducationalOrganization",
          name: "HostPro Academy - UKKPK UNP",
          url: "https://hostpro.vercel.app",
        },
        offers: [
          {
            "@type": "Offer",
            name: "Trial Package",
            price: "0",
            priceCurrency: "IDR",
            description: "Akses gratis selama 7 hari",
          },
          {
            "@type": "Offer",
            name: "Basic Package",
            price: "299000",
            priceCurrency: "IDR",
            description: "Kursus Public Speaking Fundamentals",
          },
          {
            "@type": "Offer",
            name: "Professional Package",
            price: "799000",
            priceCurrency: "IDR",
            description: "Program intensif Professional Speaker Mastery",
          },
        ],
        courseMode: "online",
        inLanguage: "id",
        educationalLevel: "beginner to advanced",
        teaches: [
          "Public Speaking",
          "Master of Ceremony",
          "Communication Skills",
          "Presentation Skills",
          "Event Hosting",
        ],
      },
      {
        "@type": "WebPage",
        "@id": "https://hostpro.vercel.app/online-class#webpage",
        url: "https://hostpro.vercel.app/online-class",
        name: "Kelas Online Public Speaking & MC - HostPro Academy",
        description:
          "Kursus online public speaking dan MC profesional dari UNP dengan sertifikat resmi. Belajar dari mentor berpengalaman, materi berkualitas, harga terjangkau.",
      },
    ],
  };

  return (
    <>
      <DynamicSEO
        title="Kelas Online Public Speaking & MC Profesional - Sertifikat UNP | HostPro Academy"
        description="🎓 Kursus online public speaking & MC profesional dari UKKPK UNP dengan sertifikat resmi. Mentor berpengalaman, materi berkualitas, trial gratis 7 hari. Mulai dari 299rb, belajar jadi MC & speaker handal!"
        keywords={[
          "kursus public speaking online padang",
          "pelatihan mc online unp",
          "kelas public speaking sumbar",
          "training mc profesional online",
          "kursus communication skills padang",
          "belajar jadi mc online",
          "public speaking course indonesia",
          "mc training certification",
          "kelas hosting profesional",
          "presentation skills online course",
        ]}
        canonicalUrl="https://hostpro.vercel.app/online-class"
        ogType="website"
        jsonLd={onlineClassSchema}
      />

      <Header />
      <main className="pt-20">
        {/* Hero Section */}
        <section className="py-28 bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 text-white relative overflow-hidden">
          {/* Background Elements */}
          <div className="absolute inset-0">
            <div className="absolute top-20 right-20 w-32 h-32 bg-blue-400/20 rounded-full blur-2xl animate-pulse" />
            <div
              className="absolute bottom-20 left-20 w-24 h-24 bg-purple-400/20 rounded-full blur-2xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />
            <div
              className="absolute top-1/2 right-1/3 w-16 h-16 bg-pink-400/20 rounded-full blur-xl animate-pulse"
              style={{ animationDelay: "2s" }}
            />
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Left Content */}
              <div
                className={`text-center lg:text-left transform transition-all duration-1000 ${
                  isVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-10 opacity-0"
                }`}
              >
                <Badge className="mb-4 bg-white/20 text-white border-white/30 text-xs">
                  <GraduationCap className="w-3 h-3 mr-1" />
                  {isLoadingHero
                    ? "Loading..."
                    : heroData?.badgeText || "Online Learning Platform"}
                </Badge>

                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4 leading-tight">
                  {isLoadingHero ? (
                    <span className="animate-pulse">Memuat...</span>
                  ) : (
                    <>
                      {heroData?.title || "Kelas Public Speaking"}
                      <span className="block text-gradient bg-gradient-to-r from-blue-400 to-pink-400 bg-clip-text text-transparent">
                        {heroData?.subtitle || "Online Terbaik"}
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-lg text-blue-100 mb-6 leading-relaxed">
                  {isLoadingHero ? (
                    <span className="animate-pulse">Memuat deskripsi...</span>
                  ) : (
                    <>
                      {heroData?.description ||
                        "Tingkatkan kemampuan berbicara di depan umum dengan program pembelajaran terstruktur dari mentor berpengalaman UKKPK UNP."}
                      <span className="block mt-2 text-yellow-300 font-semibold">
                        ✨ Mulai dengan TRIAL GRATIS!
                      </span>
                    </>
                  )}
                </p>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="text-center p-2 bg-white/10 backdrop-blur-md rounded-lg">
                    <div className="text-lg font-bold text-white">
                      {isLoadingHero ? "..." : heroData?.statAlumni || "2.5K+"}
                    </div>
                    <div className="text-xs text-blue-200">Alumni</div>
                  </div>
                  <div className="text-center p-2 bg-white/10 backdrop-blur-md rounded-lg">
                    <div className="text-lg font-bold text-white">
                      {isLoadingHero ? "..." : heroData?.statRating || "4.9/5"}
                    </div>
                    <div className="text-xs text-blue-200">Rating</div>
                  </div>
                  <div className="text-center p-2 bg-white/10 backdrop-blur-md rounded-lg">
                    <div className="text-lg font-bold text-white">
                      {isLoadingHero
                        ? "..."
                        : heroData?.statSuccessRate || "95%"}
                    </div>
                    <div className="text-xs text-blue-200">Success Rate</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                  <Button
                    size="default"
                    className="bg-white text-blue-900 hover:bg-blue-50 transition-all duration-300 transform hover:scale-105 px-6 py-2 text-sm font-semibold"
                    onClick={() => openPurchaseModal("trial")}
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Coba GRATIS Sekarang
                  </Button>
                  <Button
                    size="default"
                    className="relative px-6 py-2 text-sm font-semibold bg-white/10 backdrop-blur-sm border border-white/50 text-white hover:bg-white hover:text-blue-900 hover:shadow-lg shadow-white/10 ring-1 ring-white/30 transition-all duration-300 transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white/80"
                    onClick={() =>
                      document
                        .getElementById("packages-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Lihat Semua Paket
                    <span className="absolute inset-0 rounded-md pointer-events-none bg-gradient-to-r from-white/0 via-white/10 to-white/0 opacity-0 hover:opacity-100 transition-opacity" />
                  </Button>
                </div>
              </div>

              {/* Right Content - Feature Preview */}
              <div
                className={`relative transform transition-all duration-1200 delay-300 ${
                  isVisible
                    ? "translate-x-0 opacity-100"
                    : "translate-x-10 opacity-0"
                }`}
              >
                <div className="relative">
                  {isLoadingHero ? (
                    <div className="w-full h-80 rounded-2xl shadow-2xl bg-gray-300 animate-pulse flex items-center justify-center">
                      <span className="text-gray-500">Memuat gambar...</span>
                    </div>
                  ) : (
                    <>
                      <img
                        src={
                          heroData?.thumbnailUrl ||
                          "https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=600&h=400&fit=crop"
                        }
                        alt="Online Learning"
                        className="w-full h-80 object-cover rounded-2xl shadow-2xl"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent rounded-2xl" />

                      {/* Play Button Overlay - only show if videoUrl exists */}
                      {heroData?.videoUrl && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <button
                            onClick={handlePlayVideo}
                            className="w-20 h-20 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform duration-300 group focus:outline-none focus:ring-4 focus:ring-white/50"
                            aria-label="Play video"
                          >
                            <Play className="w-8 h-8 text-blue-600 ml-1 group-hover:scale-110 transition-transform duration-300" />
                          </button>
                        </div>
                      )}

                      {/* Floating Elements */}
                      <div className="absolute -top-4 -right-4 bg-white rounded-xl p-3 shadow-lg transform rotate-12 hover:rotate-0 transition-transform duration-300">
                        <div className="flex items-center space-x-2">
                          <Sparkles className="w-6 h-6 text-yellow-500" />
                          <div className="text-sm">
                            <div className="font-bold text-gray-900">
                              {heroData?.floatingBadge1Text || "FREE"}
                            </div>
                            <div className="text-gray-600">
                              {heroData?.floatingBadge1Subtext || "Trial"}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="absolute -bottom-4 -left-4 bg-white rounded-xl p-3 shadow-lg transform -rotate-12 hover:rotate-0 transition-transform duration-300">
                        <div className="flex items-center space-x-2">
                          <Users className="w-6 h-6 text-blue-500" />
                          <div className="text-sm">
                            <div className="font-bold text-gray-900">
                              {heroData?.floatingBadge2Text || "2.5K+"}
                            </div>
                            <div className="text-gray-600">
                              {heroData?.floatingBadge2Subtext || "Students"}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Learning Features */}
        <section className="py-0 bg-white relative">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Main Card Container */}
            <Card className="border-0 shadow-2xl bg-white rounded-3xl overflow-hidden transform -translate-y-20 relative z-10">
              <CardContent className="p-6 md:p-12">
                <div className="text-center mb-8 md:mb-12">
                  <Badge className="mb-3 md:mb-4 bg-blue-100 text-blue-700 border-blue-200 text-xs">
                    <Award className="w-3 h-3 mr-1" />
                    Keunggulan Platform
                  </Badge>
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 md:mb-4">
                    Mengapa Pilih Kelas Online Kami?
                  </h2>
                  <p className="text-lg md:text-xl text-gray-600 max-w-2xl mx-auto">
                    Metode pembelajaran modern dengan hasil yang terbukti dan
                    teknologi terdepan
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                  {learningFeatures.map((feature, index) => {
                    const IconComponent = feature.icon;
                    return (
                      <div
                        key={index}
                        className="text-center p-3 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-gray-50 to-blue-50 hover:from-blue-50 hover:to-purple-50 transition-all duration-300 transform hover:scale-105 group border border-gray-100 hover:border-blue-200"
                        style={{ animationDelay: `${index * 150}ms` }}
                      >
                        <div className="w-10 h-10 md:w-14 md:h-14 gradient-primary rounded-xl md:rounded-2xl flex items-center justify-center mx-auto mb-2 md:mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                          <IconComponent className="w-5 h-5 md:w-7 md:h-7 text-white" />
                        </div>
                        <h3 className="text-sm md:text-lg font-bold text-gray-900 mb-1 md:mb-3 group-hover:text-blue-600 transition-colors duration-300">
                          {feature.title}
                        </h3>
                        <p className="text-gray-600 text-xs md:text-sm leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom CTA Section */}
                <div className="text-center mt-12 pt-8 border-t border-gray-100">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">
                    Siap Memulai Perjalanan Pembelajaran Anda?
                  </h3>
                  <Button
                    size="lg"
                    className="gradient-primary hover:opacity-90 transition-all duration-300 transform hover:scale-105"
                    onClick={() =>
                      document
                        .getElementById("packages-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    <GraduationCap className="w-5 h-5 mr-2" />
                    Lihat Paket Kelas
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Course Packages */}
        <section
          id="packages-section"
          className="pt-8 pb-20 bg-gradient-to-br from-gray-50 to-blue-50"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <Badge className="mb-4 bg-purple-100 text-purple-700">
                <BookOpen className="w-3 h-3 mr-1" />
                Paket Pembelajaran
              </Badge>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Pilih Paket yang Sesuai dengan
                <span className="block text-gradient">Level Anda</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Mulai dengan{" "}
                <span className="font-semibold text-blue-600">
                  trial gratis
                </span>{" "}
                atau langsung pilih program lengkap. Dari pemula hingga
                profesional, kami memiliki program yang dirancang khusus untuk
                setiap tahap perjalanan pembelajaran Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-8 mb-16 items-stretch">
              {isLoadingPackages ? (
                // Loading skeleton
                <div className="col-span-full flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
              ) : packages.length === 0 ? (
                // Empty state
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-500">Belum ada paket tersedia</p>
                </div>
              ) : (
                packages.map((pkg, index) => {
                  // Define theme colors based on package level
                  const getThemeClasses = (level: PackageLevel) => {
                    switch (level) {
                      case "TRIAL":
                        return {
                          cardBg: "bg-white",
                          cardRing: "ring-1 ring-gray-200",
                          badgeBg: "bg-gray-500",
                          gradientPrimary: "bg-gray-600 hover:bg-gray-700",
                        };
                      case "BEGINNER":
                        return {
                          cardBg: "bg-gradient-to-br from-blue-50 to-blue-100",
                          cardRing: "ring-2 ring-blue-300",
                          badgeBg: "bg-blue-500",
                          gradientPrimary: "bg-blue-500 hover:bg-blue-600",
                        };
                      case "INTERMEDIATE":
                        return {
                          cardBg:
                            "bg-gradient-to-br from-purple-50 to-purple-100",
                          cardRing: "ring-2 ring-purple-300",
                          badgeBg: "bg-purple-500",
                          gradientPrimary: "bg-purple-500 hover:bg-purple-600",
                        };
                      case "ADVANCED":
                        return {
                          cardBg:
                            "bg-gradient-to-br from-yellow-50 to-amber-100",
                          cardRing: "ring-2 ring-yellow-400",
                          badgeBg: "bg-yellow-600",
                          gradientPrimary:
                            "bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700",
                        };
                      default:
                        return {
                          cardBg: "bg-white",
                          cardRing: "ring-2 ring-gray-200",
                          badgeBg: "bg-gray-500",
                          gradientPrimary: "bg-gray-500 hover:bg-gray-600",
                        };
                    }
                  };

                  const theme = getThemeClasses(pkg.level);
                  const displayLevel = getPackageDisplayLevel(pkg.level);
                  const isTrial = isPackageTrial(pkg.level);
                  const isPopular = isPackagePopular(pkg.level);
                  const duration = getPackageDuration(pkg.level);
                  const sessions = getPackageSessions(pkg.modules);

                  return (
                    <Card
                      key={pkg.id}
                      className={`relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-105 group ${theme.cardBg} ${theme.cardRing} h-full flex flex-col`}
                      style={{ animationDelay: `${index * 200}ms` }}
                    >
                      {isPopular && (
                        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                          <Badge
                            className={`${theme.badgeBg} text-white border-0 px-4 py-1`}
                          >
                            <Star className="w-3 h-3 mr-1 fill-current" />
                            Most Popular
                          </Badge>
                        </div>
                      )}

                      {isTrial && (
                        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                          <Badge className="bg-gray-500 text-white border-0 px-3 py-1">
                            <Sparkles className="w-3 h-3 mr-1 fill-current" />
                            FREE TRIAL
                          </Badge>
                        </div>
                      )}

                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={pkg.imageUrl}
                          alt={pkg.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                        {/* Level Badge */}
                        <div className="absolute top-4 left-4">
                          <Badge
                            className={`${theme.badgeBg} text-white border-0`}
                          >
                            {displayLevel}
                          </Badge>
                        </div>

                        {/* Rating */}
                        <div className="absolute top-4 right-4">
                          <div className="flex items-center space-x-1 bg-white/90 backdrop-blur-md rounded-full px-2 py-1">
                            <Star className="w-3 h-3 text-yellow-400 fill-current" />
                            <span className="text-xs font-semibold text-gray-900">
                              {pkg.rating.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        {/* Overlay Content */}
                        <div className="absolute bottom-4 left-4 right-4 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                            <div className="flex items-center space-x-4 text-sm">
                              <div className="flex items-center">
                                <Users className="w-4 h-4 mr-1" />
                                {pkg.studentsCount} students
                              </div>
                              {/* Durasi dihapus (lifetime access) */}
                            </div>
                          </div>
                        </div>
                      </div>

                      <CardContent className="p-6 flex flex-col flex-1">
                        <div className="mb-4">
                          <h3
                            className={`text-xl font-bold mb-2 transition-colors duration-300 ${
                              pkg.level === "TRIAL"
                                ? "text-gray-900 group-hover:text-gray-700"
                                : pkg.level === "BEGINNER"
                                ? "text-gray-900 group-hover:text-blue-600"
                                : pkg.level === "INTERMEDIATE"
                                ? "text-gray-900 group-hover:text-purple-600"
                                : "text-gray-900 group-hover:text-yellow-600"
                            }`}
                          >
                            {pkg.title}
                          </h3>
                          <p className="text-gray-600 text-sm mb-4">
                            {pkg.subtitle}
                          </p>
                          <p className="text-gray-700 text-sm leading-relaxed">
                            {pkg.description}
                          </p>
                        </div>

                        {/* Mentor Info */}
                        {pkg.mentorName && (
                          <div
                            className={`flex items-center space-x-3 mb-4 p-3 rounded-lg ${
                              pkg.level === "TRIAL"
                                ? "bg-gray-50"
                                : pkg.level === "BEGINNER"
                                ? "bg-blue-50"
                                : pkg.level === "INTERMEDIATE"
                                ? "bg-purple-50"
                                : "bg-yellow-50"
                            }`}
                          >
                            {pkg.mentorImageUrl && (
                              <img
                                src={pkg.mentorImageUrl}
                                alt={pkg.mentorName}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            )}
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">
                                {pkg.mentorName}
                              </p>
                              <p className="text-gray-600 text-xs">
                                Expert Mentor
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Course Stats */}
                        <div className="grid grid-cols-2 gap-4 mb-6">
                          <div
                            className={`text-center p-3 rounded-lg ${
                              pkg.level === "TRIAL"
                                ? "bg-gray-50"
                                : pkg.level === "BEGINNER"
                                ? "bg-blue-50"
                                : pkg.level === "INTERMEDIATE"
                                ? "bg-purple-50"
                                : "bg-yellow-50"
                            }`}
                          >
                            <div
                              className={`text-lg font-bold ${
                                pkg.level === "TRIAL"
                                  ? "text-gray-600"
                                  : pkg.level === "BEGINNER"
                                  ? "text-blue-600"
                                  : pkg.level === "INTERMEDIATE"
                                  ? "text-purple-600"
                                  : "text-yellow-600"
                              }`}
                            >
                              {sessions}
                            </div>
                            <div className="text-xs text-gray-600">
                              Sessions
                            </div>
                          </div>
                          <div
                            className={`text-center p-3 rounded-lg ${
                              pkg.level === "TRIAL"
                                ? "bg-gray-50"
                                : pkg.level === "BEGINNER"
                                ? "bg-blue-50"
                                : pkg.level === "INTERMEDIATE"
                                ? "bg-purple-50"
                                : "bg-yellow-50"
                            }`}
                          >
                            <div
                              className={`text-lg font-bold ${
                                pkg.level === "TRIAL"
                                  ? "text-gray-600"
                                  : pkg.level === "BEGINNER"
                                  ? "text-blue-600"
                                  : pkg.level === "INTERMEDIATE"
                                  ? "text-purple-600"
                                  : "text-yellow-600"
                              }`}
                            >
                              {pkg.studentsCount}
                            </div>
                            <div className="text-xs text-gray-600">
                              Students
                            </div>
                          </div>
                        </div>

                        <div className="text-center mb-6">
                          {pkg.discountPrice === 0 ? (
                            <div className="flex items-center justify-center space-x-2 mb-2">
                              <span className="text-3xl font-bold text-gray-600">
                                GRATIS
                              </span>
                              {pkg.originalPrice > 0 && (
                                <span className="text-lg text-gray-500 line-through">
                                  Rp {pkg.originalPrice.toLocaleString("id-ID")}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-center space-x-2 mb-2">
                              <span className="text-2xl font-bold text-gray-900">
                                Rp {pkg.discountPrice.toLocaleString("id-ID")}
                              </span>
                              {pkg.originalPrice > pkg.discountPrice && (
                                <span className="text-lg text-gray-500 line-through">
                                  Rp {pkg.originalPrice.toLocaleString("id-ID")}
                                </span>
                              )}
                            </div>
                          )}
                          <Badge
                            variant="outline"
                            className={`${
                              pkg.discountPrice === 0
                                ? "text-gray-600 border-gray-200 bg-gray-50"
                                : pkg.level === "BEGINNER"
                                ? "text-blue-600 border-blue-200 bg-blue-50"
                                : pkg.level === "INTERMEDIATE"
                                ? "text-purple-600 border-purple-200 bg-purple-50"
                                : pkg.level === "ADVANCED"
                                ? "text-yellow-600 border-yellow-200 bg-yellow-50"
                                : "text-green-600 border-green-200"
                            }`}
                          >
                            {pkg.discountPrice === 0
                              ? "100% GRATIS - No Hidden Fee"
                              : pkg.originalPrice > pkg.discountPrice
                              ? `Hemat Rp ${(
                                  pkg.originalPrice - pkg.discountPrice
                                ).toLocaleString("id-ID")}`
                              : "Akses Selamanya"}
                          </Badge>
                        </div>

                        {/* Features Preview */}
                        <div className="space-y-2 mb-6">
                          {getPackageFeatures(pkg.features)
                            .slice(0, 4)
                            .map((feature, featureIndex) => (
                              <div
                                key={featureIndex}
                                className="flex items-center space-x-2"
                              >
                                <CheckCircle
                                  className={`w-4 h-4 flex-shrink-0 ${
                                    pkg.level === "TRIAL"
                                      ? "text-gray-600"
                                      : pkg.level === "BEGINNER"
                                      ? "text-blue-600"
                                      : pkg.level === "INTERMEDIATE"
                                      ? "text-purple-600"
                                      : "text-yellow-600"
                                  }`}
                                />
                                <span className="text-sm text-gray-700">
                                  {typeof feature === "string"
                                    ? feature
                                    : JSON.stringify(feature)}
                                </span>
                              </div>
                            ))}
                          {getPackageFeatures(pkg.features).length > 4 && (
                            <p
                              className={`text-sm font-medium ${
                                pkg.level === "TRIAL"
                                  ? "text-gray-600"
                                  : pkg.level === "BEGINNER"
                                  ? "text-blue-600"
                                  : pkg.level === "INTERMEDIATE"
                                  ? "text-purple-600"
                                  : "text-yellow-600"
                              }`}
                            >
                              +{getPackageFeatures(pkg.features).length - 4}{" "}
                              fitur lainnya
                            </p>
                          )}
                        </div>

                        <Button
                          className={`mt-auto w-full ${theme.gradientPrimary} text-white transition-all duration-300 transform hover:scale-105`}
                          onClick={() => openPurchaseModal(pkg.id)}
                          disabled={isEnrolling}
                        >
                          {isEnrolling ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                              Processing...
                            </>
                          ) : (
                            <>
                              {isTrial ? (
                                <>
                                  <Sparkles className="w-4 h-4 mr-2" />
                                  Daftar GRATIS
                                </>
                              ) : (
                                <>
                                  <GraduationCap className="w-4 h-4 mr-2" />
                                  Daftar Sekarang
                                </>
                              )}
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>

            {/* Package Comparison */}
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-gray-900 text-center">
                  Perbandingan Paket Lengkap
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs
                  value={selectedPackage}
                  onValueChange={setSelectedPackage}
                >
                  <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-2 md:gap-1 mb-8 h-auto p-1">
                    {packages.map((pkg) => {
                      const getTabTheme = (level: PackageLevel) => {
                        switch (level) {
                          case "TRIAL":
                            return "data-[state=active]:bg-gray-600 data-[state=active]:text-white";
                          case "BEGINNER":
                            return "data-[state=active]:bg-blue-500 data-[state=active]:text-white";
                          case "INTERMEDIATE":
                            return "data-[state=active]:bg-purple-500 data-[state=active]:text-white";
                          case "ADVANCED":
                            return "data-[state=active]:bg-yellow-600 data-[state=active]:text-white";
                          default:
                            return "data-[state=active]:gradient-primary data-[state=active]:text-white";
                        }
                      };

                      return (
                        <TabsTrigger
                          key={pkg.id}
                          value={pkg.id}
                          className={`${getTabTheme(
                            pkg.level
                          )} text-xs md:text-sm px-2 md:px-4 py-2 md:py-2.5 whitespace-nowrap`}
                        >
                          {getPackageDisplayLevel(pkg.level)}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>

                  {packages.map((pkg) => {
                    const displayLevel = getPackageDisplayLevel(pkg.level);
                    const sessions = getPackageSessions(pkg.modules);
                    const isTrial = isPackageTrial(pkg.level);
                    const isPopular = isPackagePopular(pkg.level);

                    return (
                      <TabsContent
                        key={pkg.id}
                        value={pkg.id}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Package Details */}
                          <div className="space-y-6">
                            <div>
                              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                                {pkg.title}
                              </h3>
                              {isTrial && (
                                <Badge className="mb-3 bg-gray-500 text-white">
                                  <Sparkles className="w-3 h-3 mr-1" />
                                  Kelas Trial Gratis - Tanpa Biaya Tersembunyi
                                </Badge>
                              )}
                              {isPopular && (
                                <Badge
                                  className={`mb-3 ${
                                    pkg.level === "BEGINNER"
                                      ? "bg-blue-500"
                                      : pkg.level === "INTERMEDIATE"
                                      ? "bg-purple-500"
                                      : "bg-yellow-600"
                                  } text-white`}
                                >
                                  <Star className="w-3 h-3 mr-1 fill-current" />
                                  Most Popular
                                </Badge>
                              )}
                              <p className="text-gray-600 mb-4">
                                {pkg.description}
                              </p>

                              <div className="flex items-center space-x-4 mb-4">
                                {/* Durasi dihapus (lifetime access) */}
                                <div className="flex items-center space-x-1">
                                  <BookOpen className="w-4 h-4 text-gray-500" />
                                  <span className="text-sm text-gray-600">
                                    {getModulesCount(pkg.modules)} modul
                                  </span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <Users className="w-4 h-4 text-gray-500" />
                                  <span className="text-sm text-gray-600">
                                    {pkg.studentsCount} alumni
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Features List */}
                            <div>
                              <h4 className="font-semibold text-gray-900 mb-3">
                                Yang Akan Anda Dapatkan:
                              </h4>
                              <div className="grid grid-cols-1 gap-2">
                                {getPackageFeatures(pkg.features).map(
                                  (feature, featureIndex) => (
                                    <div
                                      key={featureIndex}
                                      className="flex items-center space-x-3"
                                    >
                                      <CheckCircle
                                        className={`w-5 h-5 flex-shrink-0 ${
                                          pkg.level === "TRIAL"
                                            ? "text-gray-600"
                                            : pkg.level === "BEGINNER"
                                            ? "text-blue-600"
                                            : pkg.level === "INTERMEDIATE"
                                            ? "text-purple-600"
                                            : "text-yellow-600"
                                        }`}
                                      />
                                      <span className="text-gray-700">
                                        {typeof feature === "string"
                                          ? feature
                                          : JSON.stringify(feature)}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>

                            {/* Mentor Profile - if mentor info available */}
                            {pkg.mentorName && (
                              <div
                                className={`rounded-xl p-6 ${
                                  pkg.level === "TRIAL"
                                    ? "bg-gradient-to-br from-gray-50 to-gray-100"
                                    : pkg.level === "BEGINNER"
                                    ? "bg-gradient-to-br from-blue-50 to-blue-100"
                                    : pkg.level === "INTERMEDIATE"
                                    ? "bg-gradient-to-br from-purple-50 to-purple-100"
                                    : "bg-gradient-to-br from-yellow-50 to-yellow-100"
                                }`}
                              >
                                <h4 className="font-semibold text-gray-900 mb-3">
                                  Mentor Anda:
                                </h4>
                                <div className="flex items-center space-x-4">
                                  {pkg.mentorImageUrl && (
                                    <img
                                      src={pkg.mentorImageUrl}
                                      alt={pkg.mentorName}
                                      className="w-16 h-16 rounded-full object-cover"
                                    />
                                  )}
                                  <div>
                                    <h5 className="font-bold text-gray-900">
                                      {pkg.mentorName}
                                    </h5>
                                    <p className="text-sm text-gray-600">
                                      Expert Public Speaking Mentor
                                    </p>
                                    <div className="flex items-center space-x-1 mt-1">
                                      {[...Array(5)].map((_, i) => (
                                        <Star
                                          key={i}
                                          className="w-3 h-3 text-yellow-400 fill-current"
                                        />
                                      ))}
                                      <span className="text-xs text-gray-500 ml-1">
                                        ({pkg.rating.toFixed(1)}/5.0)
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </TabsContent>
                    );
                  })}
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-16 bg-gradient-to-br from-blue-50 to-purple-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Apa Kata Alumni Kami?
              </h2>
              <p className="text-xl text-gray-600">
                Testimoni nyata dari para alumni yang telah merasakan manfaatnya
              </p>
            </div>

            {isLoadingTestimonials ? (
              // Loading state
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : liveTestimonials.length === 0 ? (
              // Empty state - no reviews yet
              <div className="text-center py-12">
                <div className="max-w-md mx-auto">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    Belum Ada Review
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Jadilah yang pertama memberikan review setelah mengikuti
                    kelas kami!
                  </p>
                  <Button
                    onClick={() =>
                      document
                        .getElementById("packages-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="gradient-primary"
                  >
                    Lihat Paket Kelas
                  </Button>
                </div>
              </div>
            ) : (
              // Display live reviews
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {liveTestimonials.map((testimonial: any, index: number) => {
                  const displayName = testimonial.userName;
                  const displayRole = testimonial.userRole || "Student";
                  const displayCompany = testimonial.userCompany;
                  const displayImage = testimonial.userAvatar;
                  const displayRating = testimonial.rating;
                  const displayText = testimonial.comment;
                  const displayCourse = testimonial.packageTitle;

                  return (
                    <Card
                      key={testimonial.id}
                      className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group"
                      style={{ animationDelay: `${index * 200}ms` }}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center space-x-4 mb-4">
                          {displayImage ? (
                            <img
                              src={displayImage}
                              alt={displayName}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                              {displayName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <h4 className="font-bold text-gray-900">
                              {displayName}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {displayRole}
                            </p>
                            {displayCompany && (
                              <p className="text-xs text-blue-600">
                                {displayCompany}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-1 mb-3">
                          {[...Array(displayRating)].map((_, i) => (
                            <Star
                              key={i}
                              className="w-4 h-4 text-yellow-400 fill-current"
                            />
                          ))}
                        </div>

                        <p className="text-gray-700 text-sm leading-relaxed mb-3">
                          "{displayText}"
                        </p>

                        <div className="flex items-center justify-between">
                          <Badge
                            variant="outline"
                            className="text-blue-600 border-blue-200"
                          >
                            {displayCourse}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-green-600 border-green-200 text-xs"
                          >
                            ✓ Verified
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Learning Path */}
        <section className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Learning Path Anda
              </h2>
              <p className="text-xl text-gray-600">
                Jalur pembelajaran terstruktur mulai dari trial gratis hingga
                menjadi speaker profesional
              </p>
            </div>

            {/* Mobile Timeline (alternating) with curved connectors */}
            <div className="lg:hidden relative mb-12" ref={mobileTimelineRef}>
              {/* Central vertical line removed per request */}
              {/* Curved connectors */}
              <svg
                className="absolute inset-0 pointer-events-none"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  {mobileConnectionPaths.map((p, i) => (
                    <linearGradient
                      id={`mlp-grad-${i}`}
                      key={`mlp-grad-${i}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={p.startColor} />
                      <stop offset="100%" stopColor={p.endColor} />
                    </linearGradient>
                  ))}
                </defs>
                {mobileConnectionPaths.map((p, i) => (
                  <path
                    key={i}
                    ref={(el) => {
                      if (el) mobilePathRefs.current[i] = el;
                    }}
                    d={p.d}
                    stroke={`url(#mlp-grad-${i})`}
                    strokeWidth={5}
                    strokeLinecap="round"
                    className="opacity-95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)]"
                  />
                ))}
              </svg>
              <div className="space-y-16 relative z-10">
                {learningPathPackages.map((pkg, index) => {
                  const isLeft = index % 2 === 0;
                  const displayLevel = getPackageDisplayLevel(pkg.level);
                  const levelBg =
                    pkg.level === "TRIAL"
                      ? "bg-gray-600"
                      : pkg.level === "BEGINNER"
                      ? "bg-blue-500"
                      : pkg.level === "INTERMEDIATE"
                      ? "bg-purple-500"
                      : "bg-yellow-600";
                  const cardTheme =
                    pkg.level === "TRIAL"
                      ? "from-gray-50 to-gray-100 border-gray-500"
                      : pkg.level === "BEGINNER"
                      ? "from-blue-50 to-blue-100 border-blue-500"
                      : pkg.level === "INTERMEDIATE"
                      ? "from-purple-50 to-purple-100 border-purple-500"
                      : "from-yellow-50 to-amber-100 border-yellow-500";
                  return (
                    <div key={pkg.id} className="relative w-full">
                      <div className="flex w-full">
                        {isLeft ? (
                          <div className="w-1/2 pr-4 flex justify-end">
                            <Card
                              className={`w-full max-w-[170px] sm:max-w-xs border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br ${cardTheme} border-l-4 rounded-xl`}
                            >
                              <CardContent className="p-4">
                                <div
                                  className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-white text-xs font-bold mb-2 shadow ${levelBg}`}
                                >
                                  {index + 1}
                                </div>
                                <Badge
                                  className={`${levelBg} mb-2 text-white px-2 py-0.5 text-[10px]`}
                                >
                                  {displayLevel}
                                  {isPackageTrial(pkg.level) && " • Gratis"}
                                </Badge>
                                <h3 className="text-[13px] font-bold text-gray-900 leading-snug mb-1">
                                  {pkg.title}
                                </h3>
                                <p className="text-[11px] text-gray-600 mb-2 leading-snug line-clamp-3">
                                  {pkg.subtitle}
                                </p>
                                <div className="flex items-center justify-between text-[10px] font-medium mb-3">
                                  <span className="text-gray-700">
                                    {getModulesCount(pkg.modules)} modul
                                  </span>
                                  {/* Durasi dihapus (lifetime access) */}
                                  <span
                                    className={
                                      pkg.discountPrice === 0
                                        ? "text-green-600"
                                        : "text-gray-700"
                                    }
                                  >
                                    {pkg.discountPrice === 0
                                      ? "Gratis"
                                      : `${Math.round(
                                          pkg.discountPrice / 1000
                                        )}K`}
                                  </span>
                                </div>
                                <div className="space-y-1 mb-3">
                                  {getPackageFeatures(pkg.features)
                                    .slice(0, 2)
                                    .map((f, i2) => (
                                      <div
                                        key={i2}
                                        className="flex items-start text-[10px] text-gray-600"
                                      >
                                        <CheckCircle
                                          className={`w-3 h-3 mr-1 mt-[1px] ${levelBg.replace(
                                            "bg-",
                                            "text-"
                                          )}`}
                                        />
                                        <span className="leading-tight line-clamp-2">
                                          {typeof f === "string"
                                            ? f
                                            : JSON.stringify(f)}
                                        </span>
                                      </div>
                                    ))}
                                </div>
                                {/* Action button removed as requested */}
                              </CardContent>
                            </Card>
                          </div>
                        ) : (
                          <div className="w-1/2 pr-4" />
                        )}
                        {!isLeft ? (
                          <div className="w-1/2 pl-4 flex justify-start">
                            <Card
                              className={`w-full max-w-[170px] sm:max-w-xs border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br ${cardTheme} border-l-4 rounded-xl`}
                            >
                              <CardContent className="p-4">
                                <div
                                  className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-white text-xs font-bold mb-2 shadow ${levelBg}`}
                                >
                                  {index + 1}
                                </div>
                                <Badge
                                  className={`${levelBg} mb-2 text-white px-2 py-0.5 text-[10px]`}
                                >
                                  {displayLevel}
                                  {isPackageTrial(pkg.level) && " • Gratis"}
                                </Badge>
                                <h3 className="text-[13px] font-bold text-gray-900 leading-snug mb-1">
                                  {pkg.title}
                                </h3>
                                <p className="text-[11px] text-gray-600 mb-2 leading-snug line-clamp-3">
                                  {pkg.subtitle}
                                </p>
                                <div className="flex items-center justify-between text-[10px] font-medium mb-3">
                                  <span className="text-gray-700">
                                    {getModulesCount(pkg.modules)} modul
                                  </span>
                                  {/* Durasi dihapus (lifetime access) */}
                                  <span
                                    className={
                                      pkg.discountPrice === 0
                                        ? "text-green-600"
                                        : "text-gray-700"
                                    }
                                  >
                                    {pkg.discountPrice === 0
                                      ? "Gratis"
                                      : `${Math.round(
                                          pkg.discountPrice / 1000
                                        )}K`}
                                  </span>
                                </div>
                                <div className="space-y-1 mb-3">
                                  {getPackageFeatures(pkg.features)
                                    .slice(0, 2)
                                    .map((f, i2) => (
                                      <div
                                        key={i2}
                                        className="flex items-start text-[10px] text-gray-600"
                                      >
                                        <CheckCircle
                                          className={`w-3 h-3 mr-1 mt-[1px] ${levelBg.replace(
                                            "bg-",
                                            "text-"
                                          )}`}
                                        />
                                        <span className="leading-tight line-clamp-2">
                                          {typeof f === "string"
                                            ? f
                                            : JSON.stringify(f)}
                                        </span>
                                      </div>
                                    ))}
                                </div>
                                {/* Action button removed as requested */}
                              </CardContent>
                            </Card>
                          </div>
                        ) : (
                          <div className="w-1/2 pl-4" />
                        )}
                      </div>
                      {/* Center icon */}
                      <div
                        ref={(el) => {
                          if (el) mobileIconRefs.current[index] = el;
                        }}
                        className={`absolute left-1/2 -translate-x-1/2 top-5 w-11 h-11 rounded-full flex items-center justify-center shadow-md ring-4 ring-white ${levelBg} text-white`}
                      >
                        {isPackageTrial(pkg.level) ? (
                          <Sparkles className="w-5 h-5" />
                        ) : pkg.level === "BEGINNER" ? (
                          <BookOpen className="w-5 h-5" />
                        ) : pkg.level === "INTERMEDIATE" ? (
                          <Target className="w-5 h-5" />
                        ) : (
                          <Trophy className="w-5 h-5" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative" ref={pathContainerRef}>
              {/* Dynamic Curved Connection Lines (desktop) */}
              <svg
                className="hidden lg:block absolute inset-0 pointer-events-none z-0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  {connectionPaths.map((p, i) => (
                    <linearGradient
                      id={`lp-grad-${i}`}
                      key={`grad-${i}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={p.startColor} />
                      <stop offset="100%" stopColor={p.endColor} />
                    </linearGradient>
                  ))}
                </defs>
                {connectionPaths.map((p, i) => (
                  <path
                    key={i}
                    ref={(el) => {
                      if (el) pathRefs.current[i] = el;
                    }}
                    d={p.d}
                    stroke={`url(#lp-grad-${i})`}
                    strokeWidth={6}
                    strokeLinecap="round"
                    className="opacity-95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
                  />
                ))}
              </svg>

              {/* Desktop learning path (hidden on mobile to avoid duplicate with mobile alternating timeline) */}
              <div className="hidden lg:space-y-16 lg:block">
                {learningPathPackages.map((pkg, index) => {
                  const displayLevel = getPackageDisplayLevel(pkg.level);
                  return (
                    <div
                      key={pkg.id}
                      className={`flex items-center ${
                        index % 2 === 0 ? "lg:flex-row" : "lg:flex-row-reverse"
                      } flex-col space-y-6 lg:space-y-0 lg:gap-10 relative z-10`}
                    >
                      {/* Step Card */}
                      <div className="flex-1 max-w-sm">
                        <Card
                          className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group relative ${
                            pkg.level === "TRIAL"
                              ? "bg-gradient-to-br from-gray-50 to-gray-100 border-l-4 border-gray-500"
                              : pkg.level === "BEGINNER"
                              ? "bg-gradient-to-br from-blue-50 to-blue-100 border-l-4 border-blue-500"
                              : pkg.level === "INTERMEDIATE"
                              ? "bg-gradient-to-br from-purple-50 to-purple-100 border-l-4 border-purple-500"
                              : "bg-gradient-to-br from-yellow-50 to-yellow-100 border-l-4 border-yellow-500"
                          }`}
                        >
                          <CardContent className="p-6">
                            {/* Step Number */}
                            <div
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-white font-bold text-sm mb-3 ${
                                pkg.level === "TRIAL"
                                  ? "bg-gray-600"
                                  : pkg.level === "BEGINNER"
                                  ? "bg-blue-500"
                                  : pkg.level === "INTERMEDIATE"
                                  ? "bg-purple-500"
                                  : "bg-yellow-600"
                              }`}
                            >
                              {index + 1}
                            </div>

                            {/* Step Info */}
                            <div className="mb-4">
                              <Badge
                                className={`mb-2 ${
                                  pkg.level === "TRIAL"
                                    ? "bg-gray-500 text-white"
                                    : pkg.level === "BEGINNER"
                                    ? "bg-blue-500 text-white"
                                    : pkg.level === "INTERMEDIATE"
                                    ? "bg-purple-500 text-white"
                                    : "bg-yellow-600 text-white"
                                }`}
                              >
                                {displayLevel}
                                {isPackageTrial(pkg.level) && " - GRATIS"}
                              </Badge>
                              <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
                                {pkg.title}
                              </h3>
                              <p className="text-gray-600 text-sm mb-3">
                                {pkg.subtitle}
                              </p>
                            </div>

                            {/* Quick Stats */}
                            <div className="grid grid-cols-3 gap-2 mb-4">
                              <div className="text-center">
                                <div
                                  className={`text-sm font-bold ${
                                    pkg.level === "TRIAL"
                                      ? "text-gray-600"
                                      : pkg.level === "BEGINNER"
                                      ? "text-blue-600"
                                      : pkg.level === "INTERMEDIATE"
                                      ? "text-purple-600"
                                      : "text-yellow-600"
                                  }`}
                                >
                                  {getModulesCount(pkg.modules)}
                                </div>
                                <div className="text-xs text-gray-500">
                                  Modul
                                </div>
                              </div>
                              <div className="text-center">
                                {/* Durasi dihapus (lifetime access) */}
                              </div>
                              <div className="text-center">
                                <div
                                  className={`text-sm font-bold ${
                                    pkg.level === "TRIAL"
                                      ? "text-gray-600"
                                      : pkg.level === "BEGINNER"
                                      ? "text-blue-600"
                                      : pkg.level === "INTERMEDIATE"
                                      ? "text-purple-600"
                                      : "text-yellow-600"
                                  }`}
                                >
                                  {pkg.discountPrice === 0
                                    ? "GRATIS"
                                    : `${Math.round(
                                        pkg.discountPrice / 1000
                                      )}K`}
                                </div>
                                <div className="text-xs text-gray-500">
                                  Harga
                                </div>
                              </div>
                            </div>

                            {/* Key Skills */}
                            <div className="mb-4">
                              <h4 className="text-sm font-semibold text-gray-900 mb-2">
                                Skill yang Dikuasai:
                              </h4>
                              <div className="space-y-1">
                                {getPackageFeatures(pkg.features)
                                  .slice(0, 2)
                                  .map((feature, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center text-xs text-gray-600"
                                    >
                                      <CheckCircle
                                        className={`w-3 h-3 mr-2 flex-shrink-0 ${
                                          pkg.level === "TRIAL"
                                            ? "text-gray-500"
                                            : pkg.level === "BEGINNER"
                                            ? "text-blue-500"
                                            : pkg.level === "INTERMEDIATE"
                                            ? "text-purple-500"
                                            : "text-yellow-500"
                                        }`}
                                      />
                                      {typeof feature === "string"
                                        ? feature
                                        : JSON.stringify(feature)}
                                    </div>
                                  ))}
                              </div>
                            </div>

                            {/* Action button removed as requested */}
                          </CardContent>
                        </Card>
                      </div>

                      {/* Icon Circle */}
                      <div
                        ref={(el) => {
                          if (el) iconRefs.current[index] = el;
                        }}
                        className={`hidden lg:flex w-12 h-12 rounded-full items-center justify-center z-20 flex-shrink-0 ${
                          pkg.level === "TRIAL"
                            ? "bg-gray-600"
                            : pkg.level === "BEGINNER"
                            ? "bg-blue-500"
                            : pkg.level === "INTERMEDIATE"
                            ? "bg-purple-500"
                            : "bg-yellow-600"
                        } shadow-lg`}
                      >
                        {isPackageTrial(pkg.level) ? (
                          <Sparkles className="w-6 h-6 text-white" />
                        ) : pkg.level === "BEGINNER" ? (
                          <BookOpen className="w-6 h-6 text-white" />
                        ) : pkg.level === "INTERMEDIATE" ? (
                          <Target className="w-6 h-6 text-white" />
                        ) : (
                          <Trophy className="w-6 h-6 text-white" />
                        )}
                      </div>

                      {/* Level Description */}
                      <div className="flex-1 max-w-sm">
                        <div className="text-center lg:text-left">
                          <h4 className="text-lg font-bold text-gray-900 mb-2">
                            {pkg.level === "TRIAL"
                              ? "Coba & Rasakan"
                              : pkg.level === "BEGINNER"
                              ? "Bangun Fondasi"
                              : pkg.level === "INTERMEDIATE"
                              ? "Tingkatkan Skill"
                              : "Menjadi Profesional"}
                          </h4>
                          <p className="text-gray-600 text-sm mb-3">
                            {pkg.level === "TRIAL"
                              ? "Rasakan pengalaman belajar public speaking tanpa risiko. Cocok untuk yang masih ragu-ragu."
                              : pkg.level === "BEGINNER"
                              ? "Kuasai dasar-dasar public speaking dan atasi rasa grogi dengan sistematis."
                              : pkg.level === "INTERMEDIATE"
                              ? "Kembangkan teknik lanjutan dan tingkatkan kemampuan presentasi profesional."
                              : "Menjadi speaker handal dengan kemampuan MC dan personal branding yang kuat."}
                          </p>

                          {/* Outcome */}
                          <div
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                              pkg.level === "TRIAL"
                                ? "bg-gray-100 text-gray-700"
                                : pkg.level === "BEGINNER"
                                ? "bg-blue-100 text-blue-700"
                                : pkg.level === "INTERMEDIATE"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            <TrendingUp className="w-3 h-3 mr-1" />
                            {pkg.level === "TRIAL"
                              ? "Tahu Potensi Diri"
                              : pkg.level === "BEGINNER"
                              ? "Percaya Diri Bicara"
                              : pkg.level === "INTERMEDIATE"
                              ? "Presentasi Profesional"
                              : "Speaker Handal"}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Repetitive bottom CTA removed as requested */}
            </div>
          </div>
        </section>
      </main>
      {/* Purchase / Enrollment Modal */}
      <Dialog open={showPurchaseModal} onOpenChange={setShowPurchaseModal}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              {selectedPurchasePkg && isPackageTrial(selectedPurchasePkg.level)
                ? "Konfirmasi Trial Gratis"
                : "Ringkasan Pembelian"}
            </DialogTitle>
            <DialogDescription>
              {selectedPurchasePkg && isPackageTrial(selectedPurchasePkg.level)
                ? "Aktifkan trial gratis Anda dan langsung akses dashboard pembelajaran."
                : "Silakan review paket yang dipilih dan lanjutkan ke pembayaran."}
            </DialogDescription>
          </DialogHeader>
          {selectedPurchasePkg && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-gray-50 flex items-start space-x-4">
                <img
                  src={selectedPurchasePkg.imageUrl}
                  alt={selectedPurchasePkg.title}
                  className="w-20 h-20 object-cover rounded-md"
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-1">
                    {selectedPurchasePkg.title}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2 line-clamp-3">
                    {selectedPurchasePkg.subtitle}
                  </p>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span>Akses Selamanya</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <BookOpen className="w-4 h-4 text-gray-500" />
                      <span>
                        {getModulesCount(selectedPurchasePkg.modules)} modul
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4 text-gray-500" />
                      <span>{selectedPurchasePkg.studentsCount} alumni</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Price Section */}
              <div className="border rounded-lg p-4 bg-white shadow-sm">
                {selectedPurchasePkg.discountPrice === 0 ? (
                  <div className="text-xl font-bold text-gray-700">GRATIS</div>
                ) : (
                  <div className="flex items-end space-x-2">
                    <div className="text-2xl font-bold text-gray-900">
                      Rp{" "}
                      {selectedPurchasePkg.discountPrice.toLocaleString(
                        "id-ID"
                      )}
                    </div>
                    {selectedPurchasePkg.originalPrice >
                      selectedPurchasePkg.discountPrice && (
                      <div className="text-sm line-through text-gray-500">
                        Rp{" "}
                        {selectedPurchasePkg.originalPrice.toLocaleString(
                          "id-ID"
                        )}
                      </div>
                    )}
                  </div>
                )}
                {selectedPurchasePkg.discountPrice > 0 &&
                  selectedPurchasePkg.originalPrice >
                    selectedPurchasePkg.discountPrice && (
                    <div className="mt-1 text-xs inline-block px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
                      Hemat Rp{" "}
                      {(
                        selectedPurchasePkg.originalPrice -
                        selectedPurchasePkg.discountPrice
                      ).toLocaleString("id-ID")}
                    </div>
                  )}
              </div>

              {/* Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {getPackageFeatures(selectedPurchasePkg.features)
                  .slice(0, 4)
                  .map((f, i) => (
                    <div key={i} className="flex items-start text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                      <span className="text-gray-700 leading-tight">
                        {typeof f === "string" ? f : JSON.stringify(f)}
                      </span>
                    </div>
                  ))}
              </div>

              {!isPackageTrial(selectedPurchasePkg.level) && (
                <div className="p-3 rounded-md bg-blue-50 border border-blue-200 text-xs text-blue-700">
                  💳 Pembayaran aman melalui Midtrans. Berbagai metode
                  pembayaran tersedia: Transfer Bank, E-Wallet, Kartu Kredit,
                  dan Gerai Retail.
                </div>
              )}

              {isPackageTrial(selectedPurchasePkg.level) && (
                <div className="p-3 rounded-md bg-green-50 border border-green-200 text-xs text-green-700">
                  🎁 Trial gratis tanpa perlu kartu kredit. Setelah konfirmasi,
                  Anda dapat langsung mengakses materi pembelajaran.
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowPurchaseModal(false)}
                  disabled={isEnrolling}
                >
                  Batal
                </Button>
                <Button
                  className={`flex-1 text-white ${
                    selectedPurchasePkg.level === "TRIAL"
                      ? "bg-gray-600 hover:bg-gray-700"
                      : selectedPurchasePkg.level === "BEGINNER"
                      ? "bg-blue-500 hover:bg-blue-600"
                      : selectedPurchasePkg.level === "INTERMEDIATE"
                      ? "bg-purple-500 hover:bg-purple-600"
                      : selectedPurchasePkg.level === "ADVANCED"
                      ? "bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700"
                      : "gradient-primary"
                  }`}
                  onClick={handleConfirmEnrollment}
                  disabled={isEnrolling}
                >
                  {isEnrolling ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Memproses...
                    </>
                  ) : isPackageTrial(selectedPurchasePkg.level) ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Konfirmasi Pendaftaran
                    </>
                  ) : (
                    <>
                      <GraduationCap className="w-4 h-4 mr-2" />
                      Lanjutkan ke Pembayaran
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Video Player Modal */}
      <Dialog open={showVideoModal} onOpenChange={setShowVideoModal}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black">
          <DialogHeader className="sr-only">
            <DialogTitle>Video Preview</DialogTitle>
            <DialogDescription>
              Tonton video preview kelas online
            </DialogDescription>
          </DialogHeader>
          <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
            {heroData?.videoUrl && (
              <iframe
                src={getEmbedUrl(heroData.videoUrl) || undefined}
                title="Video Preview"
                className="absolute top-0 left-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </>
  );
}
