import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="document-content">
      <p className="eyebrow">404 · Halaman tidak ditemukan</p>
      <h1>Halaman yang kamu cari tidak tersedia.</h1>
      <p className="document-lead">
        Periksa kembali alamatnya atau kembali ke beranda KarsaBeasiswa.
      </p>
      <Link className="button button-primary" href="/">
        Kembali ke beranda
      </Link>
    </main>
  );
}
