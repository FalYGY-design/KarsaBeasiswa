import type { Metadata } from "next";
import { EditScholarshipPage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Ajukan perubahan beasiswa",
  robots: { index: false, follow: false },
};

export default function EditScholarshipRoute() {
  return <EditScholarshipPage />;
}
