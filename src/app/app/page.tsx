import type { Metadata } from "next";
import { StudentShell } from "@/features/auth/student-app";
import { ScholarshipList } from "@/features/scholarships/scholarship-list";

export const metadata: Metadata = {
  title: "Beranda mahasiswa",
  robots: { index: false, follow: false },
};

export default function StudentAppPage() {
  return (
    <StudentShell>
      <ScholarshipList mode="catalog" />
    </StudentShell>
  );
}
