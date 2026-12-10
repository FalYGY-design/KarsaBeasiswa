import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { VerifyEmailStatus } from "@/features/auth/auth-forms";

export const metadata: Metadata = {
  title: "Verifikasi email",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
        <Link className="text-link" href="/">
          Kembali ke beranda
        </Link>
      </header>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">Satu langkah lagi</span>
        <h1 id="auth-title">Periksa emailmu</h1>
        <p>
          Verifikasi alamat email sebelum menggunakan fitur mahasiswa. Jika
          tautan sudah dibuka, periksa kembali statusnya di sini.
        </p>
        <VerifyEmailStatus />
      </section>
      <p className="auth-caption">Persiapan lebih rapi, peluang lebih dekat.</p>
    </main>
  );
}
