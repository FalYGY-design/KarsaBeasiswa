"use client";

import Link from "next/link";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="document-content" role="alert">
      <p className="eyebrow">500 · Gangguan sistem</p>
      <h1>Maaf, halaman ini sedang mengalami gangguan.</h1>
      <p className="document-lead">
        Data belum dapat ditampilkan. Coba lagi atau kembali ke beranda.
      </p>
      <div className="hero-actions">
        <button className="button button-primary" onClick={retry} type="button">
          Coba lagi
        </button>
        <Link className="button button-secondary" href="/">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
