import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { RegisterForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = {
  title: "Buat akun",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
        <Link className="text-link" href="/">
          Kembali ke beranda
        </Link>
      </header>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">Mulai langkah baikmu</span>
        <h1 id="auth-title">Buat akun KarsaBeasiswa</h1>
        <p>Siapkan ruang untuk memahami peluang dan persyaratan beasiswa.</p>
        <RegisterForm />
      </section>
      <p className="auth-caption">Persiapan lebih rapi, peluang lebih dekat.</p>
    </main>
  );
}
