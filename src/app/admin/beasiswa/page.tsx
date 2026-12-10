import type { Metadata } from "next";
import { AdminDashboardPage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Kelola beasiswa",
  robots: { index: false, follow: false },
};

export default function AdminScholarshipsRoute() {
  return <AdminDashboardPage />;
}
