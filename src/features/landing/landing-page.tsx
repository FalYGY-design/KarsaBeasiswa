"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "@/app/home.module.css";
import { ScholarshipFolioSection } from "@/features/landing/scholarship-folio";
import { ScholarshipTransmissionSection } from "@/features/landing/scholarship-transmission";
import { DEMO_SCHOLARSHIPS } from "@/features/scholarships/demo-data";
import {
  formatBenefit,
  formatScholarshipDate,
} from "@/features/scholarships/types";

type FeatureStep = {
  id: string;
  number: string;
  title: string;
  summary: string;
  tag: string;
};

const FEATURES: FeatureStep[] = [
  {
    id: "cari-filter",
    number: "01",
    title: "Cari & Filter",
    summary:
      "Saring peluang berdasarkan jenjang, kategori, dan status pendaftaran yang sedang atau segera dibuka.",
    tag: "Katalog terstruktur",
  },
  {
    id: "simpan-favorit",
    number: "02",
    title: "Simpan Favorit",
    summary:
      "Kumpulkan program yang paling sesuai dengan rencanamu agar mudah dibuka kembali kapan saja.",
    tag: "Daftar prioritas",
  },
  {
    id: "pantau-tenggat",
    number: "03",
    title: "Pantau Tenggat",
    summary:
      "Lihat jadwal penutupan terdekat beserta hitungan sisa hari dari seluruh beasiswa yang kamu simpan.",
    tag: "Jadwal terdekat",
  },
  {
    id: "checklist-syarat",
    number: "04",
    title: "Checklist Syarat",
    summary:
      "Centang kelengkapan persyaratan satu per satu secara privat tanpa mengunggah berkas pribadimu.",
    tag: "Progres pribadi",
  },
];

const PRINCIPLES = [
  {
    number: "01",
    title: "Sumber resmi & jelas",
    description:
      "Setiap data beasiswa mencantumkan penyelenggara, rujukan sumber resmi, dan tanggal pemeriksaan terakhir.",
  },
  {
    number: "02",
    title: "Fokus persiapan, bukan pengajuan",
    description:
      "KarsaBeasiswa membantu kamu menata syarat dan jadwal; pendaftaran tetap dilakukan di situs resmi penyelenggara.",
  },
  {
    number: "03",
    title: "Data pribadi minimal",
    description:
      "Kami tidak meminta KTP, transkrip, atau dokumen pendaftaran. Kamu bisa menghapus akun beserta seluruh progres kapan saja.",
  },
];

// Normalized 0..1 SVG clip-path wave curves (identical command structure for smooth GSAP interpolation)
const WAVE_HIDDEN =
  "M 0 1.24 C 0.28 1.24 0.72 1.24 1 1.24 L 1 1.35 L 0 1.35 Z";
const WAVE_CREST_A_MID =
  "M 0 0.56 C 0.24 0.34 0.72 0.76 1 0.44 L 1 1.35 L 0 1.35 Z";
const WAVE_CREST_A_TOP =
  "M 0 0.14 C 0.32 0.26 0.68 -0.02 1 0.08 L 1 1.35 L 0 1.35 Z";
const WAVE_CREST_B_MID =
  "M 0 0.44 C 0.28 0.76 0.74 0.34 1 0.56 L 1 1.35 L 0 1.35 Z";
const WAVE_CREST_B_TOP =
  "M 0 0.08 C 0.32 -0.02 0.68 0.26 1 0.14 L 1 1.35 L 0 1.35 Z";
const WAVE_FULL =
  "M 0 0 C 0.33 0 0.67 0 1 0 L 1 1.35 L 0 1.35 Z";

const STEP_SCROLL_TARGETS = [0.04, 0.34, 0.65, 0.96];

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height="15"
      viewBox="0 0 16 16"
      width="15"
    >
      <path
        d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      className={styles.brandMark}
      viewBox="0 0 24 24"
      width="22"
      height="22"
    >
      <rect width="24" height="24" rx="6" fill="#2b4c9b" />
      <rect x="4.5" y="4.5" width="6" height="6" rx="1.2" fill="#ffffff" />
      <rect x="13.5" y="4.5" width="6" height="6" rx="1.2" fill="#85d9c8" />
      <rect
        x="4.5"
        y="13.5"
        width="6"
        height="6"
        rx="1.2"
        fill="#eaf0fb"
        opacity="0.5"
      />
      <rect x="13.5" y="13.5" width="6" height="6" rx="1.2" fill="#ffffff" />
    </svg>
  );
}

