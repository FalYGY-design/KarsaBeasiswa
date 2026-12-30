"use client";

import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StudentShell } from "@/features/auth/student-app";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
} from "@/lib/firebase/client";
import { loadPublishedScholarship } from "@/features/scholarships/data";
import {
  deadlineState,
  formatScholarshipDate,
  type Scholarship,
} from "@/features/scholarships/types";

export function ScholarshipChecklistPage() {
  const [userId, setUserId] = useState("");
  const [scholarship, setScholarship] = useState<Scholarship | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali untuk melanjutkan.");
        setIsLoading(false);
        return;
      }

      setUserId(user.uid);
      void loadChecklist(user.uid);
    });

    async function loadChecklist(uid: string) {
      const scholarshipId = new URLSearchParams(window.location.search).get("id");
      if (!scholarshipId) {
        setError("ID beasiswa tidak tersedia.");
        setIsLoading(false);
        return;
      }

      try {
        const [record, savedChecklist] = await Promise.all([
          loadPublishedScholarship(scholarshipId),
          getDoc(
            doc(
              getFirebaseFirestore(),
              "users",
              uid,
              "checklists",
              scholarshipId,
            ),
          ),
        ]);
        if (!isMounted) return;
        if (!record) {
          setError("Beasiswa tidak ditemukan atau belum dapat ditampilkan.");
          return;
        }

        const validIds = new Set(record.requirements.map((item) => item.id));
        const storedIds = savedChecklist.exists()
          ? savedChecklist.data().checkedRequirementIds
          : [];
        if (
          !Array.isArray(storedIds) ||
          !storedIds.every((id: unknown) => typeof id === "string")
        ) {
          setError("Data checklist tidak valid dan perlu diperiksa.");
          return;
        }
        setScholarship(record);
        setCheckedIds(
          new Set(storedIds.filter((id: string) => validIds.has(id))),
        );
      } catch (loadError) {
        if (isMounted) setError(getFirebaseErrorMessage(loadError));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  async function saveCheckedIds(nextIds: string[]) {
    if (!userId || !scholarship) return;

    setCheckedIds(new Set(nextIds));
    setPendingIds(nextIds);
    setError("");
    setSuccess("");
    setIsSaving(true);
    try {
      await setDoc(
        doc(
          getFirebaseFirestore(),
          "users",
          userId,
          "checklists",
          scholarship.id,
        ),
        {
          scholarshipId: scholarship.id,
          checkedRequirementIds: nextIds,
          updatedAt: serverTimestamp(),
        },
      );
      setPendingIds(null);
      setSuccess("Progres checklist berhasil disimpan.");
    } catch (saveError) {
      setError(getFirebaseErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  const state = scholarship
    ? deadlineState(
        scholarship.deadlineDate,
        new Date(),
        scholarship.registrationStartDate,
      )
    : undefined;
  const isReadOnly = state === "ended";
  const completedCount = scholarship
    ? scholarship.requirements.filter((item) => checkedIds.has(item.id)).length
    : 0;

  return (
    <StudentShell>
      {isLoading ? (
        <p role="status">Memuat checklist...</p>
      ) : error && !scholarship ? (
        <div className="notice notice-warning" role="alert">
          {error}
          <p>
            <Link className="text-link" href="/app/">
              Kembali ke katalog
            </Link>
          </p>
        </div>
      ) : scholarship ? (
        <article className="checklist-page">
          <p className="eyebrow">Persiapan beasiswa</p>
          <h1>Checklist persyaratan</h1>
          {scholarship.requirements.length > 0 && (
            <p className="checklist-instructions">
              Centang persyaratan satu per satu. Perubahan disimpan otomatis.
            </p>
          )}
          <p>
            <Link
              className="text-link"
              href={`/beasiswa/detail/?id=${encodeURIComponent(scholarship.id)}`}
            >
              {scholarship.title}
            </Link>
          </p>
          <p>
            Tenggat: {formatScholarshipDate(scholarship.deadlineDate)}
            {state === "upcoming" && scholarship.registrationStartDate
              ? ` · Dibuka ${formatScholarshipDate(scholarship.registrationStartDate)}`
              : ""}
            {isReadOnly ? " · Beasiswa berakhir; checklist hanya dapat dilihat." : ""}
          </p>
          <div
            className="checklist-progress"
            role="status"
            aria-label={`${completedCount} dari ${scholarship.requirements.length} persyaratan selesai`}
          >
            <strong>
              {completedCount} dari {scholarship.requirements.length} selesai
            </strong>
            <span>Progres persyaratan</span>
            <progress
              aria-label="Persyaratan selesai"
              max={scholarship.requirements.length || 1}
              value={completedCount}
            />
          </div>
          {scholarship.requirements.length === 0 ? (
            <div className="notice notice-info" role="status">
              Daftar persyaratan belum tersedia. Periksa sumber resmi pada detail
              beasiswa.
            </div>
          ) : (
            <ul className="checklist-items">
              {scholarship.requirements.map((requirement) => (
                <li key={requirement.id}>
                  <label>
                    <input
                      checked={checkedIds.has(requirement.id)}
                      disabled={isReadOnly || isSaving}
                      onChange={(event) => {
                        const nextIds = new Set(checkedIds);
                        if (event.target.checked) {
                          nextIds.add(requirement.id);
                        } else {
                          nextIds.delete(requirement.id);
                        }
                        void saveCheckedIds([...nextIds]);
                      }}
                      type="checkbox"
                    />
                    <span>{requirement.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {isSaving && <p role="status">Menyimpan progres...</p>}
          {success && (
            <div className="notice notice-info" role="status">
              {success}
            </div>
          )}
          {error && scholarship && (
            <div className="notice notice-warning" role="alert">
              {error}
              {pendingIds && (
                <button
                  className="text-button"
                  disabled={isSaving}
                  onClick={() => void saveCheckedIds(pendingIds)}
                  type="button"
                >
                  Coba simpan lagi
                </button>
              )}
            </div>
          )}
          <Link className="button button-secondary" href="/app/">
            Kembali ke katalog
          </Link>
        </article>
      ) : null}
    </StudentShell>
  );
}
