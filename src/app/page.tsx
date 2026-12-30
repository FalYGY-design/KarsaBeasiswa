import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/landing-page";

export const metadata: Metadata = {
  title: "Katalog beasiswa untuk mahasiswa | KarsaBeasiswa",
  description:
    "Cari peluang beasiswa, periksa persyaratan, dan simpan persiapan sebelum mendaftar melalui situs penyelenggara.",
  robots: { index: true, follow: true },
};

export default function Home() {
  return <LandingPage />;
}
