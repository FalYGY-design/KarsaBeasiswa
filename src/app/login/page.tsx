import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { LoginForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
        <Link className="text-link" href="/">
          Kembali ke beranda
        </Link>
      </header>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">Ruang persiapanmu</span>
        <h1 id="auth-title">Selamat datang kembali</h1>
        <p>Masuk untuk melanjutkan langkah baikmu.</p>
        <LoginForm />
      </section>
      <p className="auth-caption">Persiapan lebih rapi, peluang lebih dekat.</p>
    </main>
  );
}
