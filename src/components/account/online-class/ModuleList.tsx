"use client";
import { FC } from "react";
import {
  ChevronRight,
  PlayCircle,
  FileText,
  MessageSquare,
  Users,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";

export interface CourseModuleItem {
  id: string;
  type: "video" | "material" | "discussion" | "mentoring" | "whatsapp";
  title: string;
  duration?: string;
  available: boolean;
  description?: string;
  // Material specific
  fileUrl?: string;
  fileType?: string;
  // Video specific (Cloudinary)
  videoUrl?: string;
  videoPublicId?: string; // ✅ Cloudinary public ID
  videoDuration?: number; // ✅ Video duration in seconds
  resources?: any[];
  // WhatsApp specific
  groupUrl?: string;
  // Discussion specific
  topics?: string[];
}

interface ModuleListProps {
  items: CourseModuleItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  completedModuleIds?: Set<string>; // ✅ Track completed modules
}

const typeMeta: Record<string, { label: string; icon: any; color: string }> = {
  video: { label: "Video", icon: PlayCircle, color: "text-rose-500" },
  material: { label: "Materi", icon: FileText, color: "text-blue-600" },
  discussion: {
    label: "Diskusi",
    icon: MessageSquare,
    color: "text-emerald-600",
  },
  mentoring: {
    label: "Mentoring",
    icon: Users,
    color: "text-purple-600",
  },
  whatsapp: {
    label: "WhatsApp Group",
    icon: MessageCircle,
    color: "text-green-600",
  },
};

export const ModuleList: FC<ModuleListProps> = ({
  items,
  activeId,
  onSelect,
  completedModuleIds = new Set(),
}) => {
  return (
    <div className="space-y-3">
      {items.map((m, idx) => {
        const meta = typeMeta[m.type];
        const Icon = meta.icon;
        const locked = !m.available;
        const isCompleted = completedModuleIds.has(m.id);
        return (
          <button
            key={m.id}
            onClick={() => !locked && onSelect?.(m.id)}
            className={`w-full text-left group relative rounded-lg border p-3 flex items-start gap-3 transition ${
              activeId === m.id
                ? "border-blue-500 bg-blue-50/70"
                : isCompleted
                ? "border-green-200 bg-green-50/40 hover:bg-green-50/60"
                : "border-gray-200 hover:border-blue-300 bg-white hover:bg-blue-50/40"
            } ${locked ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            <div className={`mt-0.5 ${meta.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900 line-clamp-1">
                  {idx + 1}. {m.title}
                </span>
                {isCompleted && (
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                )}
                {locked && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-600">
                    Locked
                  </span>
                )}
              </div>
              {m.description && (
                <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                  {m.description}
                </p>
              )}
              <div className="mt-1 text-[11px] text-gray-500 flex items-center gap-2">
                {m.duration && <span>{m.duration}</span>}
                <span className="uppercase tracking-wide text-[10px] text-gray-400">
                  {meta.label}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
          </button>
        );
      })}
    </div>
  );
};
