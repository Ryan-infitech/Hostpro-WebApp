import type { Metadata } from "next";
import MentorClassDetail from "@/components/mentor/MentorClassDetail";

export const metadata: Metadata = {
  title: "Detail Kelas - Dashboard Mentor",
  description: "Kelola diskusi dan mentoring kelas",
};

export default function MentorClassPage({
  params,
}: {
  params: { classId: string };
}) {
  // MentorClassDetail is a full-page component with its own navigation
  // No need to wrap with additional layout here
  return <MentorClassDetail />;
}
