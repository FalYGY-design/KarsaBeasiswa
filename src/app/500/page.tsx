import type { Metadata } from "next";
import Link from "next/link";
import { RefreshPageButton } from "@/components/refresh-page-button";

export const metadata: Metadata = {
  title: "Gangguan sistem",
  robots: { index: false, follow: false },
};

export default function ServerErrorPage() {
  return (
    <main className="document-content">
      <p className="eyebrow">500 · Gangguan sistem</p>
      <h1>Maaf, halaman ini sedang mengalami gangguan.</h1>
      <p className="document-lead">
        Data belum dapat ditampilkan. Muat ulang halaman atau kembali ke
        beranda.
      </p>
      <div className="hero-actions">
        <RefreshPageButton />
        <Link className="button button-secondary" href="/">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
