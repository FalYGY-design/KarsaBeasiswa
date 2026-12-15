import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { DEMO_SCHOLARSHIPS } from "@/features/scholarships/demo-data";
import {
  formatBenefit,
  formatScholarshipDate,
} from "@/features/scholarships/types";
import styles from "./home.module.css";

export const metadata: Metadata = {
  title: "Katalog beasiswa untuk mahasiswa | KarsaBeasiswa",
  description:
    "Cari peluang beasiswa, periksa persyaratan, dan simpan persiapan sebelum mendaftar melalui situs penyelenggara.",
  robots: { index: true, follow: true },
};

const demoScholarship = DEMO_SCHOLARSHIPS[0];

const steps = [
  {
    number: "01",
    title: "Periksa beasiswa",
    description:
      "Baca manfaat, persyaratan, jenjang, dan tenggat sebelum menentukan langkah.",
  },
  {
    number: "02",
    title: "Catat persiapan",
    description:
      "Simpan program, centang checklist, dan lihat kembali tenggat dari halaman favorit.",
  },
];

export default function Home() {
  return (
    <>
      <header className={`nav ${styles.landingPage} ${styles.siteHeader}`}>
        <div className={`wrap ${styles.siteHeaderInner} ${styles.wrap}`}>
          <a className="skip-link" href="#main-content">
            Lewati ke konten
          </a>
          <Brand />
          <nav className={styles.headerNav} aria-label="Navigasi utama">
            <a href="#cara-kerja">Persiapan</a>
            <Link href="/privasi/">Privasi</Link>
          </nav>
          <div className={styles.headerActions}>
            <Link className="button button-quiet" href="/login/">
              Masuk
            </Link>
            <Link className="button button-primary" href="/daftar/">
              Daftar akun
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className={styles.landingPage}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={`wrap ${styles.wrap}`}>
            <div className={`hero-text ${styles.heroCopy}`}>
              <h1 className={styles.heroTitle} id="hero-title">
                Katalog beasiswa
                <span>untuk mahasiswa.</span>
              </h1>
              <p className={styles.heroDescription}>
                Cari peluang beasiswa, baca persyaratan dan manfaat, lalu simpan
                persiapan yang ingin kamu pantau.
              </p>
              <div className={styles.heroActions}>
                <Link
                  className="button button-primary button-large"
                  href="/daftar/"
                >
                  Daftar akun
                </Link>
                <Link
                  className="button button-secondary button-large"
                  href="/demo/"
                >
                  Buka katalog demo
                </Link>
              </div>
              <p className={styles.heroNote}>
                Mulai dengan 2 langkah: periksa detail beasiswa, lalu catat
                persiapan.
              </p>
            </div>

            <div className={styles.heroVisual} data-ui="scholarship-preview">
              <div className={styles.heroBackdrop} aria-hidden="true">
                <svg viewBox="0 0 600 440">
                  <defs>
                    <pattern
                      id="hero-checker"
                      width="24"
                      height="24"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M0 0h12v12H0zM12 12h12v12H12z"
                        fill="#2b4c9b"
                      />
                    </pattern>
                  </defs>
                  <path
                    d="M48 0h552v332h-60v108H0V72h48z"
                    fill="url(#hero-checker)"
                  />
                  <path
                    d="M78 40h450v250H78z"
                    fill="none"
                    stroke="#2b4c9b"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <aside
                className={styles.previewCard}
                data-ui="scholarship-preview"
                aria-label="Pratinjau data simulasi"
              >
                <div className={styles.previewTopline}>
                  <span>Data simulasi</span>
                  <span>{demoScholarship.educationLevels.join(", ")}</span>
                </div>
                <p className={styles.previewOrganizer}>
                  {demoScholarship.organizerName}
                </p>
                <h2 className={styles.previewTitle}>{demoScholarship.title}</h2>
                <div className={styles.previewDetails}>
                  <div className={styles.previewDeadline}>
                    <span>Batas waktu</span>
                    <strong>
                      {formatScholarshipDate(demoScholarship.deadlineDate)}
                    </strong>
                  </div>
                  <div className={styles.previewBenefits}>
                    <p className={styles.previewLabel}>Manfaat</p>
                    <ul>
                      {formatBenefit(demoScholarship.benefit)
                        .slice(0, 2)
                        .map((benefit) => (
                          <li key={benefit}>{benefit}</li>
                        ))}
                    </ul>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section
          className={styles.processSection}
          id="cara-kerja"
          aria-labelledby="process-title"
        >
          <div className={`wrap ${styles.wrap}`}>
            <div className={styles.sectionHeading}>
              <h2 id="process-title">Persiapan beasiswa</h2>
              <p className={styles.sectionIntro}>
                Periksa detail program, lalu gunakan favorit dan checklist
                untuk mencatat hal yang perlu disiapkan.
              </p>
            </div>

            <div className={styles.processBody}>
              <div className={styles.stepsList}>
                {steps.map((step) => (
                  <article className={styles.step} key={step.number}>
                    <div>
                      <h3>
                        <span className={styles.stepNumber}>{step.number}</span>
                        {step.title}
                      </h3>
                      <p>{step.description}</p>
                    </div>
                  </article>
                ))}
              </div>

              <aside
                className={styles.checklistPreview}
                data-ui="checklist-preview"
                aria-label="Pratinjau checklist data simulasi"
              >
                <div className={styles.previewTopline}>
                  <span>Checklist</span>
                  <span>Data simulasi</span>
                </div>
                <p className={styles.checklistTitle}>{demoScholarship.title}</p>
                <p className={styles.checklistLabel}>Manfaat</p>
                <ul>
                  {formatBenefit(demoScholarship.benefit).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className={styles.checklistLabel}>Persyaratan</p>
                <ul>
                  {demoScholarship.requirements.slice(0, 2).map((item) => (
                    <li key={item.id}>{item.text}</li>
                  ))}
                </ul>
              </aside>
            </div>

            <aside className={styles.privacyCallout}>
              <div className={styles.privacyCopy}>
                <h3>Data akun dan checklist</h3>
                <p>
                  KarsaBeasiswa tidak meminta atau menyimpan dokumen pendaftaran
                  beasiswa.
                </p>
              </div>
              <Link className={styles.privacyLink} href="/privasi/">
                Baca pemberitahuan privasi
              </Link>
            </aside>

          </div>
        </section>
      </main>

      <footer
        className={`closing ${styles.landingPage} ${styles.closingSection}`}
        aria-labelledby="closing-title"
      >
        <div className={`wrap ${styles.wrap}`}>
          <div className={styles.closingInner}>
            <div className={styles.closingCopy}>
              <h2 id="closing-title">
                Susun persiapan,
                <br />
                lalu tentukan langkahmu.
              </h2>
              <p>Tinjau pemberitahuan privasi sebelum membuat akun.</p>
              <Link
                className="button button-primary button-large"
                href="/daftar/"
              >
                Daftar akun
              </Link>
            </div>
            <div className={styles.closingVisual} aria-hidden="true">
              <svg viewBox="0 0 420 300" role="presentation">
                <defs>
                  <pattern
                    id="closing-checker"
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                  >
                    <path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#2b4c9b" />
                  </pattern>
                </defs>
                <path
                  d="M34 14h372v212h-42v54H14V66h20z"
                  fill="url(#closing-checker)"
                />
                <path
                  d="M78 42h258v184H78z"
                  fill="none"
                  stroke="#2b4c9b"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>

          <div className={styles.footerInner}>
            <Brand />
            <p>Katalog beasiswa dan persiapan mahasiswa.</p>
            <nav aria-label="Navigasi footer">
              <Link href="/privasi/">Privasi</Link>
              <Link href="/login/">Masuk</Link>
              <a href="#cara-kerja">Persiapan</a>
            </nav>
            <span className={styles.footerCopyright}>
              © {new Date().getFullYear()} KarsaBeasiswa
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
