import type { Metadata } from "next";
import { AdminUsersPage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Kelola akses admin",
  robots: { index: false, follow: false },
};

export default function AdminUsersRoute() {
  return <AdminUsersPage />;
}
