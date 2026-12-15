import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = {
  title: "Lupa kata sandi",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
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
        <h1 id="auth-title">Atur ulang kata sandi</h1>
        <p>
          Masukkan email akunmu. Jika alamat tersebut dapat digunakan, kami
          akan mengirim instruksi reset.
        </p>
        <ForgotPasswordForm />
      </section>
      <p className="auth-caption">Persiapan lebih rapi, peluang lebih dekat.</p>
    </main>
  );
}
