import type { Metadata } from "next";
import { ScholarshipDetailPage } from "@/features/scholarships/scholarship-detail";

export const metadata: Metadata = {
  title: "Detail beasiswa demo",
  robots: { index: false, follow: false },
};

export default function DemoScholarshipDetailRoute() {
  return <ScholarshipDetailPage demoMode />;
}
