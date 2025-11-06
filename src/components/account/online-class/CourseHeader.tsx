"use client";
import { FC } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Users } from "lucide-react";

interface CourseHeaderProps {
  title: string;
  subtitle: string;
  level: string;
  rating: number;
  students: number;
  onBack?: () => void;
}

export const CourseHeader: FC<CourseHeaderProps> = ({
  title,
  subtitle,
  level,
  rating,
  students,
  onBack,
}) => {
  return (
    <div className="relative mb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            {onBack && (
              <button
                onClick={onBack}
                className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                Kembali
              </button>
            )}
            <Badge
              variant="outline"
              className="text-[10px] border-blue-300 bg-blue-50 text-blue-700"
            >
              {level}
            </Badge>
          </div>
          <h1 className="text-xl font-bold text-gray-900 leading-snug">
            {title}
          </h1>
          <p className="text-sm text-gray-600 mt-1 max-w-2xl">{subtitle}</p>
          <div className="flex items-center gap-4 mt-3 text-xs text-gray-600">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-yellow-500 fill-current" />
              {rating}
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />{" "}
              {students.toLocaleString("id-ID")} peserta
            </span>
          </div>
        </div>
      </div>
      <div className="absolute -inset-x-6 -bottom-3 h-px bg-gradient-to-r from-transparent via-blue-200 to-transparent" />
    </div>
  );
};
