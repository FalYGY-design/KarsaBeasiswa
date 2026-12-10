import type { Metadata } from "next";
import { StudentShell } from "@/features/auth/student-app";
import { ScholarshipList } from "@/features/scholarships/scholarship-list";

export const metadata: Metadata = {
  title: "Favorit saya",
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <StudentShell>
      <ScholarshipList mode="favorites" />
    </StudentShell>
  );
}
