"use client";
import { useRouter } from "next/navigation";
import { useState, useMemo, useEffect } from "react";
import { CourseHeader } from "@/components/account/online-class/CourseHeader";
import {
  ModuleList,
  CourseModuleItem,
} from "@/components/account/online-class/ModuleList";
import { VideoPlayer } from "@/components/account/online-class/VideoPlayer";
import { MaterialViewer } from "@/components/account/online-class/MaterialViewer";
import { WhatsAppGroupCard } from "@/components/account/online-class/WhatsAppGroupCard";
import { StudentGroupDiscussion } from "@/components/account/online-class/StudentGroupDiscussion";
import { StudentPersonalMentoring } from "@/components/account/online-class/StudentPersonalMentoring";
import { MentorPanel } from "@/components/account/online-class/MentorPanel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useModuleProgress } from "@/hooks/useModuleProgress";
import { toast } from "sonner";
import {
  Lock,
  Menu,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Award,
  ArrowLeft,
  MessageCircle,
  ExternalLink,
  Check,
  Loader2,
} from "lucide-react";

interface Course {
  title: string;
  subtitle: string;
  level: string;
  rating: number;
  students: number;
  mentor: string;
  mentorBio: string;
  nextSession: string;
  modules: CourseModuleItem[];
}

interface CourseLearningClientProps {
  course: Course | null;
  slug: string;
  packageId: string;
}

