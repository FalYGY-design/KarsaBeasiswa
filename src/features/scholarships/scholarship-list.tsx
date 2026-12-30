"use client";

import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
} from "@/lib/firebase/client";
import {
  loadFavoriteIds,
  loadPublishedScholarships,
} from "@/features/scholarships/data";
import { ScholarshipLogo } from "@/features/scholarships/scholarship-logo";
import {
  deadlineState,
  formatBenefit,
  formatDeadlineCountdown,
  formatScholarshipDate,
  type Scholarship,
  type ScholarshipDeadlineState,
} from "@/features/scholarships/types";
import { DEMO_SCHOLARSHIPS } from "@/features/scholarships/demo-data";

type ListMode = "catalog" | "favorites" | "deadlines" | "archive";
type CatalogStatusFilter = "" | "active" | "upcoming";

const PAGE_COPY: Record<
  ListMode,
  { eyebrow: string; title: string; description: string; empty: string }
> = {
  catalog: {
    eyebrow: "Ruang mahasiswa",
    title: "Cari beasiswa",
    description:
      "Cari peluang yang sedang atau segera dibuka dari sumber resmi, lalu simpan yang ingin kamu pantau.",
    empty:
      "Belum ada beasiswa yang sedang atau segera dibuka saat ini. Periksa kembali nanti.",
  },
  favorites: {
    eyebrow: "Pantau persiapan",
    title: "Beasiswa favorit",
    description: "Daftar peluang yang kamu simpan untuk dibuka kembali.",
    empty: "Belum ada beasiswa favorit. Simpan beasiswa dari katalog.",
  },
  deadlines: {
    eyebrow: "Pantau persiapan",
    title: "Tenggat dari beasiswa favorit",
    description:
      "Beasiswa yang kamu simpan yang sedang atau segera dibuka, diurutkan dari jadwal terdekat.",
    empty:
      "Belum ada tenggat untuk beasiswa favorit yang sedang atau segera dibuka.",
  },
  archive: {
    eyebrow: "Riwayat peluang",
    title: "Arsip beasiswa",
    description:
      "Beasiswa yang telah melewati tenggat tetap dapat dirujuk dari sumbernya.",
    empty: "Belum ada beasiswa berakhir yang tersedia di arsip.",
  },
};

function stateSortRank(state: ScholarshipDeadlineState): number {
  if (state === "active") return 0;
  if (state === "upcoming") return 1;
  if (state === "ended") return 2;
  return 3;
}