function FeaturePanelContent({ index }: { index: number }) {
  const sampleFirst = DEMO_SCHOLARSHIPS[0];
  const sampleSecond = DEMO_SCHOLARSHIPS[1];
  const sampleThird = DEMO_SCHOLARSHIPS[2];

  if (index === 0) {
    return (
      <div className={styles.stageCard}>
        <div className={styles.stageTopbar}>
          <span className={styles.stageDotGroup} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={styles.stagePath}>/app/ · Cari beasiswa</span>
          <span className={styles.stageSimTag}>Data simulasi</span>
        </div>
        <div className={styles.stageSearchRow}>
          <div className={styles.stageSearchInput}>
            <span>Cari: &ldquo;Riset&rdquo; atau &ldquo;S1&rdquo;</span>
          </div>
          <div className={styles.stageFilterRow}>
            <span className={styles.stagePillActive}>Sedang dibuka</span>
            <span className={styles.stagePill}>Segera dibuka</span>
            <span className={styles.stagePill}>S1 / S2</span>
          </div>
        </div>
        <div className={styles.stageList}>
          {[sampleFirst, sampleSecond].map((item, idx) => (
            <div className={styles.stageRowCard} key={item.id}>
              <div>
                <span className={styles.stageRowMeta}>
                  {item.category} · {item.educationLevels.join(" / ")}
                </span>
                <strong>{item.title}</strong>
                <p>{formatBenefit(item.benefit)[0]}</p>
              </div>
              <span
                className={
                  idx === 0
                    ? styles.stageBadgeOpen
                    : styles.stageBadgeUpcoming
                }
              >
                {idx === 0 ? "Dibuka" : "Segera dibuka"}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className={styles.stageCard}>
        <div className={styles.stageTopbar}>
          <span className={styles.stageDotGroup} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={styles.stagePath}>/favorit/ · Favorit saya</span>
          <span className={styles.stageSimTag}>Data simulasi</span>
        </div>
        <div className={styles.stageSummaryBar}>
          <strong>2 program tersimpan</strong>
          <span>Siap dipantau dan disiapkan</span>
        </div>
        <div className={styles.stageList}>
          {[sampleFirst, sampleThird].map((item) => (
            <div className={styles.stageRowCard} key={item.id}>
              <div>
                <span className={styles.stageRowMeta}>
                  {item.category} · {item.educationLevels.join(" / ")}
                </span>
                <strong>{item.title}</strong>
                <p>Tenggat {formatScholarshipDate(item.deadlineDate)}</p>
              </div>
              <span className={styles.stageSavedPill}>★ Tersimpan</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className={styles.stageCard}>
        <div className={styles.stageTopbar}>
          <span className={styles.stageDotGroup} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={styles.stagePath}>/deadline/ · Tenggat favorit</span>
          <span className={styles.stageSimTag}>Data simulasi</span>
        </div>
        <div className={styles.stageList}>
          <div className={styles.stageDeadlineRow}>
            <div className={styles.stageCountdownUrgent}>5 hari lagi</div>
            <div>
              <strong>{sampleFirst.title}</strong>
              <p>Tenggat {formatScholarshipDate(sampleFirst.deadlineDate)}</p>
            </div>
          </div>
          <div className={styles.stageDeadlineRow}>
            <div className={styles.stageCountdownNormal}>14 hari lagi</div>
            <div>
              <strong>{sampleSecond.title}</strong>
              <p>Tenggat {formatScholarshipDate(sampleSecond.deadlineDate)}</p>
            </div>
          </div>
          <div className={styles.stageDeadlineRow}>
            <div className={styles.stageCountdownUpcoming}>Dibuka 6 hari</div>
            <div>
              <strong>{sampleThird.title}</strong>
              <p>Tenggat {formatScholarshipDate(sampleThird.deadlineDate)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.stageCard}>
      <div className={styles.stageTopbar}>
        <span className={styles.stageDotGroup} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className={styles.stagePath}>/beasiswa/checklist/</span>
        <span className={styles.stageSimTag}>Data simulasi</span>
      </div>
      <div className={styles.stageChecklistHead}>
        <strong>{sampleFirst.title}</strong>
        <div className={styles.stageProgressMeta}>
          <span>2 dari 3 persyaratan selesai</span>
          <span>67%</span>
        </div>
        <div className={styles.stageProgressTrack} aria-hidden="true">
          <div className={styles.stageProgressFill} />
        </div>
      </div>
      <ul className={styles.stageChecklistItems}>
        {sampleFirst.requirements.map((req, reqIdx) => {
          const isDone = reqIdx < 2;
          return (
            <li
              className={isDone ? styles.stageCheckDone : styles.stageCheckTodo}
              key={req.id}
            >
              <span className={styles.stageCheckBox} aria-hidden="true">
                {isDone ? "✓" : ""}
              </span>
              <span>{req.text.replace(/^Contoh:\s*/i, "")}</span>
            </li>
          );
        })}
      </ul>
      <p className={styles.stagePrivacyFoot}>
        Progres tersimpan privat di akunmu — dokumen pribadi tidak diunggah.
      </p>
    </div>
  );
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stickyRunwayRef = useRef<HTMLDivElement>(null);
  const liquidScrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const stepButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const liquidPillRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const progressDropRef = useRef<HTMLSpanElement>(null);
  const stagePanelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wavePathRefs = useRef<(SVGPathElement | null)[]>([]);
  const blobRefs = useRef<(SVGCircleElement | null)[]>([]);

  const [activeFeature, setActiveFeature] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
        intro
          .from(
            "[data-nav-drop]",
            { yPercent: -100, opacity: 0, duration: 0.42 },
            0.04,
          )
          .from(
            "[data-hero-wordmark]",
            { y: 80, opacity: 0, duration: 0.6 },
            0.08,
          )
          .from(
            "[data-hero-rail]",
            { y: 24, opacity: 0, duration: 0.44, stagger: 0.045 },
            0.22,
          )
          .from(
            "[data-hero-split]",
            { y: 28, opacity: 0, duration: 0.48, stagger: 0.08 },
            0.34,
          );

        gsap.utils.toArray<HTMLElement>("[data-reveal-line]").forEach((line) => {
          gsap.fromTo(
            line,
            { scaleX: 0, transformOrigin: "left center" },
            {
              scaleX: 1,
              duration: 0.7,
              ease: "power2.out",
              scrollTrigger: { trigger: line, start: "top 90%", once: true },
            },
          );
        });

        gsap.utils.toArray<HTMLElement>("[data-fade-scroll]").forEach((el) => {
          gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.48,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 94%", once: true },
          });
        });

        gsap.from("[data-echo-layer]", {
          y: 32,
          opacity: 0,
          duration: 0.62,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "[data-echo-trigger]",
            start: "top 84%",
            once: true,
          },
        });
      });

      // Desktop Scroll-Driven Clean Liquid Choreography (Opsi A)
      mm.add(
        "(min-width: 992px) and (prefers-reduced-motion: no-preference)",
        () => {
          const runway = stickyRunwayRef.current;
          const pill = liquidPillRef.current;
          const progressFill = progressFillRef.current;
          const progressDrop = progressDropRef.current;
          const panels = stagePanelRefs.current;
          const wavePaths = wavePathRefs.current;
          const blobs = blobRefs.current;

          if (!runway) return;

          const getStepY = (stepIndex: number) =>
            stepButtonRefs.current[stepIndex]?.offsetTop ?? 0;
          const getStepHeight = (stepIndex: number) =>
            stepButtonRefs.current[stepIndex]?.offsetHeight ?? 68;

          // Initial desktop liquid state (Step 0 visible, Steps 1..3 hidden below wave)
          if (pill) {
            gsap.set(pill, {
              y: getStepY(0),
              height: getStepHeight(0),
              scaleX: 1,
              scaleY: 1,
              opacity: 1,
            });
          }

          if (progressFill) {
            gsap.set(progressFill, {
              scaleX: 0.25,
              transformOrigin: "left center",
            });
          }
          if (progressDrop) {
            gsap.set(progressDrop, { left: "25%" });
          }

          panels.forEach((panel, idx) => {
            if (!panel) return;
            if (idx === 0) {
              gsap.set(panel, {
                opacity: 1,
                scale: 1,
                y: 0,
                clipPath: "none",
              });
            } else {
              gsap.set(panel, {
                opacity: 1,
                scale: 0.96,
                y: 22,
                clipPath: `url(#karsa-liquid-wave-${idx})`,
              });
            }
          });

          wavePaths.forEach((pathEl) => {
            if (pathEl) {
              gsap.set(pathEl, { attr: { d: WAVE_HIDDEN } });
            }
          });

          // Initial metaball positions (Step 0: filtering spread)
          if (blobs[0]) gsap.set(blobs[0], { attr: { cx: 120, cy: 130, r: 108 } });
          if (blobs[1]) gsap.set(blobs[1], { attr: { cx: 470, cy: 465, r: 122 } });
          if (blobs[2]) gsap.set(blobs[2], { attr: { cx: 485, cy: 145, r: 78 } });
          if (blobs[3]) gsap.set(blobs[3], { attr: { cx: 145, cy: 475, r: 74 } });

          const master = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: runway,
              start: "top top+=84",
              end: "bottom bottom-=36",
              scrub: 1.05,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                const nextIndex =
                  p < 0.19 ? 0 : p < 0.5 ? 1 : p < 0.81 ? 2 : 3;
                setActiveFeature((current) =>
                  current === nextIndex ? current : nextIndex,
                );
              },
            },
          });

          liquidScrollTriggerRef.current = master.scrollTrigger ?? null;

          // Continuous liquid progress fill & droplet across full 3.4s timeline
          if (progressFill) {
            master.to(progressFill, { scaleX: 1, duration: 3.4, ease: "none" }, 0);
          }
          if (progressDrop) {
            master.to(progressDrop, { left: "100%", duration: 3.4, ease: "none" }, 0);
          }

          // Helper to schedule one organic liquid transition (from -> to)
          const addLiquidTransition = (
            fromIdx: number,
            toIdx: number,
            startAt: number,
            alternateCrest: boolean,
          ) => {
            const incomingPanel = panels[toIdx];
            const outgoingPanel = panels[fromIdx];
            const wavePath = wavePaths[toIdx];
            const midCrest = alternateCrest ? WAVE_CREST_B_MID : WAVE_CREST_A_MID;
            const topCrest = alternateCrest ? WAVE_CREST_B_TOP : WAVE_CREST_A_TOP;

            // 1. Liquid wave mask sweep on incoming UI panel (0.76s span)
            if (wavePath) {
              master
                .to(
                  wavePath,
                  {
                    attr: { d: midCrest },
                    duration: 0.34,
                    ease: "sine.in",
                  },
                  startAt,
                )
                .to(
                  wavePath,
                  {
                    attr: { d: topCrest },
                    duration: 0.24,
                    ease: "sine.inOut",
                  },
                  startAt + 0.34,
                )
                .to(
                  wavePath,
                  {
                    attr: { d: WAVE_FULL },
                    duration: 0.18,
                    ease: "power2.out",
                  },
                  startAt + 0.58,
                );
            }

            if (incomingPanel) {
              master.to(
                incomingPanel,
                {
                  y: 0,
                  scale: 1,
                  duration: 0.72,
                  ease: "power2.out",
                },
                startAt + 0.04,
              );
            }

            if (outgoingPanel) {
              master.to(
                outgoingPanel,
                {
                  scale: 0.96,
                  y: -12,
                  opacity: 0.38,
                  duration: 0.7,
                  ease: "power1.inOut",
                },
                startAt + 0.06,
              );
            }

            // 2. Left liquid highlight pill glide with viscous stretch & settle
            if (pill) {
              master
                .to(
                  pill,
                  {
                    y: () => getStepY(toIdx),
                    height: () => getStepHeight(toIdx),
                    duration: 0.66,
                    ease: "power2.inOut",
                  },
                  startAt + 0.04,
                )
                .to(
                  pill,
                  {
                    scaleY: 1.2,
                    scaleX: 0.965,
                    duration: 0.3,
                    ease: "sine.in",
                  },
                  startAt + 0.04,
                )
                .to(
                  pill,
                  {
                    scaleY: 1,
                    scaleX: 1,
                    duration: 0.36,
                    ease: "back.out(1.4)",
                  },
                  startAt + 0.34,
                );
            }
          };

          // Transition 0 -> 1 (Cari & Filter -> Simpan Favorit): metaballs fuse toward center-right
          addLiquidTransition(0, 1, 0.2, false);
          if (blobs[0]) {
            master.to(
              blobs[0],
              { attr: { cx: 285, cy: 265, r: 132 }, duration: 0.78, ease: "sine.inOut" },
              0.2,
            );
          }
          if (blobs[1]) {
            master.to(
              blobs[1],
              { attr: { cx: 365, cy: 330, r: 138 }, duration: 0.78, ease: "sine.inOut" },
              0.2,
            );
          }
          if (blobs[2]) {
            master.to(
              blobs[2],
              { attr: { cx: 345, cy: 215, r: 94 }, duration: 0.78, ease: "sine.inOut" },
              0.2,
            );
          }
          if (blobs[3]) {
            master.to(
              blobs[3],
              { attr: { cx: 210, cy: 375, r: 82 }, duration: 0.78, ease: "sine.inOut" },
              0.2,
            );
          }

          // Transition 1 -> 2 (Simpan Favorit -> Pantau Tenggat): metaballs stretch diagonally like a flowing timeline
          addLiquidTransition(1, 2, 1.24, true);
          if (blobs[0]) {
            master.to(
              blobs[0],
              { attr: { cx: 475, cy: 135, r: 120 }, duration: 0.78, ease: "sine.inOut" },
              1.24,
            );
          }
          if (blobs[1]) {
            master.to(
              blobs[1],
              { attr: { cx: 125, cy: 465, r: 126 }, duration: 0.78, ease: "sine.inOut" },
              1.24,
            );
          }
          if (blobs[2]) {
            master.to(
              blobs[2],
              { attr: { cx: 310, cy: 300, r: 98 }, duration: 0.78, ease: "sine.inOut" },
              1.24,
            );
          }
          if (blobs[3]) {
            master.to(
              blobs[3],
              { attr: { cx: 455, cy: 440, r: 70 }, duration: 0.78, ease: "sine.inOut" },
              1.24,
            );
          }

          // Transition 2 -> 3 (Pantau Tenggat -> Checklist Syarat): calm balanced mint-blue halo
          addLiquidTransition(2, 3, 2.28, false);
          if (blobs[0]) {
            master.to(
              blobs[0],
              { attr: { cx: 145, cy: 165, r: 118 }, duration: 0.78, ease: "sine.inOut" },
              2.28,
            );
          }
          if (blobs[1]) {
            master.to(
              blobs[1],
              { attr: { cx: 450, cy: 435, r: 128 }, duration: 0.78, ease: "sine.inOut" },
              2.28,
            );
          }
          if (blobs[2]) {
            master.to(
              blobs[2],
              { attr: { cx: 445, cy: 165, r: 108 }, duration: 0.78, ease: "sine.inOut" },
              2.28,
            );
          }
          if (blobs[3]) {
            master.to(
              blobs[3],
              { attr: { cx: 185, cy: 440, r: 102 }, duration: 0.78, ease: "sine.inOut" },
              2.28,
            );
          }

          // Hold tail so Step 3 rests smoothly before unsticking
          master.to({}, { duration: 0.34 }, 3.06);

          return () => {
            liquidScrollTriggerRef.current = null;
          };
        },
      );
    }, rootRef);

    return () => {
      liquidScrollTriggerRef.current = null;
      mm.revert();
      ctx.revert();
    };
  }, []);

  function selectFeatureStep(index: number) {
    setActiveFeature(index);
    const trigger = liquidScrollTriggerRef.current;
    if (
      trigger &&
      window.innerWidth >= 992 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const targetY =
        trigger.start +
        (trigger.end - trigger.start) * STEP_SCROLL_TARGETS[index];
      window.scrollTo({
        top: targetY,
        behavior: "smooth",
      });
    }
  }

  return (
    <div className={styles.page} ref={rootRef}>
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>

      <header className={styles.fixedHeader} data-nav-drop>
        <div className={styles.container}>
          <div className={styles.navbarHolder}>
            <Link
              aria-label="KarsaBeasiswa, beranda"
              className={styles.brandLink}
              href="/"
            >
              <BrandMark />
              <span>KarsaBeasiswa</span>
            </Link>

            <nav aria-label="Navigasi utama" className={styles.desktopNav}>
              <div className={styles.navLinkWrapper}>
                <a className={styles.navLink} href="#cara-kerja">
                  Cara Kerja
                </a>
                <div className={styles.navLine} aria-hidden="true" />
              </div>
              <div className={styles.navLinkWrapper}>
                <a className={styles.navLink} href="#panduan">
                  Panduan
                </a>
                <div className={styles.navLine} aria-hidden="true" />
              </div>
              <div className={styles.navLinkWrapper}>
                <Link className={styles.navLink} href="/demo/">
                  Katalog Demo
                </Link>
                <div className={styles.navLine} aria-hidden="true" />
              </div>
              <div className={styles.navLinkWrapper}>
                <Link className={styles.navLink} href="/privasi/">
                  Privasi
                </Link>
                <div className={styles.navLine} aria-hidden="true" />
              </div>
            </nav>

            <div className={styles.navActions}>
              <Link className={styles.navLoginLink} href="/login/">
                Masuk
              </Link>
              <Link
                className={`${styles.pillButton} ${styles.pillButtonPrimary} ${styles.pillButtonCompact}`}
                href="/daftar/"
              >
                <span className={styles.pillTextHolder}>
                  <span className={styles.pillText}>Daftar akun</span>
                  <span className={styles.pillText} aria-hidden="true">
                    Daftar akun
                  </span>
                </span>
              </Link>
              <button
                aria-controls="mobile-nav-drawer"
                aria-expanded={mobileMenuOpen}
                aria-label={
                  mobileMenuOpen
                    ? "Tutup menu navigasi"
                    : "Buka menu navigasi"
                }
                className={styles.menuButton}
                onClick={() => setMobileMenuOpen((open) => !open)}
                type="button"
              >
                <span
                  className={`${styles.menuBars} ${mobileMenuOpen ? styles.menuBarsOpen : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi mobile"
            className={styles.mobileDrawer}
            id="mobile-nav-drawer"
          >
            <div className={styles.container}>
              <a
                className={styles.mobileNavLink}
                href="#cara-kerja"
                onClick={() => setMobileMenuOpen(false)}
              >
                Cara Kerja
              </a>
              <a
                className={styles.mobileNavLink}
                href="#panduan"
                onClick={() => setMobileMenuOpen(false)}
              >
                Panduan
              </a>
              <Link
                className={styles.mobileNavLink}
                href="/demo/"
                onClick={() => setMobileMenuOpen(false)}
              >
                Katalog Demo
              </Link>
              <Link
                className={styles.mobileNavLink}
                href="/privasi/"
                onClick={() => setMobileMenuOpen(false)}
              >
                Privasi
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroAccentCanvas} aria-hidden="true" />
          <div className={`${styles.container} ${styles.heroContainer}`}>
            <div className={styles.heroTop}>
              <div className={styles.wordmarkClip}>
                <h1
                  className={styles.logoHeroText}
                  data-hero-wordmark
                  id="hero-title"
                >
                  KarsaBeasiswa
                </h1>
              </div>

              <div className={styles.heroRails}>
                <div className={styles.heroRailGroup}>
                  <div className={styles.railColumn}>
                    <span className={styles.smallText} data-hero-rail>
                      KATALOG RESMI
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      FILTER JENJANG
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      PANTAU TENGGAT
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      CHECKLIST SYARAT
                    </span>
                  </div>
                  <div className={styles.railColumn}>
                    <span
                      className={`${styles.smallText} ${styles.smallTextMuted}`}
                      data-hero-rail
                    >
                      JENJANG
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      D3 &amp; D4
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      S1 Sarjana
                    </span>
                    <span className={styles.smallText} data-hero-rail>
                      S2 &amp; S3
                    </span>
                  </div>
                </div>

                <div className={styles.railColumnRight}>
                  <Link
                    className={styles.smallLink}
                    data-hero-rail
                    href="/demo/"
                  >
                    Katalog Demo ↗
                  </Link>
                  <Link
                    className={styles.smallLink}
                    data-hero-rail
                    href="/privasi/"
                  >
                    Privasi ↗
                  </Link>
                  <Link
                    className={styles.smallLink}
                    data-hero-rail
                    href="/login/"
                  >
                    Masuk Akun ↗
                  </Link>
                </div>
              </div>
            </div>

            <div className={styles.heroSplit}>
              <div data-hero-split>
                <p className={styles.heroStatement}>
                  Ruang persiapan beasiswa yang rapi untuk mahasiswa Indonesia.
                </p>
              </div>
              <div className={styles.heroSplitRight} data-hero-split>
                <p className={styles.heroLead}>
                  Cari peluang beasiswa dari sumber resmi, pelajari manfaat dan
                  persyaratan, lalu pantau tenggat serta checklist dokumen
                  sebelum mendaftar di situs penyelenggara.
                </p>
                <div className={styles.heroButtonHolder}>
                  <Link
                    className={`${styles.pillButton} ${styles.pillButtonPrimary}`}
                    href="/daftar/"
                  >
                    <span className={styles.pillTextHolder}>
                      <span className={styles.pillText}>Daftar akun</span>
                      <span className={styles.pillText} aria-hidden="true">
                        Daftar akun
                      </span>
                    </span>
                    <ArrowIcon className={styles.pillArrow} />
                  </Link>
                  <Link
                    className={`${styles.pillButton} ${styles.pillButtonSecondary}`}
                    href="/demo/"
                  >
                    <span className={styles.pillTextHolder}>
                      <span className={styles.pillText}>Buka katalog demo</span>
                      <span className={styles.pillText} aria-hidden="true">
                        Buka katalog demo
                      </span>
                    </span>
                    <span className={styles.accentDot} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="about-heading"
          className={styles.section}
          id="tentang"
        >
          <div className={styles.container}>
            <div className={styles.line} data-reveal-line />
            <div className={styles.sectionInside}>
              <div className={styles.gridTitle} data-fade-scroll>
                <div className={styles.gridTitleContainer}>
                  <p className={styles.paragraphTitle}>Tentang KarsaBeasiswa</p>
                  <h2 className={styles.h4Style} id="about-heading">
                    Satu ruang terstruktur untuk menyaring peluang, memahami
                    syarat, dan menjaga tenggat tetap terkendali.
                  </h2>
                </div>
                <p className={styles.sectionSideCopy}>
                  Dirancang khusus untuk tahap persiapan mahasiswa — bukan portal
                  pengajuan berkas. Kamu tetap mendaftar langsung lewat situs
                  resmi penyelenggara.
                </p>
              </div>

              <div className={styles.principlesGrid} data-fade-scroll>
                {PRINCIPLES.map((item) => (
                  <article className={styles.principleItem} key={item.number}>
                    <span className={styles.principleNumber}>{item.number}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="preview-heading"
          className={styles.section}
          id="pratinjau"
        >
          <div className={styles.grayBand}>
            <div className={styles.container}>
              <div className={styles.sectionInside}>
                <div className={styles.gridTitle} data-fade-scroll>
                  <div className={styles.gridTitleContainer}>
                    <p className={styles.paragraphTitle}>
                      Pratinjau katalog · Data simulasi
                    </p>
                    <h2 className={styles.h4Style} id="preview-heading">
                      Tiga contoh program untuk melihat struktur informasi.
                    </h2>
                  </div>
                  <div className={styles.previewIntroSide}>
                    <p className={styles.sectionSideCopy}>
                      Seluruh program di bawah adalah ilustrasi fiktif untuk
                      memperagakan katalog, manfaat, dan tenggat — bukan ajakan
                      mendaftar.
                    </p>
                    <Link className={styles.inlineActionLink} href="/demo/">
                      Jelajahi katalog demo lengkap ↗
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.projectList}>
            {DEMO_SCHOLARSHIPS.map((scholarship, index) => {
              const benefits = formatBenefit(scholarship.benefit);
              return (
                <Link
                  className={styles.projectRow}
                  href={`/demo/detail/?id=${encodeURIComponent(scholarship.id)}`}
                  key={scholarship.id}
                >
                  <div
                    className={styles.projectRowPattern}
                    aria-hidden="true"
                  />
                  <div className={`${styles.container} ${styles.projectMain}`}>
                    <div className={styles.projectTitleCol}>
                      <span className={styles.projectSimPill}>
                        Data simulasi
                      </span>
                      <h3 className={styles.projectTitle}>
                        {scholarship.title}
                      </h3>
                      <p className={styles.projectOrg}>
                        {scholarship.organizerName} ·{" "}
                        {scholarship.educationLevels.join(" / ")}
                      </p>
                    </div>

                    <div className={styles.projectCardCol}>
                      <div className={styles.projectMiniCard}>
                        <div className={styles.projectMiniHead}>
                          <span>Batas simulasi</span>
                          <strong>
                            {formatScholarshipDate(scholarship.deadlineDate)}
                          </strong>
                        </div>
                        <ul>
                          {benefits.slice(0, 2).map((benefit) => (
                            <li key={benefit}>{benefit}</li>
                          ))}
                        </ul>
                        <span className={styles.discoverBadge}>
                          Lihat detail simulasi ↗
                        </span>
                      </div>
                    </div>

                    <div className={styles.projectMetaCol}>
                      <span className={styles.projectCategory}>
                        ( {scholarship.category} )
                      </span>
                      <span className={styles.projectCounter}>
                        {index + 1} / {DEMO_SCHOLARSHIPS.length}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className={styles.section}
          id="cara-kerja"
        >
          {/* SVG clip-path definitions for scroll-driven liquid wave transitions */}
          <svg
            aria-hidden="true"
            className={styles.liquidDefsSvg}
            height="0"
            width="0"
          >
            <defs>
              {[1, 2, 3].map((stepIdx) => (
                <clipPath
                  clipPathUnits="objectBoundingBox"
                  id={`karsa-liquid-wave-${stepIdx}`}
                  key={stepIdx}
                >
                  <path
                    d={WAVE_HIDDEN}
                    ref={(el) => {
                      wavePathRefs.current[stepIdx] = el;
                    }}
                  />
                </clipPath>
              ))}
            </defs>
          </svg>

          <div className={styles.container}>
            <div className={styles.sectionInside}>
              <div className={styles.gridTitle} data-fade-scroll>
                <div className={styles.gridTitleContainer}>
                  <p className={styles.paragraphTitle}>Cara kerja &amp; fitur</p>
                  <h2 className={styles.h4Style} id="features-heading">
                    Empat langkah persiapan sebelum membuka portal penyelenggara.
                  </h2>
                </div>
                <p className={styles.sectionSideCopy}>
                  Gulir untuk mengalir melewati tiap langkah ruang mahasiswa,
                  atau pilih langsung fitur yang ingin kamu lihat.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.stickyServicesHolder} ref={stickyRunwayRef}>
            <div className={styles.stickyServices}>
              <div className={styles.container}>
                <div className={styles.servicesShell}>
                  <div className={styles.servicesTextCol}>
                    <div className={styles.servicesTopRow}>
                      <p className={styles.servicesEyebrow}>
                        FITUR RUANG MAHASISWA
                      </p>
                      <span className={styles.accentBadge}>
                        Langkah {FEATURES[activeFeature].number} / 0
                        {FEATURES.length}
                      </span>
                    </div>

                    <div
                      className={styles.servicesList}
                      role="tablist"
                      aria-label="Fitur utama KarsaBeasiswa"
                    >
                      <div
                        aria-hidden="true"
                        className={styles.liquidHighlightPill}
                        ref={liquidPillRef}
                      />
                      {FEATURES.map((feature, index) => {
                        const isActive = index === activeFeature;
                        return (
                          <button
                            aria-selected={isActive}
                            className={`${styles.serviceButton} ${isActive ? styles.serviceButtonActive : ""}`}
                            key={feature.id}
                            onClick={() => selectFeatureStep(index)}
                            ref={(el) => {
                              stepButtonRefs.current[index] = el;
                            }}
                            role="tab"
                            type="button"
                          >
                            <span className={styles.serviceButtonTitle}>
                              <span className={styles.serviceButtonIndex}>
                                {feature.number}
                              </span>
                              <span>{feature.title}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className={styles.servicesFooterBlock}>
                      <p className={styles.activeFeatureSummary}>
                        {FEATURES[activeFeature].summary}
                      </p>
                      <div
                        className={styles.servicesProgressBar}
                        aria-hidden="true"
                      >
                        <div
                          className={styles.servicesProgressFill}
                          ref={progressFillRef}
                          style={{
                            transform: `scaleX(${(activeFeature + 1) / FEATURES.length})`,
                          }}
                        />
                        <span
                          className={styles.servicesProgressDrop}
                          ref={progressDropRef}
                          style={{
                            left: `${((activeFeature + 1) / FEATURES.length) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    aria-live="polite"
                    className={styles.servicesStageCol}
                    role="tabpanel"
                  >
                    <svg
                      aria-hidden="true"
                      className={styles.liquidBackdropSvg}
                      preserveAspectRatio="xMidYMid slice"
                      viewBox="0 0 600 600"
                    >
                      <defs>
                        <filter
                          colorInterpolationFilters="sRGB"
                          id="karsa-liquid-goo"
                        >
                          <feGaussianBlur
                            in="SourceGraphic"
                            result="blur"
                            stdDeviation="22"
                          />
                          <feColorMatrix
                            in="blur"
                            mode="matrix"
                            result="goo"
                            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
                          />
                        </filter>
                      </defs>
                      <g filter="url(#karsa-liquid-goo)">
                        <circle
                          cx="120"
                          cy="130"
                          fill="#4c7cf0"
                          fillOpacity="0.62"
                          r="108"
                          ref={(el) => {
                            blobRefs.current[0] = el;
                          }}
                        />
                        <circle
                          cx="470"
                          cy="465"
                          fill="#85d9c8"
                          fillOpacity="0.54"
                          r="122"
                          ref={(el) => {
                            blobRefs.current[1] = el;
                          }}
                        />
                        <circle
                          cx="485"
                          cy="145"
                          fill="#6ba2ff"
                          fillOpacity="0.48"
                          r="78"
                          ref={(el) => {
                            blobRefs.current[2] = el;
                          }}
                        />
                        <circle
                          cx="145"
                          cy="475"
                          fill="#38bdf8"
                          fillOpacity="0.4"
                          r="74"
                          ref={(el) => {
                            blobRefs.current[3] = el;
                          }}
                        />
                      </g>
                    </svg>

                    <div className={styles.stageHeaderRow}>
                      <span className={styles.stageMetaTag}>
                        {FEATURES[activeFeature].tag}
                      </span>
                      <span className={styles.stageScrollHint}>
                        Gulir untuk transisi
                      </span>
                    </div>

                    <div className={styles.stageStack}>
                      {FEATURES.map((feature, index) => {
                        const isActive = index === activeFeature;
                        return (
                          <div
                            aria-hidden={!isActive}
                            className={`${styles.stageLayer} ${isActive ? styles.stageLayerActive : ""}`}
                            data-stage-panel={index}
                            key={feature.id}
                            ref={(el) => {
                              stagePanelRefs.current[index] = el;
                            }}
                            style={{ zIndex: index + 1 }}
                          >
                            <FeaturePanelContent index={index} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <ScholarshipFolioSection />

        <ScholarshipTransmissionSection />

        <section
          aria-labelledby="closing-heading"
          className={styles.section}
          id="mulai"
        >
          <div className={styles.container}>
            <div className={styles.sectionInside}>
              <div className={styles.echoBlock} data-echo-trigger>
                <p className={styles.paragraphTitle}>
                  Mulai langkah persiapanmu
                </p>
                <div className={styles.logoEchoHolder} aria-hidden="true">
                  <div
                    className={`${styles.logoEchoHalf} ${styles.logoEchoLayer1}`}
                    data-echo-layer
                  >
                    <span>KarsaBeasiswa</span>
                  </div>
                  <div
                    className={`${styles.logoEchoHalf} ${styles.logoEchoLayer2}`}
                    data-echo-layer
                  >
                    <span>KarsaBeasiswa</span>
                  </div>
                  <div className={styles.logoEchoFull} data-echo-layer>
                    <span>KarsaBeasiswa</span>
                  </div>
                </div>
              </div>

              <div className={styles.closingGrid} data-fade-scroll>
                <article className={styles.privacyPanel}>
                  <p className={styles.paragraphTitle}>
                    Privasi &amp; kendali akun
                  </p>
                  <h3>Tanpa unggah dokumen pendaftaran</h3>
                  <p>
                    KarsaBeasiswa hanya mengelola nama, alamat email, daftar
                    favorit, dan progres checklist pribadimu. Tidak ada pelacak
                    iklan pihak ketiga, dan kamu dapat menghapus akun beserta
                    seluruh data dari halaman Profil kapan saja.
                  </p>
                  <Link className={styles.inlineActionLink} href="/privasi/">
                    Baca pemberitahuan privasi ↗
                  </Link>
                </article>

                <article className={styles.ctaPanel}>
                  <p className={styles.ctaEyebrow}>Daftar langsung</p>
                  <h2 id="closing-heading">
                    Siap menyusun target beasiswamu?
                  </h2>
                  <p>
                    Buat akun langsung tanpa menunggu kode email, lalu mulai
                    simpan peluang dan checklist persyaratanmu.
                  </p>
                  <div className={styles.ctaActions}>
                    <Link
                      className={`${styles.pillButton} ${styles.pillButtonLight}`}
                      href="/daftar/"
                    >
                      <span className={styles.pillTextHolder}>
                        <span className={styles.pillText}>Daftar akun</span>
                        <span className={styles.pillText} aria-hidden="true">
                          Daftar akun
                        </span>
                      </span>
                      <ArrowIcon className={styles.pillArrow} />
                    </Link>
                    <Link className={styles.ctaLoginLink} href="/login/">
                      Sudah punya akun? Masuk ↗
                    </Link>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerWrapper}>
            <div className={styles.footerBrandCol}>
              <Link
                aria-label="KarsaBeasiswa, beranda"
                className={styles.brandLink}
                href="/"
              >
                <BrandMark />
                <span>KarsaBeasiswa</span>
              </Link>
              <p className={styles.footerSummary}>
                Katalog beasiswa dan ruang persiapan mahasiswa Indonesia.
              </p>
              <a
                className={styles.footerContact}
                href="mailto:naufalaingzzss@gmail.com"
              >
                naufalaingzzss@gmail.com ↗
              </a>
            </div>

            <div className={styles.footerColumns}>
              <div className={styles.footerBlock}>
                <p className={styles.footerHeading}>Navigasi</p>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/">
                    Beranda
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <a className={styles.footerLink} href="#cara-kerja">
                    Cara Kerja
                  </a>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <a className={styles.footerLink} href="#panduan">
                    Panduan
                  </a>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/demo/">
                    Katalog Demo
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/privasi/">
                    Privasi
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
              </div>

              <div className={styles.footerBlock}>
                <p className={styles.footerHeading}>Akun</p>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/login/">
                    Masuk
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/daftar/">
                    Daftar akun
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
                <div className={styles.navLinkWrapper}>
                  <Link className={styles.footerLink} href="/lupa-password/">
                    Lupa kata sandi
                  </Link>
                  <div className={styles.navLine} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <span>© {new Date().getFullYear()} KarsaBeasiswa</span>
            <span>Persiapan lebih rapi, peluang lebih dekat.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
