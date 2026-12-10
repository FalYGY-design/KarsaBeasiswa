import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  title: "Pemberitahuan Privasi",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <main className="document-page">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <Link className="button button-quiet" href="/">
            Kembali ke beranda
          </Link>
        </div>
      </header>
      <article className="document-content">
        <p className="eyebrow">KarsaBeasiswa · Versi 2026-12-v1</p>
        <h1>Pemberitahuan Privasi</h1>
        <p className="document-lead">
          Kami berkomitmen menggunakan data seminimal mungkin untuk membantu
          mahasiswa memantau persiapannya. Pemberitahuan ini menjelaskan
          pengelolaan data saat kamu menggunakan KarsaBeasiswa.
        </p>

        <section>
          <h2>Data yang dikelola</h2>
          <p>
            Saat menggunakan akun, data yang dikelola mencakup nama tampilan,
            alamat email, identitas akun Firebase, peran akun, versi
            pemberitahuan yang disetujui beserta waktu persetujuannya, serta
            favorit dan checklist jika fitur tersebut digunakan.
          </p>
          <p>
            Kata sandi dikelola Firebase Authentication dan tidak disimpan
            sebagai data profil. KarsaBeasiswa tidak meminta atau menyimpan
            dokumen pendaftaran beasiswa.
          </p>
        </section>

        <section>
          <h2>Untuk apa data digunakan</h2>
          <p>
            Data akun digunakan untuk menyediakan akses sesuai peran dan
            menghubungkan favorit serta checklist dengan akun pemiliknya.
            Informasi beasiswa yang diterbitkan akan mencantumkan sumber resmi
            dan tanggal pemeriksaan.
          </p>
          <p>
            Favorit dan checklist dirancang agar hanya dapat dilihat dan diubah
            oleh pemilik akun. Admin tidak mendapat akses ke progres pribadi
            mahasiswa.
          </p>
        </section>

        <section>
          <h2>Penyimpanan dan keamanan</h2>
          <p>
            KarsaBeasiswa menggunakan Firebase Authentication dan Cloud
            Firestore. Akses data dibatasi dengan aturan keamanan berbasis
            verifikasi email, peran, dan kepemilikan data.
          </p>
          <p>
            KarsaBeasiswa tidak menggunakan analytics pihak ketiga atau
            pemasaran.
          </p>
        </section>

        <section>
          <h2>Penghapusan akun dan catatan review</h2>
          <p>
            Hapus akun, profil, favorit, dan checklist dari halaman Profil
            setelah masuk. Jika kamu tidak dapat mengakses akun, hubungi
            pengelola. Catatan review admin dapat menyimpan identitas UID
            pseudonim paling lama 12 bulan setelah akun dihapus, lalu UID
            tersebut dianonimkan oleh pengelola.
          </p>
        </section>

        <section>
          <h2>Kontak pengelola</h2>
          <p>
            Untuk pertanyaan privasi atau permintaan penghapusan data, hubungi
            pengelola KarsaBeasiswa melalui{" "}
            <a className="inline-link" href="mailto:naufalaingzzss@gmail.com">
              naufalaingzzss@gmail.com
            </a>
            .
          </p>
        </section>

        <section>
          <h2>Persetujuan</h2>
          <p>
            Sebelum membuat akun, baca dan setujui Pemberitahuan Privasi versi
            2026-12-v1. Versi dan waktu persetujuan dicatat bersama profil akun.
          </p>
        </section>

        <Link className="button button-primary" href="/">
          Kembali ke beranda
        </Link>
      </article>
      <footer className="document-footer">
        <Brand />
        <span>Persiapan lebih rapi, peluang lebih dekat.</span>
      </footer>
    </main>
  );
}
