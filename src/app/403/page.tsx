import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Akses ditolak",
  robots: { index: false, follow: false },
};

export default function ForbiddenPage() {
  return (
    <main className="document-content">
      <p className="eyebrow">403 · Akses ditolak</p>
      <h1>Halaman ini tidak dapat dibuka.</h1>
      <p className="document-lead">
        Masuk dengan akun yang memiliki izin untuk mengakses halaman tersebut.
      </p>
      <Link className="button button-primary" href="/login/">
        Kembali ke masuk
      </Link>
    </main>
  );
}
