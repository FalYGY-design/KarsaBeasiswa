import type { Metadata } from "next";
import { NewScholarshipPage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Ajukan beasiswa",
  robots: { index: false, follow: false },
};

export default function NewScholarshipRoute() {
  return <NewScholarshipPage />;
}
