"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CourseModuleItem } from "@/components/account/online-class/ModuleList";
import { CourseLearningClient } from "./CourseLearningClient";
import { tokenManager } from "@/lib/api";
import { Loader2 } from "lucide-react";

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

// Level to slug mapping
const levelToSlug: Record<string, string> = {
  TRIAL: "trial",
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced",
};

// Reverse mapping for slug to level
const slugToLevel: Record<string, string> = {
  trial: "TRIAL",
  beginner: "BEGINNER",
  intermediate: "INTERMEDIATE",
  advanced: "ADVANCED",
};

export default function CourseLearningPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) || "";

  const [course, setCourse] = useState<Course | null>(null);
  const [packageId, setPackageId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCourseData();
  }, [slug]);

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = tokenManager.getAccessToken();
      if (!token) {
        router.push("/login");
        return;
      }

      // Get level from slug
      const level = slugToLevel[slug];
      if (!level) {
        setError("Kelas tidak ditemukan");
        setLoading(false);
        return;
      }

      // First, get all user enrollments
      const enrollmentsRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/online-class/enrollments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!enrollmentsRes.ok) {
        throw new Error("Failed to fetch enrollments");
      }

      const enrollmentsData = await enrollmentsRes.json();
      const enrollments = enrollmentsData.data || [];

      // Find enrollment matching this level/slug
      const enrollment = enrollments.find((e: any) => e.packageLevel === level);

      if (!enrollment) {
        setError("Anda belum terdaftar di kelas ini");
        setLoading(false);
        return;
      }

      // Transform package data to course format
      const packageData = enrollment.package;
      const modules = packageData.modules || [];

      // Store packageId for chat features
      setPackageId(packageData.id);

      // Transform modules to CourseModuleItem format
      const transformedModules: CourseModuleItem[] = modules.map(
        (mod: any) => ({
          id: mod.id,
          type: mod.type,
          title: mod.title,
          duration: mod.duration ? `${mod.duration}m` : undefined,
          available: true, // For now, all modules are available
          description: mod.description,
          // Additional fields for different module types
          fileUrl: mod.fileUrl,
          fileType: mod.fileType,
          videoUrl: mod.videoUrl,
          videoPublicId: mod.videoPublicId, // ✅ Added for Cloudinary
          videoDuration: mod.videoDuration, // ✅ Added for Cloudinary
          groupUrl: mod.groupUrl,
          resources: mod.resources,
          topics: mod.topics,
        })
      );

      // Get primary mentor info
      const primaryMentor = packageData.mentors?.find((m: any) => m.isPrimary);
      const mentorName =
        primaryMentor?.name || packageData.mentorName || "Tim Mentor";

      const courseData: Course = {
        title: packageData.title,
        subtitle: packageData.subtitle || "",
        level: packageData.level,
        rating: packageData.rating || 5,
        students: packageData.studentsCount || 0,
        mentor: mentorName,
        mentorBio: `Mentor berpengalaman untuk kelas ${packageData.level}`,
        nextSession: "Segera diumumkan",
        modules: transformedModules,
      };

      setCourse(courseData);
    } catch (err: any) {
      console.error("Error fetching course:", err);
      setError(err.message || "Gagal memuat data kelas");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-sm">
        <p className="text-gray-600 mb-4">{error}</p>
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
    <CourseLearningClient course={course} slug={slug} packageId={packageId} />
  );
}
