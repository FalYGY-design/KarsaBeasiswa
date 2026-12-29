import type { Metadata } from "next";
import { StudentShell } from "@/features/auth/student-app";
import { ScholarshipList } from "@/features/scholarships/scholarship-list";

export const metadata: Metadata = {
  title: "Tenggat dari beasiswa favorit",
  robots: { index: false, follow: false },
};

export default function DeadlinesPage() {
  return (
    <StudentShell>
      <ScholarshipList mode="deadlines" />
    </StudentShell>
  );
}
