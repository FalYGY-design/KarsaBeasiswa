"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StudentShell } from "@/features/auth/student-app";
import { getFirebaseErrorMessage } from "@/lib/firebase/client";
import { loadPublishedScholarship } from "@/features/scholarships/data";
import { getDemoScholarship } from "@/features/scholarships/demo-data";
import { DemoShell } from "@/features/scholarships/demo-shell";
import {
  deadlineState,
  formatBenefit,
  formatScholarshipDate,
  type Scholarship,
} from "@/features/scholarships/types";

export function ScholarshipDetailPage({
  demoMode = false,
}: {
  demoMode?: boolean;
}) {
  const [scholarship, setScholarship] = useState<Scholarship | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function load() {
      const scholarshipId = new URLSearchParams(window.location.search).get("id");
      if (!scholarshipId) {
        setError("ID beasiswa tidak tersedia.");
        setIsLoading(false);
        return;
      }

      try {
        const record = demoMode
          ? getDemoScholarship(scholarshipId)
          : await loadPublishedScholarship(scholarshipId);
        if (!isMounted) return;
        if (!record) {
          setError("Beasiswa tidak ditemukan atau belum dapat ditampilkan.");
          return;
        }
        setScholarship(record);
      } catch (loadError) {
        if (isMounted) setError(getFirebaseErrorMessage(loadError));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void load();
    return () => {
      isMounted = false;
    };
  }, [demoMode]);

  const state = scholarship
    ? deadlineState(
        scholarship.deadlineDate,
        new Date(),
        scholarship.registrationStartDate,
      )
    : undefined;

  const content = (
    <>
      {isLoading ? (
        <p role="status">Memuat detail beasiswa...</p>
      ) : error ? (
        <div className="notice notice-warning" role="alert">
          {error}
          <p>
            <Link className="text-link" href={demoMode ? "/demo/" : "/app/"}>
              {demoMode ? "Kembali ke demo" : "Kembali ke katalog"}
            </Link>
          </p>
        </div>
      ) : scholarship ? (
        <article className="scholarship-detail">
          <Link
            className="button button-secondary"
            href={demoMode ? "/demo/" : "/app/"}
          >
            ← {demoMode ? "Kembali ke demo" : "Kembali ke katalog"}
          </Link>
          <header className="scholarship-detail-header">
            <div>
              <p className="eyebrow">{scholarship.category}</p>
              <h1>{scholarship.title}</h1>
              <p className="scholarship-organizer">
                {scholarship.organizerName} ·{" "}
                {scholarship.educationLevels.join(" / ")}
              </p>
            </div>
            <span
              className={`scholarship-deadline-badge${demoMode ? " is-demo" : state === "ended" ? " is-ended" : state === "upcoming" ? " is-upcoming" : ""}`}
            >
              {demoMode
                ? "DATA SIMULASI"
                : state === "ended"
                  ? "Pendaftaran ditutup"
                  : state === "upcoming"
                    ? "Belum dibuka"
                    : "Pendaftaran dibuka"}
            </span>
          </header>
          <div className="scholarship-detail-layout">
            <div className="scholarship-detail-main">
              <section>
                <h2>Tentang beasiswa</h2>
                <p>{scholarship.description}</p>
                <ul className="scholarship-benefits">
                  {formatBenefit(scholarship.benefit).map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h2>Persyaratan</h2>
                {scholarship.requirements.length > 0 ? (
                  <ol className="scholarship-requirements">
                    {scholarship.requirements.map((requirement) => (
                      <li key={requirement.id}>{requirement.text}</li>
                    ))}
                  </ol>
                ) : (
                  <p>Persyaratan belum tersedia. Periksa sumber resmi di bawah.</p>
                )}
                <p className="scholarship-privacy-note">
                  {demoMode
                    ? "Informasi ini hanya ilustrasi; tidak ada data yang disimpan."
                    : "Checklist disimpan di akunmu. Dokumen pribadi tidak diunggah ke KarsaBeasiswa."}
                </p>
              </section>
            </div>
            <aside className="scholarship-detail-aside">
              <section className="scholarship-deadline-card">
                <p className="eyebrow">
                  {demoMode ? "TENGGAT SIMULASI" : "BATAS PENDAFTARAN"}
                </p>
                <h2>{formatScholarshipDate(scholarship.deadlineDate)}</h2>
                <p>
                  {demoMode
                    ? "Tanggal ini hanya contoh dan bukan jadwal pendaftaran."
                    : state === "ended"
                      ? "Pendaftaran telah ditutup."
                      : state === "upcoming" &&
                          scholarship.registrationStartDate
                        ? `Pendaftaran mulai ${formatScholarshipDate(scholarship.registrationStartDate)}. Checklist bisa disiapkan lebih dulu.`
                      : "Periksa kembali waktu dan syarat di situs resmi."}
                </p>
                {demoMode ? (
                  <Link className="button button-primary button-full" href="/demo/">
                    Lihat katalog demo
                  </Link>
                ) : (
                  <>
                    <Link
                      className="button button-primary button-full"
                      href={`/beasiswa/checklist?id=${encodeURIComponent(scholarship.id)}`}
                    >
                      Buka checklist
                    </Link>
                    {state === "active" && scholarship.applicationUrl ? (
                      <a
                        className="button button-secondary button-full"
                        href={scholarship.applicationUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Buka pendaftaran resmi ↗
                      </a>
                    ) : state === "active" ? (
                      <p className="scholarship-closed-note">
                        Tautan pendaftaran belum tersedia. Periksa kanal resmi
                        penyelenggara sebelum mendaftar.
                      </p>
                    ) : (
                      <p className="scholarship-closed-note">
                        {state === "upcoming" &&
                        scholarship.registrationStartDate
                          ? `Pendaftaran belum dibuka. Mulai ${formatScholarshipDate(scholarship.registrationStartDate)}.`
                          : scholarship.officialSourceUrl
                            ? "Periode ini berakhir. Kunjungi sumber resmi untuk informasi siklus berikutnya."
                            : "Periode ini berakhir. Tautan sumber resmi belum tersedia."}
                      </p>
                    )}
                  </>
                )}
              </section>
              {demoMode ? (
                <section className="scholarship-source">
                  <h2>Catatan demo</h2>
                  <p>
                    Nama program, penyelenggara, manfaat, persyaratan, dan
                    tanggal di halaman ini adalah ilustrasi fiktif. Tidak ada
                    pendaftaran yang dapat dilakukan.
                  </p>
                </section>
              ) : (
                <section className="scholarship-source">
                  <h2>Cek langsung ke sumbernya</h2>
                  <p>
                    Persyaratan dan jadwal mengikuti informasi penyelenggara.
                    Pastikan kembali sebelum mendaftar.
                  </p>
                  {scholarship.officialSourceUrl ? (
                    <a
                      className="button button-secondary button-full"
                      href={scholarship.officialSourceUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Situs penyelenggara ↗
                    </a>
                  ) : (
                    <p>
                      Tautan sumber resmi belum tersedia. Pastikan informasi
                      melalui kanal resmi penyelenggara.
                    </p>
                  )}
                  <p className="scholarship-source-updated">
                    Diperiksa{" "}
                    {formatScholarshipDate(scholarship.sourceUpdatedAt)}
                  </p>
                </section>
              )}
            </aside>
          </div>
        </article>
      ) : null}
    </>
  );

  return demoMode ? (
    <DemoShell>
      <div className="demo-disclaimer" role="note">
        <span className="demo-disclaimer-label">DATA SIMULASI</span>
        <p>
          Informasi ini fiktif untuk demo. Tidak ada pendaftaran nyata dan
          tanggalnya bukan tenggat resmi.
        </p>
      </div>
      {content}
    </DemoShell>
  ) : (
    <StudentShell>{content}</StudentShell>
  );
}
