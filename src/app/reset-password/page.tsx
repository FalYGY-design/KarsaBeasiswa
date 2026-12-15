import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ResetPasswordForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = {
  title: "Atur kata sandi baru",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Brand />
        <Link className="text-link" href="/login/">
          Kembali ke masuk
        </Link>
      </header>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">Pemulihan akun</span>
        <h1 id="auth-title">Buat kata sandi baru</h1>
        <p>
          Gunakan kata sandi baru yang belum pernah kamu pakai untuk akun ini.
        </p>
        <ResetPasswordForm />
      </section>
      <p className="auth-caption">Persiapan lebih rapi, peluang lebih dekat.</p>
    </main>
  );
}