export function CourseLearningClient({
  course,
  slug,
  packageId,
}: CourseLearningClientProps) {
  const router = useRouter();
  const [activeModuleId, setActiveModuleId] = useState<string | null>(
    course?.modules[0]?.id || null
  );
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("modules");

  // Progress tracking
  const {
    markModuleComplete,
    getPackageProgress,
    isLoading: isProgressLoading,
  } = useModuleProgress();
  const [progressData, setProgressData] = useState<{
    completed: number;
    total: number;
    percentage: number;
  } | null>(null);
  const [completedModuleIds, setCompletedModuleIds] = useState<Set<string>>(
    new Set()
  );
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);

  const activeModule = useMemo(
    () =>
      course?.modules.find((m: CourseModuleItem) => m.id === activeModuleId),
    [course, activeModuleId]
  );

  const handleModuleSelect = (id: string) => {
    setActiveModuleId(id);
    setIsSideMenuOpen(false); // Close menu after selection on mobile
  };

  // Navigation functions
  const getCurrentModuleIndex = () => {
    if (!course?.modules || !activeModuleId) return -1;
    return course.modules.findIndex((m) => m.id === activeModuleId);
  };

  const goToPreviousModule = () => {
    if (!course?.modules) return;
    const currentIndex = getCurrentModuleIndex();
    if (currentIndex > 0) {
      const previousModule = course.modules[currentIndex - 1];
      if (previousModule.available) {
        setActiveModuleId(previousModule.id);
      }
    }
  };

  const goToNextModule = () => {
    if (!course?.modules) return;
    const currentIndex = getCurrentModuleIndex();
    if (currentIndex < course.modules.length - 1) {
      const nextModule = course.modules[currentIndex + 1];
      if (nextModule.available) {
        setActiveModuleId(nextModule.id);
      }
    }
  };

  const canGoPrevious = () => {
    const currentIndex = getCurrentModuleIndex();
    if (currentIndex <= 0) return false;
    const previousModule = course?.modules[currentIndex - 1];
    return previousModule?.available || false;
  };

  const canGoNext = () => {
    const currentIndex = getCurrentModuleIndex();
    if (!course?.modules || currentIndex >= course.modules.length - 1)
      return false;
    const nextModule = course.modules[currentIndex + 1];
    return nextModule?.available || false;
  };

  // Fetch progress on mount
  useEffect(() => {
    const fetchProgress = async () => {
      if (!packageId) return;

      const result = await getPackageProgress(packageId);

      if (result.success && result.data) {
        setProgressData(result.data.progress);
        const completedIds = new Set(
          result.data.modules
            .filter((m: any) => m.isCompleted)
            .map((m: any) => m.id)
        );
        setCompletedModuleIds(completedIds);
      } else {
        console.error("❌ Failed to load progress:", result.error);
      }
    };

    fetchProgress();
  }, [packageId]);

  // Handle module completion
  const handleMarkComplete = async () => {
    if (!activeModuleId || !packageId) return;

    setIsMarkingComplete(true);
    const result = await markModuleComplete(activeModuleId, packageId);
    setIsMarkingComplete(false);

    if (result.success) {
      toast.success("Modul berhasil diselesaikan!");
      setCompletedModuleIds((prev) => {
        const newSet = new Set(prev);
        newSet.add(activeModuleId);
        return newSet;
      });
      if (result.progress) {
        setProgressData(result.progress);
      }

      // Celebration at 100%
      if (result.progress?.percentage === 100) {
        toast.success("🎉 Selamat! Anda telah menyelesaikan semua modul!", {
          duration: 5000,
        });
      }
    } else {
      toast.error(result.error || "Gagal menandai modul sebagai selesai");
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return; // Don't interfere with form inputs
      }

      if (event.key === "ArrowLeft" && canGoPrevious()) {
        event.preventDefault();
        goToPreviousModule();
      } else if (event.key === "ArrowRight" && canGoNext()) {
        event.preventDefault();
        goToNextModule();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeModuleId, course?.modules]);

  // Side menu content component
  const SideMenuContent = () => {
    const total = course?.modules.length || 0;
    const completed = completedModuleIds.size;
    const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-gray-800">
              Daftar Modul
            </h2>
            <Badge variant="outline" className="text-[10px]">
              {completed}/{total}
            </Badge>
          </div>
          <ModuleList
            items={course?.modules || []}
            activeId={activeModuleId || undefined}
            onSelect={handleModuleSelect}
            completedModuleIds={completedModuleIds}
          />
          {progressData && (
            <div className="mt-4 space-y-2">
              <div className="h-1.5 bg-gray-200 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 via-green-500 to-emerald-500 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-600">
                Progress pembelajaran: {progressPct}% ({completed}/{total} modul
                selesai)
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!course) {
    return (
      <div className="p-6 text-sm">
        <p className="text-gray-600 mb-4">Kelas tidak ditemukan.</p>
        <button
          onClick={() => router.push("/account/online-class")}
          className="text-blue-600 hover:underline text-sm"
        >
          Kembali ke daftar kelas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <CourseHeader
        title={course.title}
        subtitle={course.subtitle}
        level={course.level}
        rating={course.rating}
        students={course.students}
        onBack={() => router.push("/account/online-class")}
      />

      {/* Progress Bar */}
      {progressData && (
        <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900">
                  Progress Pembelajaran
                </h3>
              </div>
              <Badge
                variant="secondary"
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                {progressData.completed} / {progressData.total} Modul
              </Badge>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500 rounded-full"
                  style={{ width: `${progressData.percentage}%` }}
                />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {progressData.percentage.toFixed(0)}% Selesai
                </span>
                {progressData.percentage === 100 && (
                  <span className="text-green-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    Semua Modul Selesai!
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-8 items-start">
        {/* Mobile: Floating Menu Button */}
        <div className="lg:hidden fixed bottom-20 right-6 z-50">
          <Sheet open={isSideMenuOpen} onOpenChange={setIsSideMenuOpen}>
            <SheetTrigger asChild>
              <Button
                size="sm"
                className="rounded-full w-12 h-12 shadow-lg bg-blue-600 hover:bg-blue-700"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-6 overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold">Menu Kelas</h3>
              </div>
              <SideMenuContent />
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop: Fixed Side Menu */}
        <div className="hidden lg:block w-80 sticky top-6">
          <SideMenuContent />
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
          {activeTab === "modules" && (
            <>
              {activeModule ? (
                activeModule.type === "video" ? (
                  <VideoPlayer
                    title={activeModule.title}
                    publicId={(activeModule as any).videoPublicId || ""}
                    description={activeModule.description}
                    duration={activeModule.duration}
                  />
                ) : activeModule.type === "material" ? (
                  <MaterialViewer
                    title={activeModule.title}
                    description={(activeModule as any).description}
                    fileUrl={(activeModule as any).fileUrl || ""}
                    fileType={(activeModule as any).fileType || "pdf"}
                  />
                ) : activeModule.type === "discussion" ? (
                  <StudentGroupDiscussion
                    packageId={packageId}
                    moduleId={activeModule.id}
                    moduleTitle={activeModule.title}
                  />
                ) : activeModule.type === "whatsapp" ? (
                  <WhatsAppGroupCard
                    title={activeModule.title}
                    description={(activeModule as any).description}
                    groupUrl={(activeModule as any).groupUrl || ""}
                  />
                ) : activeModule.type === "mentoring" ? (
                  <StudentPersonalMentoring
                    packageId={packageId}
                    moduleId={activeModule.id}
                    moduleTitle={activeModule.title}
                    mentorInfo={{
                      id: "mentor-1",
                      name: course?.mentor || "Mentor",
                      bio: course?.mentorBio,
                    }}
                  />
                ) : null
              ) : (
                <div className="text-sm text-gray-500">
                  Pilih modul untuk mulai.
                </div>
              )}

              {/* Mark Complete Button */}
              {activeModule && (
                <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
                  <CardContent className="p-4">
                    {completedModuleIds.has(activeModule.id) ? (
                      <div className="flex items-center justify-center gap-2 text-green-700">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="font-semibold">Modul Selesai</span>
                      </div>
                    ) : (
                      <Button
                        onClick={handleMarkComplete}
                        disabled={isMarkingComplete}
                        className="w-full bg-green-600 hover:bg-green-700 text-white flex items-center justify-center gap-2"
                      >
                        {isMarkingComplete ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Tandai Selesai</span>
                          </>
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-between items-center pt-6 border-t border-gray-100 pb-24 lg:pb-6">
                <Button
                  variant="outline"
                  onClick={goToPreviousModule}
                  disabled={!canGoPrevious()}
                  className="flex items-center gap-2 bg-[#f5dcaf] hover:bg-[#f0d19e] border-[#e6c590] text-gray-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Modul Sebelumnya</span>
                  <span className="sm:hidden">Sebelumnya</span>
                </Button>
                <div className="text-xs text-gray-500">
                  {getCurrentModuleIndex() + 1} dari {course?.modules.length}{" "}
                  modul
                </div>
                <Button
                  onClick={goToNextModule}
                  disabled={!canGoNext()}
                  className="flex items-center gap-2 bg-[#73b4f5] hover:bg-[#5fa3f0] text-white"
                >
                  <span className="hidden sm:inline">Modul Selanjutnya</span>
                  <span className="sm:hidden">Selanjutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
          {activeTab === "certification" &&
            (() => {
              const availableCount = course.modules.filter(
                (m) => m.available
              ).length;
              const total = course.modules.length;
              const unlocked = availableCount === total && total > 0;
              return (
                <Card className="border rounded-xl bg-white shadow-sm">
                  <CardContent className="p-6 space-y-5 text-sm">
                    <div className="flex items-center gap-3">
                      <Award className="w-6 h-6 text-amber-500" />
                      <div>
                        <h2 className="font-semibold text-gray-900 text-base">
                          Sertifikat Penyelesaian
                        </h2>
                        <p className="text-xs text-gray-500">
                          Diterbitkan ketika semua modul tersedia telah
                          diselesaikan.
                        </p>
                      </div>
                    </div>
                    {!unlocked ? (
                      <div className="rounded-md border border-dashed p-4 bg-amber-50 text-xs text-amber-700 space-y-2">
                        <p className="font-medium flex items-center gap-1">
                          <Lock className="w-4 h-4" /> Sertifikat terkunci
                        </p>
                        <p className="leading-relaxed">
                          Selesaikan seluruh modul untuk membuka & mengunduh
                          sertifikat.
                        </p>
                        <p className="text-[11px]">
                          Progress: {availableCount}/{total}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-1 border-amber-300 text-amber-700 hover:bg-amber-100"
                          onClick={() => setActiveTab("modules")}
                        >
                          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Kembali ke
                          Modul
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-lg border p-4 bg-gradient-to-br from-amber-50 via-amber-100 to-yellow-50">
                          <div className="flex items-center gap-3 mb-2">
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                            <span className="text-sm font-semibold text-gray-800">
                              Selesai
                            </span>
                          </div>
                          <p className="text-xs text-gray-700 leading-relaxed">
                            Anda memenuhi syarat untuk mengunduh sertifikat.
                            (Dummy)
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-white shadow-sm"
                            >
                              Unduh PDF
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-amber-300 text-amber-700 hover:bg-amber-100"
                            >
                              Salin Link
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-amber-300 text-amber-700 hover:bg-amber-100"
                              onClick={() => setActiveTab("modules")}
                            >
                              Kembali
                            </Button>
                          </div>
                        </div>
                        <div className="text-[11px] text-gray-500">
                          Nomor Sertifikat (dummy): HOST-
                          {new Date().getFullYear()}-{slug.toUpperCase()}-001
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })()}
        </div>
      </div>
    </div>
  );
}
