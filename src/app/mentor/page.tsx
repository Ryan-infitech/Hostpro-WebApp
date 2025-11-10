import type { Metadata } from "next";
import MentorDashboard from "@/components/mentor/MentorDashboard";

export const metadata: Metadata = {
  title: "Dashboard Mentor - HostPro",
  description: "Dashboard untuk mentor mengelola kelas dan mentoring",
};

export default function MentorPage() {
  return <MentorDashboard />;
}
