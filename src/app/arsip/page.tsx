import type { Metadata } from "next";
import { StudentShell } from "@/features/auth/student-app";
import { ScholarshipList } from "@/features/scholarships/scholarship-list";

export const metadata: Metadata = {
  title: "Arsip beasiswa",
  robots: { index: false, follow: false },
};

export default function ArchivePage() {
  return (
    <StudentShell>
      <ScholarshipList mode="archive" />
    </StudentShell>
  );
}