export function ScholarshipList({
  mode,
  demoMode = false,
}: {
  mode: ListMode;
  demoMode?: boolean;
}) {
  const [scholarships, setScholarships] = useState<Scholarship[]>(() =>
    demoMode ? DEMO_SCHOLARSHIPS : [],
  );
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [statusFilter, setStatusFilter] = useState<CatalogStatusFilter>("");
  const [invalidCount, setInvalidCount] = useState(0);
  const [isLoading, setIsLoading] = useState(!demoMode);
  const [pendingFavoriteId, setPendingFavoriteId] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async (uid: string) => {
    try {
      const { scholarships: records, invalidCount: rejectedCount } =
        await loadPublishedScholarships();
      const savedIds = await loadFavoriteIds(uid);
      setScholarships(records);
      setFavoriteIds(savedIds);
      setInvalidCount(rejectedCount);
    } catch (loadError) {
      setError(getFirebaseErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (demoMode) return;

    return onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali untuk melanjutkan.");
        setIsLoading(false);
        return;
      }
      void loadData(user.uid);
    });
  }, [demoMode, loadData]);

  const modeScholarships = useMemo(() => {
    const now = new Date();
    return scholarships.filter((scholarship) => {
      const state = deadlineState(
        scholarship.deadlineDate,
        now,
        scholarship.registrationStartDate,
      );
      if (
        mode === "catalog" &&
        !demoMode &&
        state !== "active" &&
        state !== "upcoming"
      ) {
        return false;
      }
      if (mode === "favorites" && !favoriteIds.has(scholarship.id)) {
        return false;
      }
      if (
        mode === "deadlines" &&
        (!favoriteIds.has(scholarship.id) ||
          (state !== "active" && state !== "upcoming"))
      ) {
        return false;
      }
      if (mode === "archive" && state !== "ended") return false;
      return true;
    });
  }, [demoMode, favoriteIds, mode, scholarships]);

  const categories = useMemo(
    () => [...new Set(modeScholarships.map((item) => item.category))].sort(),
    [modeScholarships],
  );
  const educationLevels = useMemo(
    () =>
      [
        ...new Set(modeScholarships.flatMap((item) => item.educationLevels)),
      ].sort(),
    [modeScholarships],
  );
  const visibleScholarships = useMemo(() => {
    const now = new Date();
    const normalizedSearch = search.trim().toLocaleLowerCase("id");
    return modeScholarships
      .filter((scholarship) => {
        const state = deadlineState(
          scholarship.deadlineDate,
          now,
          scholarship.registrationStartDate,
        );
        if (mode === "catalog" && !demoMode && statusFilter && state !== statusFilter) {
          return false;
        }
        if (category && scholarship.category !== category) return false;
        if (
          educationLevel &&
          !scholarship.educationLevels.includes(educationLevel)
        ) {
          return false;
        }
        if (
          normalizedSearch &&
          ![
            scholarship.title,
            scholarship.organizerName,
            scholarship.description,
            scholarship.category,
            ...scholarship.educationLevels,
            ...formatBenefit(scholarship.benefit),
            ...scholarship.requirements.map((requirement) => requirement.text),
          ]
            .join(" ")
            .toLocaleLowerCase("id")
            .includes(normalizedSearch)
        ) {
          return false;
        }
        return true;
      })
      .sort((first, second) => {
        if (mode === "archive") {
          return second.deadlineDate.localeCompare(first.deadlineDate);
        }
        const firstState = deadlineState(
          first.deadlineDate,
          now,
          first.registrationStartDate,
        );
        const secondState = deadlineState(
          second.deadlineDate,
          now,
          second.registrationStartDate,
        );
        const rankDiff = stateSortRank(firstState) - stateSortRank(secondState);
        if (rankDiff !== 0) return rankDiff;
        if (firstState === "upcoming") {
          const firstStart = first.registrationStartDate ?? first.deadlineDate;
          const secondStart =
            second.registrationStartDate ?? second.deadlineDate;
          const startDiff = firstStart.localeCompare(secondStart);
          if (startDiff !== 0) return startDiff;
        }
        return first.deadlineDate.localeCompare(second.deadlineDate);
      });
  }, [
    category,
    demoMode,
    educationLevel,
    mode,
    modeScholarships,
    search,
    statusFilter,
  ]);

  const copy =
    demoMode && mode === "catalog"
      ? {
          ...PAGE_COPY.catalog,
          eyebrow: "Pratinjau interaktif",
          title: "Katalog beasiswa demo",
          description:
            "Cari dan saring tiga program simulasi untuk melihat ringkasan, manfaat, dan persyaratan.",
        }
      : PAGE_COPY[mode];
  const isFiltering =
    search.trim().length > 0 ||
    category.length > 0 ||
    educationLevel.length > 0 ||
    statusFilter.length > 0;
  const catalogCountLabel = demoMode
    ? `${visibleScholarships.length} contoh program`
    : statusFilter === "active"
      ? `${visibleScholarships.length} beasiswa sedang dibuka`
      : statusFilter === "upcoming"
        ? `${visibleScholarships.length} beasiswa segera dibuka`
        : `${visibleScholarships.length} beasiswa tersedia`;

  const results = isLoading ? (
    <p role="status">Memuat beasiswa...</p>
  ) : error && scholarships.length === 0 ? null : visibleScholarships.length ===
    0 ? (
    <div className="notice notice-info scholarship-empty-state" role="status">
      <p>
        {mode === "catalog" && isFiltering
          ? "Tidak ada hasil yang cocok. Coba ubah kata kunci atau filter."
          : copy.empty}
      </p>
      {mode === "favorites" && (
        <Link className="button button-secondary" href="/app/">
          Cari beasiswa
        </Link>
      )}
      {mode === "deadlines" && (
        <Link className="button button-secondary" href="/favorit/">
          Buka beasiswa tersimpan
        </Link>
      )}
    </div>
  ) : (
    <div className="scholarship-grid">
      {visibleScholarships.map((scholarship) => (
        <ScholarshipCard
          demoMode={demoMode}
          key={scholarship.id}
          isFavorite={favoriteIds.has(scholarship.id)}
          isPending={pendingFavoriteId === scholarship.id}
          onToggleFavorite={() => void toggleFavorite(scholarship.id)}
          scholarship={scholarship}
        />
      ))}
    </div>
  );

  async function toggleFavorite(scholarshipId: string) {
    const user = getFirebaseAuth().currentUser;
    if (!user) {
      setError("Sesi akun tidak ditemukan. Masuk kembali untuk melanjutkan.");
      return;
    }

    setError("");
    setPendingFavoriteId(scholarshipId);
    const favoriteRef = doc(
      getFirebaseFirestore(),
      "users",
      user.uid,
      "favorites",
      scholarshipId,
    );
    try {
      if (favoriteIds.has(scholarshipId)) {
        await deleteDoc(favoriteRef);
        setFavoriteIds((current) => {
          const next = new Set(current);
          next.delete(scholarshipId);
          return next;
        });
      } else {
        await setDoc(favoriteRef, {
          scholarshipId,
          createdAt: serverTimestamp(),
        });
        setFavoriteIds((current) => new Set(current).add(scholarshipId));
      }
    } catch (favoriteError) {
      setError(getFirebaseErrorMessage(favoriteError));
    } finally {
      setPendingFavoriteId("");
    }
  }

  return (
    <>
      <div className="scholarship-page-heading">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
      </div>
      {mode === "catalog" && !demoMode && (
        <nav className="scholarship-shortcuts" aria-label="Pintasan beasiswa">
          <Link href="/favorit/">Lihat beasiswa tersimpan</Link>
          <Link href="/deadline/">Lihat tenggat dari favorit</Link>
        </nav>
      )}
      {mode === "catalog" && modeScholarships.length > 0 && (
        <div className="scholarship-search">
          <label htmlFor="scholarship-search-input">
            Cari berdasarkan nama, penyelenggara, manfaat, atau syarat
          </label>
          <input
            id="scholarship-search-input"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Contoh: S2, riset, atau nama penyelenggara"
            type="search"
            value={search}
          />
          <small>Hasil berubah langsung saat kamu mengetik.</small>
        </div>
      )}
      {error && (
        <div className="notice notice-warning" role="alert">
          {error}
          <button
            className="text-button"
            onClick={() => {
              setError("");
              setIsLoading(true);
              const user = getFirebaseAuth().currentUser;
              if (user) {
                void loadData(user.uid);
              } else {
                setError(
                  "Sesi akun tidak ditemukan. Masuk kembali untuk melanjutkan.",
                );
                setIsLoading(false);
              }
            }}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      )}
      {invalidCount > 0 && (
        <div className="notice notice-warning" role="status">
          {invalidCount} data beasiswa tidak ditampilkan karena belum lengkap
          atau perlu diperiksa.
        </div>
      )}
      {mode === "catalog" ? (
        <div
          className={`scholarship-catalog-layout${modeScholarships.length === 0 ? " is-empty" : ""}`}
        >
          {modeScholarships.length > 0 && (
            <aside className="scholarship-filter-panel">
              <h2>Filter beasiswa</h2>
              <p>Sesuaikan pencarianmu</p>
              {!demoMode && (
                <label className="form-field">
                  <span>Status pendaftaran</span>
                  <select
                    onChange={(event) =>
                      setStatusFilter(event.target.value as CatalogStatusFilter)
                    }
                    value={statusFilter}
                  >
                    <option value="">Semua status</option>
                    <option value="active">Sedang dibuka</option>
                    <option value="upcoming">Segera dibuka</option>
                  </select>
                </label>
              )}
              <label className="form-field">
                <span>Kategori</span>
                <select
                  onChange={(event) => setCategory(event.target.value)}
                  value={category}
                >
                  <option value="">Semua kategori</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Jenjang pendidikan</span>
                <select
                  onChange={(event) => setEducationLevel(event.target.value)}
                  value={educationLevel}
                >
                  <option value="">Semua jenjang</option>
                  {educationLevels.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              {isFiltering && (
                <button
                  className="button button-secondary button-full"
                  onClick={() => {
                    setSearch("");
                    setCategory("");
                    setEducationLevel("");
                    setStatusFilter("");
                  }}
                  type="button"
                >
                  Hapus filter
                </button>
              )}
            </aside>
          )}
          <section className="scholarship-results" aria-label="Hasil beasiswa">
            <div className="scholarship-results-heading">
              <p aria-live="polite">{catalogCountLabel}</p>
              <span>
                {demoMode
                  ? "Tenggat hanya untuk simulasi"
                  : "Diurutkan berdasarkan jadwal terdekat"}
              </span>
            </div>
            {results}
          </section>
        </div>
      ) : (
        results
      )}
    </>
  );
}

