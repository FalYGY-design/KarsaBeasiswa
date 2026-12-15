import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
};

const steps = [
  {
    number: "01",
    title: "Temukan informasi",
    description:
      "Mulai dari sumber resmi agar kamu tahu siapa penyelenggaranya dan ke mana harus mencari detail.",
  },
  {
    number: "02",
    title: "Pahami persiapan",
    description:
      "Baca persyaratan dan tenggat dengan lebih teratur sebelum menentukan langkah berikutnya.",
  },
  {
    number: "03",
    title: "Pantau progresmu",
    description:
      "Simpan peluang yang penting dan tandai persiapanmu satu per satu.",
  },
];

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <a className="skip-link" href="#main-content">
            Lewati ke konten
          </a>
          <Brand />
          <nav className="header-nav" aria-label="Navigasi utama">
            <a href="#cara-kerja">Cara kerja</a>
            <Link href="/privasi">Privasi</Link>
          </nav>
          <div className="header-actions">
            <Link className="button button-quiet" href="/login">
              Masuk
            </Link>
            <Link className="button button-primary header-cta" href="/daftar">
              Buat akun <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="hero section-wrap">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Ruang persiapan beasiswa
            </p>
            <h1>
              Katalog beasiswa
              <br />
              <span>untuk mahasiswa.</span>
            </h1>
            <p className="hero-description">
              Cari peluang beasiswa, tinjau persyaratan, dan susun hal yang
              perlu kamu siapkan sebelum mendaftar.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" href="/daftar">
                Mulai persiapan <span aria-hidden="true">→</span>
              </Link>
              <Link className="button button-secondary button-large" href="/demo/">
                Lihat demo aplikasi
              </Link>
            </div>
            <div className="hero-note">
              <span className="note-check" aria-hidden="true">
                ✓
              </span>
              <p>
                Persiapan, bukan pengajuan. Pendaftaran dilakukan di situs
                penyelenggara.
              </p>
            </div>
          </div>

          <div className="hero-art">
            <div className="art-card art-card-main">
              <div className="art-card-top">
                <span className="art-calendar" aria-hidden="true">
                  <span />
                  <span />
                </span>
                <span className="art-status">Ruang persiapan</span>
              </div>
              <div className="art-preview-kicker">
                <span>Informasi</span>
                <strong>Bersumber resmi</strong>
              </div>
              <h2 className="art-preview-title">
                Kenali peluang sebelum mendaftar.
              </h2>
              <p className="art-section-label">Yang bisa kamu pantau</p>
              <div className="art-preview-list">
                {[
                  "Persyaratan dan manfaat",
                  "Tanggal penting",
                  "Progres checklist pribadi",
                ].map((item, index) => (
                  <div className="art-preview-row" key={item}>
                    <span className="art-preview-mark" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="art-preview-text">{item}</span>
                  </div>
                ))}
              </div>
              <div className="art-preview-footer">
                <span>Pendaftaran</span>
                <strong>Di situs penyelenggara</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip" aria-label="Prinsip KarsaBeasiswa">
          <div className="trust-inner">
            <p>Informasi yang membantu kamu melangkah</p>
            <div className="trust-items">
              <span>
                <i className="trust-icon trust-blue" aria-hidden="true">
                  ↗
                </i>
                Bersumber resmi
              </span>
              <span>
                <i className="trust-icon trust-teal" aria-hidden="true">
                  ✓
                </i>
                Persiapan terarah
              </span>
              <span>
                <i className="trust-icon trust-amber" aria-hidden="true">
                  ◷
                </i>
                Tenggat lebih jelas
              </span>
            </div>
          </div>
        </section>

        <section className="how-section section-wrap" id="cara-kerja">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Mulai dari hal yang sederhana</p>
              <h2>
                Temani prosesmu,
                <br />
                bukan menambah beban.
              </h2>
            </div>
            <p className="section-intro">
              KarsaBeasiswa membantu merapikan informasi dan persiapan. Kamu
              tetap memegang kendali atas setiap keputusan dan pendaftaran.
            </p>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <div className="step-rule" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
          <div className="privacy-callout">
            <div className="privacy-symbol" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3 19 6v5c0 4.8-2.9 8.1-7 10-4.1-1.9-7-5.2-7-10V6l7-3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="m9 12 2 2 4-4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <strong>Informasi jelas, data seperlunya.</strong>
              <p>
                Kami tidak meminta dokumen pendaftaran beasiswa. Pelajari cara
                data akun direncanakan untuk digunakan.
              </p>
            </div>
            <Link href="/privasi" className="callout-link">
              Baca privasi <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className="closing-section">
          <div className="closing-inner">
            <div className="closing-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p className="eyebrow">Langkahmu dimulai dari sini</p>
            <h2>
              Kesempatan besar
              <br />
              dimulai dari persiapan.
            </h2>
            <p>
              Pelajari dulu bagaimana KarsaBeasiswa menjaga informasi dan
              privasimu sebelum membuat akun.
            </p>
            <Link className="button button-light button-large" href="/privasi">
              Lihat pemberitahuan privasi <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <Brand />
          <p>Katalog beasiswa dan persiapan mahasiswa.</p>
          <nav aria-label="Navigasi footer">
            <Link href="/privasi">Privasi</Link>
            <a href="#cara-kerja">Cara kerja</a>
          </nav>
          <span className="footer-copyright">
            © {new Date().getFullYear()} KarsaBeasiswa
          </span>
        </div>
      </footer>
    </>
  );
}
