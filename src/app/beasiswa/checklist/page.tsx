import type { Metadata } from "next";
import { ScholarshipChecklistPage } from "@/features/scholarships/scholarship-checklist";

export const metadata: Metadata = {
  title: "Checklist persyaratan",
  robots: { index: false, follow: false },
};

export default function ScholarshipChecklistRoute() {
  return <ScholarshipChecklistPage />;
}