function ScholarshipCard({
  scholarship,
  isFavorite,
  isPending,
  onToggleFavorite,
  demoMode,
}: {
  scholarship: Scholarship;
  isFavorite: boolean;
  isPending: boolean;
  onToggleFavorite: () => void;
  demoMode: boolean;
}) {
  const now = new Date();
  const state = deadlineState(
    scholarship.deadlineDate,
    now,
    scholarship.registrationStartDate,
  );
  const countdown = demoMode
    ? null
    : formatDeadlineCountdown(
        scholarship.deadlineDate,
        now,
        scholarship.registrationStartDate,
      );
  const benefits = formatBenefit(scholarship.benefit);

  return (
    <article className="scholarship-card">
      <div className="scholarship-card-copy">
        <div className="scholarship-card-meta">
          <span>{scholarship.category}</span>
          <span>{scholarship.educationLevels.join(" / ")}</span>
        </div>
        <div className="scholarship-card-header">
          <ScholarshipLogo
            logoUrl={scholarship.logoUrl}
            organizerName={scholarship.organizerName}
            size="card"
          />
          <div>
            <h2>{scholarship.title}</h2>
            <p className="scholarship-organizer">{scholarship.organizerName}</p>
          </div>
        </div>
        <p>{scholarship.description}</p>
        <p>
          <strong>Manfaat:</strong> {benefits.join(" · ")}
        </p>
      </div>
      <div className="scholarship-card-side">
        <span
          className={`scholarship-deadline-badge${demoMode ? " is-demo" : state === "ended" ? " is-ended" : state === "upcoming" ? " is-upcoming" : ""}`}
        >
          {demoMode
            ? "Data simulasi"
            : state === "ended"
              ? "Berakhir"
              : state === "upcoming"
                ? "Belum dibuka"
                : "Pendaftaran dibuka"}
        </span>
        <p className="scholarship-card-deadline">
          {demoMode ? (
            <>
              Tenggat contoh: {formatScholarshipDate(scholarship.deadlineDate)}
            </>
          ) : state === "upcoming" && scholarship.registrationStartDate ? (
            <>
              Dibuka {formatScholarshipDate(scholarship.registrationStartDate)}
              <br />
              Tenggat {formatScholarshipDate(scholarship.deadlineDate)}
            </>
          ) : (
            <>Tenggat {formatScholarshipDate(scholarship.deadlineDate)}</>
          )}
        </p>
        {countdown && (
          <p className="scholarship-card-countdown">{countdown}</p>
        )}
        <Link
          className="button button-secondary"
          href={
            demoMode
              ? `/demo/detail/?id=${encodeURIComponent(scholarship.id)}`
              : `/beasiswa/detail/?id=${encodeURIComponent(scholarship.id)}`
          }
        >
          {demoMode ? "Lihat contoh detail" : "Lihat detail →"}
        </Link>
        {!demoMode && (
          <button
            className="text-button scholarship-favorite-button"
            aria-label={`${isFavorite ? "Hapus" : "Simpan"} ${scholarship.title} ${isFavorite ? "dari" : "ke"} favorit`}
            aria-pressed={isFavorite}
            disabled={isPending}
            onClick={onToggleFavorite}
            type="button"
          >
            {isPending
              ? "Menyimpan..."
              : isFavorite
                ? "Hapus dari favorit"
                : "Simpan ke favorit"}
          </button>
        )}
      </div>
    </article>
  );
}
