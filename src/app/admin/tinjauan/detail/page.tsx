import type { Metadata } from "next";
import { ReviewSubmissionPage } from "@/features/admin/admin-pages";

export const metadata: Metadata = {
  title: "Tinjau beasiswa",
  robots: { index: false, follow: false },
};

export default function ReviewSubmissionRoute() {
  return <ReviewSubmissionPage />;
}
