import type { Metadata } from "next";
import { ReviewQueuePage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Antrean tinjauan",
  robots: { index: false, follow: false },
};

export default function ReviewQueueRoute() {
  return <ReviewQueuePage />;
}
