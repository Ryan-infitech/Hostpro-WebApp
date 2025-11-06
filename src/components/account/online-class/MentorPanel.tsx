"use client";
import { FC } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, MessageSquare } from "lucide-react";

interface MentorPanelProps {
  mentor: string;
  bio?: string;
  nextSession?: string;
}

export const MentorPanel: FC<MentorPanelProps> = ({
  mentor,
  bio,
  nextSession,
}) => {
  return (
    <div className="border rounded-xl bg-white shadow-sm p-4 text-sm space-y-3">
      <div>
        <h3 className="font-semibold text-gray-900 mb-1">Mentor</h3>
        <p className="text-gray-700">{mentor}</p>
        {bio && (
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">{bio}</p>
        )}
      </div>
      {nextSession && (
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <Calendar className="w-4 h-4" />
          Sesi berikutnya: {nextSession}
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-indigo-600 text-white flex-1"
        >
          Kirim Pesan
        </Button>
        <Button size="sm" variant="outline" className="flex-1">
          <MessageSquare className="w-4 h-4 mr-1" /> Tanya
        </Button>
      </div>
    </div>
  );
};
