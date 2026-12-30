"use client";

import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
} from "@/lib/firebase/client";
import { AdminShell, useAdminContext } from "@/features/admin/admin-shell";
import { ScholarshipLogo } from "@/features/scholarships/scholarship-logo";
import {
  deadlineState,
  formatScholarshipDate,
  type ScholarshipRequirement,
} from "@/features/scholarships/types";

type SubmissionRecord = {
  id: string;
  type: "create" | "update" | "delete";
  targetScholarshipId: string;
  status: "pending_review" | "changes_requested" | "approved";
  submittedByUid: string;
  proposedData: Record<string, unknown> | null;
  lastReviewNote?: string;
};

type ReviewEventRecord = {
  id: string;
  action: string;
  actorRoleAtTime: string;
  note?: string;
  createdAtMs: number;
};

const STANDARD_EDUCATION_LEVELS = [
  "D3",
  "D4",
  "S1",
  "S2",
  "S3",
  "Profesi",
] as const;

const CATEGORY_SUGGESTIONS = [
  "Prestasi",
  "Riset",
  "Teknologi",
  "Pendidikan",
  "Afirmasi",
  "Internasional",
  "Umum",
] as const;

const MAX_REQUIREMENTS = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSubmission(
  id: string,
  value: unknown,
): SubmissionRecord | null {
  if (!isRecord(value) || !isRecord(value.proposedData)) return null;
  if (
    !["create", "update", "delete"].includes(String(value.type)) ||
    !["pending_review", "changes_requested", "approved"].includes(
      String(value.status),
    ) ||
    typeof value.targetScholarshipId !== "string" ||
    typeof value.submittedByUid !== "string"
  ) {
    return null;
  }
  const lastReviewNote =
    typeof value.lastReviewNote === "string" && value.lastReviewNote.trim()
      ? value.lastReviewNote.trim()
      : undefined;
  return {
    id,
    type: value.type as SubmissionRecord["type"],
    targetScholarshipId: value.targetScholarshipId,
    status: value.status as SubmissionRecord["status"],
    submittedByUid: value.submittedByUid,
    proposedData: value.proposedData,
    ...(lastReviewNote ? { lastReviewNote } : {}),
  };
}

function parseReviewEvent(
  id: string,
  value: unknown,
): ReviewEventRecord | null {
  if (!isRecord(value) || typeof value.action !== "string") return null;
  const createdAtMs =
    value.createdAt instanceof Timestamp ? value.createdAt.toMillis() : 0;
  const note =
    typeof value.note === "string" && value.note.trim()
      ? value.note.trim()
      : undefined;
  return {
    id,
    action: value.action,
    actorRoleAtTime: String(value.actorRoleAtTime ?? ""),
    ...(note ? { note } : {}),
    createdAtMs,
  };
}

const SUBMISSION_TYPE_LABELS: Record<SubmissionRecord["type"], string> = {
  create: "Beasiswa baru",
  update: "Perubahan beasiswa",
  delete: "Penarikan beasiswa",
};

const SUBMISSION_STATUS_LABELS: Record<SubmissionRecord["status"], string> = {
  pending_review: "Menunggu tinjauan",
  changes_requested: "Perlu perbaikan",
  approved: "Disetujui",
};

const REVIEW_EVENT_ACTION_LABELS: Record<string, string> = {
  submitted: "Diajukan untuk tinjauan",
  resubmitted: "Dikirim ulang setelah perbaikan",
  changes_requested: "Diminta perbaikan",
  approved: "Disetujui",
};

const REVIEW_FIELD_LABELS: Record<string, string> = {
  title: "Nama beasiswa",
  organizerName: "Penyelenggara",
  logoUrl: "Logo penyelenggara",
  description: "Deskripsi",
  benefit: "Manfaat",
  requirements: "Persyaratan",
  category: "Kategori",
  educationLevels: "Jenjang pendidikan",
  registrationStartDate: "Mulai pendaftaran",
  deadlineDate: "Tenggat pendaftaran",
  officialSourceUrl: "Sumber resmi",
  applicationUrl: "Tautan pendaftaran",
  sourceUpdatedAt: "Terakhir diperiksa",
};

const REVIEW_FIELD_ORDER = Object.keys(REVIEW_FIELD_LABELS);

const REVIEW_LINK_LABELS: Record<string, string> = {
  logoUrl: "Lihat logo ↗",
  officialSourceUrl: "Buka sumber resmi ↗",
  applicationUrl: "Buka tautan pendaftaran ↗",
};

function submissionTitle(submission: SubmissionRecord) {
  const title = submission.proposedData?.title;
  return typeof title === "string" && title.trim()
    ? title
    : submission.type === "delete"
      ? "Permintaan penarikan beasiswa"
      : "Pengajuan beasiswa";
}

function publicationStateLabel(state: string) {
  if (state === "published") return "Terbit";
  if (state === "withdrawn") return "Ditarik";
  if (state === "draft") return "Draf";
  return "Perlu diperiksa";
}

function userRoleLabel(role: string) {
  if (role === "super_admin") return "Admin Utama";
  if (role === "scholarship_editor") return "Admin pengelola";
  if (role === "student") return "Mahasiswa";
  return "Akses belum dikenali";
}

function formatReviewValue(field: string, value: unknown) {
  if (field === "requirements" && Array.isArray(value)) {
    const items = value.flatMap((item) =>
      isRecord(item) && typeof item.text === "string" ? [item.text] : [],
    );
    return items.length > 0 ? items.join(" · ") : "Belum ada persyaratan";
  }
  if (field === "benefit" && isRecord(value)) {
    const benefits = Object.entries(value)
      .map(([label, item]) => `${label}: ${String(item)}`)
      .join(" · ");
    return benefits || "Tidak tersedia";
  }
  if (Array.isArray(value)) {
    const items = value.filter(
      (item): item is string => typeof item === "string",
    );
    return items.length > 0 ? items.join(" · ") : "Tidak tersedia";
  }
  if (
    field === "registrationStartDate" ||
    field === "deadlineDate" ||
    field === "sourceUpdatedAt"
  ) {
    return typeof value === "string" && isValidIsoDate(value)
      ? formatScholarshipDate(value)
      : "Belum ditentukan";
  }
  return typeof value === "string" && value.trim()
    ? value
    : "Tidak tersedia";
}

function formatEventTime(createdAtMs: number): string {
  if (!createdAtMs) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Makassar",
  }).format(new Date(createdAtMs));
}

function todayMakassarIsoDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function createNextRequirementId(existing: ScholarshipRequirement[]): string {
  const usedIds = new Set(existing.map((item) => item.id));
  let counter = existing.length + 1;
  while (usedIds.has(`req-${counter}`)) {
    counter += 1;
  }
  return `req-${counter}`;
}

export function AdminDashboardPage() {
  return (
    <AdminShell>
      <AdminDashboard />
    </AdminShell>
  );
}

function AdminDashboard() {
  const { uid, role } = useAdminContext();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [scholarships, setScholarships] = useState<
    {
      id: string;
      title: string;
      publicationState: string;
      deadlineDate: string;
      registrationStartDate: string;
    }[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const db = getFirebaseFirestore();
      const submissionQuery =
        role === "super_admin"
          ? collection(db, "scholarshipSubmissions")
          : query(
              collection(db, "scholarshipSubmissions"),
              where("submittedByUid", "==", uid),
            );
      const [submissionSnapshot, scholarshipSnapshot] = await Promise.all([
        getDocs(submissionQuery),
        getDocs(collection(db, "scholarships")),
      ]);
      const parsedSubmissions = submissionSnapshot.docs.flatMap((item) => {
        const parsed = parseSubmission(item.id, item.data());
        return parsed ? [parsed] : [];
      });
      setSubmissions(parsedSubmissions);
      setScholarships(
        scholarshipSnapshot.docs.map((item) => ({
          id: item.id,
          title: String(item.data().title ?? "Beasiswa tanpa nama"),
          publicationState: String(item.data().publicationState ?? "unknown"),
          deadlineDate: String(item.data().deadlineDate ?? ""),
          registrationStartDate: String(
            item.data().registrationStartDate ?? "",
          ),
        })),
      );
    } catch (loadError) {
      setError(getFirebaseErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [role, uid]);

  useEffect(() => {
    return onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali.");
        setIsLoading(false);
        return;
      }
      void load();
    });
  }, [load]);

  const activeCount = scholarships.filter(
    (scholarship) =>
      scholarship.publicationState === "published" &&
      deadlineState(
        scholarship.deadlineDate,
        new Date(),
        scholarship.registrationStartDate || undefined,
      ) === "active",
  ).length;
  const pendingCount = submissions.filter(
    (submission) => submission.status === "pending_review",
  ).length;
  const attentionSubmissions = submissions.filter(
    (submission) => submission.status !== "approved",
  );

  return (
    <>
      <p className="eyebrow">Area pengelolaan</p>
      <h1>Dashboard admin</h1>
      <p>
        Pantau informasi beasiswa dan jaga data tetap akurat serta relevan.
      </p>
      <Link className="button button-primary" href="/admin/beasiswa/baru/">
        + Tambah beasiswa
      </Link>
      {isLoading ? (
        <p role="status">Memuat data pengelolaan...</p>
      ) : error ? (
        <div className="notice notice-warning" role="alert">
          <p>{error}</p>
          <button
            className="button button-secondary"
            onClick={() => {
              if (!getFirebaseAuth().currentUser) {
                setError("Sesi akun tidak ditemukan. Masuk kembali.");
                return;
              }
              void load();
            }}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          <div className="admin-metrics" aria-label="Ringkasan beasiswa">
            <article>
              <strong>{scholarships.length}</strong>
              <h2>Total informasi</h2>
              <p>Data beasiswa dalam pengelolaan</p>
            </article>
            <article>
              <strong>{activeCount}</strong>
              <h2>Sedang dibuka</h2>
              <p>Tampil di pencarian aktif</p>
            </article>
            <article>
              <strong>{pendingCount}</strong>
              <h2>Menunggu tinjauan</h2>
              <p>Perlu ditindaklanjuti</p>
            </article>
          </div>
          <section>
            <h2>Perlu perhatian</h2>
            {attentionSubmissions.length === 0 ? (
              <p>Tidak ada pengajuan yang perlu ditindaklanjuti.</p>
            ) : (
              <ul className="admin-record-list">
                {attentionSubmissions.map((submission) => (
                  <li key={submission.id}>
                    <div className="admin-record-main">
                      <strong>{submissionTitle(submission)}</strong>
                      <span className="admin-record-meta">
                        {SUBMISSION_TYPE_LABELS[submission.type]} ·{" "}
                        {SUBMISSION_STATUS_LABELS[submission.status]}
                      </span>
                      {submission.status === "changes_requested" &&
                        submission.lastReviewNote && (
                          <p className="admin-review-note">
                            <strong>Catatan perbaikan:</strong>{" "}
                            {submission.lastReviewNote}
                          </p>
                        )}
                    </div>
                    <div className="scholarship-card-actions">
                      {submission.status === "pending_review" &&
                        role === "super_admin" && (
                          <Link
                            className="text-link"
                            href={`/admin/tinjauan/detail/?id=${encodeURIComponent(submission.id)}`}
                          >
                            Tinjau pengajuan
                          </Link>
                        )}
                      {submission.status === "changes_requested" &&
                        submission.submittedByUid === uid &&
                        (submission.type === "create" ||
                          submission.type === "update") && (
                          <Link
                            className="text-link"
                            href={`/admin/beasiswa/baru/?submission=${encodeURIComponent(submission.id)}`}
                          >
                            Perbaiki pengajuan
                          </Link>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2>Versi beasiswa tersimpan</h2>
            {scholarships.length === 0 ? (
              <p>Belum ada beasiswa yang disimpan.</p>
            ) : (
              <ul className="admin-record-list">
                {scholarships.map((scholarship) => {
                  const hasPendingSubmission = submissions.some(
                    (submission) =>
                      submission.targetScholarshipId === scholarship.id &&
                      submission.status === "pending_review",
                  );
                  return (
                    <li key={scholarship.id}>
                      <span>{scholarship.title}</span>
                      <span>
                        {publicationStateLabel(scholarship.publicationState)}
                      </span>
                      {scholarship.publicationState === "published" && (
                        <>
                          {hasPendingSubmission ? (
                            <span>Menunggu tinjauan</span>
                          ) : (
                            <Link
                              className="text-link"
                              href={`/admin/beasiswa/ubah/?id=${encodeURIComponent(scholarship.id)}`}
                            >
                              Ajukan perubahan
                            </Link>
                          )}
                          <DeleteScholarshipRequest
                            scholarshipId={scholarship.id}
                            title={scholarship.title}
                            uid={uid}
                            role={role}
                            existingSubmission={submissions.find(
                              (submission) =>
                                submission.targetScholarshipId ===
                                  scholarship.id &&
                                submission.type === "delete" &&
                                submission.status === "changes_requested" &&
                                submission.submittedByUid === uid,
                            )}
                            hasPendingSubmission={hasPendingSubmission}
                          />
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}

type ScholarshipFormValues = {
  title: string;
  organizerName: string;
  logoUrl: string;
  description: string;
  benefit: string;
  requirements: ScholarshipRequirement[];
  category: string;
  selectedEducationLevels: string[];
  customEducationLevels: string;
  registrationStartDate: string;
  deadlineDate: string;
  officialSourceUrl: string;
  applicationUrl: string;
  sourceUpdatedAt: string;
};

function createEmptyForm(): ScholarshipFormValues {
  return {
    title: "",
    organizerName: "",
    logoUrl: "",
    description: "",
    benefit: "",
    requirements: [{ id: "req-1", text: "" }],
    category: "",
    selectedEducationLevels: [],
    customEducationLevels: "",
    registrationStartDate: "",
    deadlineDate: "",
    officialSourceUrl: "",
    applicationUrl: "",
    sourceUpdatedAt: todayMakassarIsoDate(),
  };
}

function formValuesFromData(data: Record<string, unknown>): ScholarshipFormValues {
  const requirements = Array.isArray(data.requirements)
    ? data.requirements.flatMap((item) =>
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.text === "string"
          ? [{ id: item.id.trim(), text: item.text }]
          : [],
      )
    : [];

  const rawLevels = Array.isArray(data.educationLevels)
    ? data.educationLevels
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  const standardSet = new Set<string>(STANDARD_EDUCATION_LEVELS);
  const selectedEducationLevels = rawLevels.filter((level) =>
    standardSet.has(level),
  );
  const customLevels = rawLevels.filter((level) => !standardSet.has(level));

  return {
    title: String(data.title ?? ""),
    organizerName: String(data.organizerName ?? ""),
    logoUrl: String(data.logoUrl ?? ""),
    description: String(data.description ?? ""),
    benefit: formatBenefitInput(data.benefit),
    requirements:
      requirements.length > 0 ? requirements : [{ id: "req-1", text: "" }],
    category: String(data.category ?? ""),
    selectedEducationLevels,
    customEducationLevels: customLevels.join(", "),
    registrationStartDate: String(data.registrationStartDate ?? ""),
    deadlineDate: String(data.deadlineDate ?? ""),
    officialSourceUrl: String(data.officialSourceUrl ?? ""),
    applicationUrl: String(data.applicationUrl ?? ""),
    sourceUpdatedAt: String(data.sourceUpdatedAt ?? ""),
  };
}

export function NewScholarshipPage() {
  return (
    <AdminShell>
      <ScholarshipSubmissionForm />
    </AdminShell>
  );
}

export function EditScholarshipPage() {
  return (
    <AdminShell>
      <ScholarshipSubmissionForm editMode />
    </AdminShell>
  );
}

function ScholarshipSubmissionForm({ editMode = false }: { editMode?: boolean }) {
  const { uid, role } = useAdminContext();
  const [values, setValues] = useState<ScholarshipFormValues>(() =>
    createEmptyForm(),
  );
  const [submissionId, setSubmissionId] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [submissionType, setSubmissionType] = useState<"create" | "update">(
    editMode ? "update" : "create",
  );
  const [targetScholarshipId, setTargetScholarshipId] = useState("");
  const [baseData, setBaseData] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (!user || user.uid !== uid) {
        setError("Sesi akun tidak ditemukan. Masuk kembali.");
        setIsLoading(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const editSubmissionId = params.get("submission");
      const scholarshipId = editMode ? params.get("id") : null;
      if (!editSubmissionId && !scholarshipId) {
        if (editMode) setError("ID beasiswa tidak tersedia untuk perubahan.");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      void (async () => {
        try {
          if (editSubmissionId) {
            const snapshot = await getDoc(
              doc(
                getFirebaseFirestore(),
                "scholarshipSubmissions",
                editSubmissionId,
              ),
            );
            const submission = snapshot.exists()
              ? parseSubmission(snapshot.id, snapshot.data())
              : null;
            if (
              !submission ||
              submission.submittedByUid !== uid ||
              submission.status !== "changes_requested" ||
              (submission.type !== "create" && submission.type !== "update")
            ) {
              throw new Error(
                "Pengajuan ini tidak tersedia untuk diperbaiki dari akunmu.",
              );
            }
            if (!submission.proposedData) {
              throw new Error("Data pengajuan tidak lengkap.");
            }
            if (isMounted) {
              setValues(formValuesFromData(submission.proposedData));
              setBaseData(submission.proposedData);
              setSubmissionId(editSubmissionId);
              setReviewNote(submission.lastReviewNote ?? "");
              setSubmissionType(submission.type);
              setTargetScholarshipId(submission.targetScholarshipId);
            }
            return;
          }

          if (!scholarshipId) {
            throw new Error("ID beasiswa tidak tersedia untuk perubahan.");
          }
          const snapshot = await getDoc(
            doc(getFirebaseFirestore(), "scholarships", scholarshipId),
          );
          if (
            !snapshot.exists() ||
            snapshot.data().publicationState !== "published"
          ) {
            throw new Error("Versi beasiswa terbit tidak ditemukan.");
          }
          const data = snapshot.data();
          if (isMounted) {
            setValues(formValuesFromData(data));
            setBaseData(data);
            setTargetScholarshipId(scholarshipId);
            setSubmissionType("update");
          }
        } catch (loadError) {
          if (isMounted) setError(getFirebaseErrorMessage(loadError));
        } finally {
          if (isMounted) setIsLoading(false);
        }
      })();
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [editMode, uid]);

  function setField<K extends keyof ScholarshipFormValues>(
    key: K,
    value: ScholarshipFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateRequirementText(index: number, text: string) {
    setValues((current) => ({
      ...current,
      requirements: current.requirements.map((item, itemIndex) =>
        itemIndex === index ? { ...item, text } : item,
      ),
    }));
  }

  function addRequirement() {
    setValues((current) => {
      if (current.requirements.length >= MAX_REQUIREMENTS) return current;
      const nextId = createNextRequirementId(current.requirements);
      return {
        ...current,
        requirements: [...current.requirements, { id: nextId, text: "" }],
      };
    });
  }

  function removeRequirement(index: number) {
    setValues((current) => {
      if (current.requirements.length <= 1) return current;
      return {
        ...current,
        requirements: current.requirements.filter(
          (_, itemIndex) => itemIndex !== index,
        ),
      };
    });
  }

  function toggleEducationLevel(level: string) {
    setValues((current) => {
      const exists = current.selectedEducationLevels.includes(level);
      const nextSelected = exists
        ? current.selectedEducationLevels.filter((item) => item !== level)
        : [...current.selectedEducationLevels, level];
      return { ...current, selectedEducationLevels: nextSelected };
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (isSubmitted) return;

    const requirements: ScholarshipRequirement[] = [];
    const seenIds = new Set<string>();
    for (const item of values.requirements) {
      const id = item.id.trim();
      const text = item.text.trim();
      if (!text) continue;
      if (!id || seenIds.has(id)) {
        setError("Terjadi duplikasi ID persyaratan. Muat ulang form lalu coba lagi.");
        return;
      }
      seenIds.add(id);
      requirements.push({ id, text });
    }
    if (requirements.length === 0) {
      setError("Tambahkan minimal satu persyaratan dari sumber resmi.");
      return;
    }
    if (requirements.length > MAX_REQUIREMENTS) {
      setError(`Maksimal ${MAX_REQUIREMENTS} persyaratan per beasiswa.`);
      return;
    }

    const customLevels = values.customEducationLevels
      .split(",")
      .map((level) => level.trim())
      .filter(Boolean);
    const levels = Array.from(
      new Set([...values.selectedEducationLevels, ...customLevels]),
    );

    const sourceUpdatedAt = values.sourceUpdatedAt.trim();
    const deadlineDate = values.deadlineDate.trim();
    const registrationStartDate = values.registrationStartDate.trim();
    if (!isValidIsoDate(sourceUpdatedAt) || !isValidIsoDate(deadlineDate)) {
      setError(
        "Tanggal pemeriksaan sumber dan tenggat harus dalam format YYYY-MM-DD.",
      );
      return;
    }
    if (registrationStartDate && !isValidIsoDate(registrationStartDate)) {
      setError("Tanggal mulai harus dalam format YYYY-MM-DD.");
      return;
    }
    if (registrationStartDate && registrationStartDate > deadlineDate) {
      setError(
        "Tanggal mulai pendaftaran harus sebelum atau sama dengan tenggat.",
      );
      return;
    }
    const officialSourceUrl = values.officialSourceUrl.trim();
    const applicationUrl = values.applicationUrl.trim();
    const logoUrl = values.logoUrl.trim();
    if (
      (officialSourceUrl && !isHttpsUrl(officialSourceUrl)) ||
      (applicationUrl && !isHttpsUrl(applicationUrl))
    ) {
      setError("URL sumber dan pendaftaran harus menggunakan HTTPS jika diisi.");
      return;
    }
    if (levels.length === 0) {
      setError("Pilih minimal satu jenjang pendidikan.");
      return;
    }
    if (logoUrl && !isHttpsUrl(logoUrl)) {
      setError("URL logo harus menggunakan HTTPS.");
      return;
    }

    setIsSubmitting(true);
    try {
      const db = getFirebaseFirestore();
      const existingSubmission = submissionId
        ? await getDoc(doc(db, "scholarshipSubmissions", submissionId))
        : null;
      const existingSubmissionData = existingSubmission?.data();
      if (
        submissionId &&
        (!existingSubmission?.exists() ||
          existingSubmissionData?.submittedByUid !== uid ||
          existingSubmissionData?.status !== "changes_requested" ||
          existingSubmissionData?.type !== submissionType)
      ) {
        throw new Error(
          "Pengajuan sudah berubah dan tidak dapat dikirim ulang.",
        );
      }
      const scholarshipId = submissionId
        ? existingSubmissionData?.targetScholarshipId
        : targetScholarshipId || doc(collection(db, "scholarships")).id;
      if (typeof scholarshipId !== "string") {
        throw new Error("ID beasiswa tidak tersedia untuk pengajuan.");
      }

      const existing = existingSubmissionData?.proposedData;
      const base = isRecord(existing) ? existing : baseData;
      const proposedData: Record<string, unknown> = {
        title: values.title.trim(),
        organizerName: values.organizerName.trim(),
        description: values.description.trim(),
        benefit: values.benefit.trim(),
        requirements,
        requirementIds: requirements.map((item) => item.id),
        category: values.category.trim(),
        educationLevels: levels,
        deadlineDate,
        sourceUpdatedAt,
        publicationState: "published",
        createdAt:
          submissionType === "create"
            ? serverTimestamp()
            : (base?.createdAt ?? serverTimestamp()),
        updatedAt: serverTimestamp(),
        createdByUid: base?.createdByUid ?? uid,
        updatedByUid: uid,
      };
      if (officialSourceUrl) proposedData.officialSourceUrl = officialSourceUrl;
      if (applicationUrl) proposedData.applicationUrl = applicationUrl;
      if (logoUrl) proposedData.logoUrl = logoUrl;
      if (registrationStartDate) {
        proposedData.registrationStartDate = registrationStartDate;
      }
      if (base?.lastApprovedSubmissionId) {
        proposedData.lastApprovedSubmissionId = base.lastApprovedSubmissionId;
      }

      const batch = writeBatch(db);
      const targetRef = submissionId
        ? doc(db, "scholarshipSubmissions", submissionId)
        : doc(collection(db, "scholarshipSubmissions"));
      if (submissionId) {
        batch.update(targetRef, {
          proposedData,
          status: "pending_review",
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(targetRef, {
          type: submissionType,
          targetScholarshipId: scholarshipId,
          proposedData,
          status: "pending_review",
          submittedByUid: uid,
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(
        doc(
          collection(
            db,
            "scholarshipSubmissions",
            targetRef.id,
            "reviewEvents",
          ),
        ),
        {
          action: submissionId ? "resubmitted" : "submitted",
          actorUid: uid,
          actorRoleAtTime: role,
          createdAt: serverTimestamp(),
        },
      );
      await batch.commit();
      setIsSubmitted(true);
      setSuccess("Pengajuan terkirim untuk ditinjau Admin Utama.");
    } catch (submitError) {
      setError(getFirebaseErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <p className="eyebrow">Pengajuan untuk ditinjau</p>
      <h1>
        {submissionId
          ? "Perbaiki pengajuan beasiswa"
          : editMode
            ? "Ajukan perubahan beasiswa"
            : "Ajukan beasiswa"}
      </h1>
      <p>
        Lengkapi informasi dari sumber resmi. Perubahan tidak mengganti versi
        terbit sampai disetujui Admin Utama.
      </p>
      {reviewNote && (
        <div className="notice notice-warning admin-review-banner" role="note">
          <span className="notice-icon" aria-hidden="true">
            !
          </span>
          <div>
            <strong>Catatan perbaikan dari Admin Utama</strong>
            <p>{reviewNote}</p>
          </div>
        </div>
      )}
      {isLoading ? (
        <p role="status">Memuat pengajuan...</p>
      ) : (
        <form className="admin-form" onSubmit={submit}>
          <label className="form-field">
            <span>Nama beasiswa</span>
            <input
              maxLength={200}
              required
              value={values.title}
              onChange={(event) => setField("title", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Penyelenggara</span>
            <input
              maxLength={200}
              required
              value={values.organizerName}
              onChange={(event) =>
                setField("organizerName", event.target.value)
              }
            />
          </label>
          <label className="form-field">
            <span>Deskripsi</span>
            <textarea
              maxLength={10000}
              required
              rows={5}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Manfaat</span>
            <input
              placeholder="Contoh: Bantuan biaya kuliah dan tunjangan hidup per semester"
              required
              value={values.benefit}
              onChange={(event) => setField("benefit", event.target.value)}
            />
          </label>
          <fieldset className="admin-fieldset">
            <legend>Persyaratan</legend>
            <p className="form-help">
              Tambahkan setiap syarat secara terpisah agar mahasiswa dapat
              mencentangnya di checklist. ID syarat dibuat otomatis dan tetap
              terjaga saat diubah.
            </p>
            <div className="admin-requirement-list">
              {values.requirements.map((requirement, index) => (
                <div className="admin-requirement-row" key={requirement.id}>
                  <input
                    aria-label={`Persyaratan ${index + 1}`}
                    onChange={(event) =>
                      updateRequirementText(index, event.target.value)
                    }
                    placeholder={`Persyaratan ${index + 1}, mis. Mahasiswa aktif minimal semester 3`}
                    required={index === 0}
                    type="text"
                    value={requirement.text}
                  />
                  <button
                    aria-label={`Hapus persyaratan ${index + 1}`}
                    className="button button-secondary"
                    disabled={values.requirements.length <= 1 || isSubmitting}
                    onClick={() => removeRequirement(index)}
                    type="button"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
            <button
              className="button button-secondary"
              disabled={
                values.requirements.length >= MAX_REQUIREMENTS || isSubmitting
              }
              onClick={addRequirement}
              type="button"
            >
              + Tambah persyaratan
            </button>
          </fieldset>
          <label className="form-field">
            <span>Kategori</span>
            <input
              list="scholarship-category-suggestions"
              placeholder="Contoh: Prestasi, Riset, atau Teknologi"
              required
              value={values.category}
              onChange={(event) => setField("category", event.target.value)}
            />
            <datalist id="scholarship-category-suggestions">
              {CATEGORY_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </label>
          <fieldset className="admin-fieldset">
            <legend>Jenjang pendidikan</legend>
            <div className="admin-checkbox-group">
              {STANDARD_EDUCATION_LEVELS.map((level) => {
                const checked = values.selectedEducationLevels.includes(level);
                return (
                  <label
                    className={`admin-checkbox-pill${checked ? " is-checked" : ""}`}
                    key={level}
                  >
                    <input
                      checked={checked}
                      onChange={() => toggleEducationLevel(level)}
                      type="checkbox"
                    />
                    <span>{level}</span>
                  </label>
                );
              })}
            </div>
            <label className="form-field">
              <span>Jenjang lainnya (opsional, pisahkan dengan koma)</span>
              <input
                placeholder="Contoh: D1, D2, Spesialis"
                value={values.customEducationLevels}
                onChange={(event) =>
                  setField("customEducationLevels", event.target.value)
                }
              />
            </label>
          </fieldset>
          <label className="form-field">
            <span>Tanggal mulai pendaftaran (opsional)</span>
            <input
              type="date"
              value={values.registrationStartDate}
              onChange={(event) =>
                setField("registrationStartDate", event.target.value)
              }
            />
          </label>
          <label className="form-field">
            <span>Tenggat pendaftaran</span>
            <input
              required
              type="date"
              value={values.deadlineDate}
              onChange={(event) => setField("deadlineDate", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Sumber resmi (URL HTTPS, opsional)</span>
            <input
              placeholder="https://..."
              type="url"
              value={values.officialSourceUrl}
              onChange={(event) =>
                setField("officialSourceUrl", event.target.value)
              }
            />
          </label>
          <label className="form-field">
            <span>Tautan pendaftaran (URL HTTPS, opsional)</span>
            <input
              placeholder="https://..."
              type="url"
              value={values.applicationUrl}
              onChange={(event) =>
                setField("applicationUrl", event.target.value)
              }
            />
          </label>
          <label className="form-field">
            <span>Tanggal informasi diperiksa</span>
            <input
              required
              type="date"
              value={values.sourceUpdatedAt}
              onChange={(event) =>
                setField("sourceUpdatedAt", event.target.value)
              }
            />
          </label>
          <label className="form-field">
            <span>Logo resmi (URL HTTPS, opsional)</span>
            <input
              placeholder="https://..."
              type="url"
              value={values.logoUrl}
              onChange={(event) => setField("logoUrl", event.target.value)}
            />
          </label>
          {values.logoUrl.trim() && isHttpsUrl(values.logoUrl.trim()) && (
            <div className="admin-logo-preview">
              <ScholarshipLogo
                logoUrl={values.logoUrl.trim()}
                organizerName={values.organizerName || "Penyelenggara"}
                size="detail"
              />
              <span>Pratinjau logo penyelenggara</span>
            </div>
          )}
          {error && (
            <div className="notice notice-warning" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="notice notice-info" role="status">
              <p>{success}</p>
              <Link className="text-link" href="/admin/beasiswa/">
                Kembali ke dashboard admin
              </Link>
            </div>
          )}
          <div className="scholarship-card-actions">
            <button
              className="button button-primary"
              disabled={isSubmitting || isSubmitted}
              type="submit"
            >
              {isSubmitting
                ? "Mengirim..."
                : submissionId
                  ? "Kirim ulang untuk ditinjau"
                  : editMode
                    ? "Ajukan perubahan"
                    : "Kirim untuk ditinjau"}
            </button>
            <Link className="button button-secondary" href="/admin/beasiswa/">
              Kembali
            </Link>
          </div>
        </form>
      )}
    </>
  );
}

function formatBenefitInput(value: unknown) {
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value.filter((item) => typeof item === "string").join(", ");
  if (isRecord(value))
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${String(item)}`)
      .join(", ");
  return "";
}

function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function DeleteScholarshipRequest({
  scholarshipId,
  title,
  uid,
  role,
  existingSubmission,
  hasPendingSubmission,
}: {
  scholarshipId: string;
  title: string;
  uid: string;
  role: "scholarship_editor" | "super_admin";
  existingSubmission?: SubmissionRecord;
  hasPendingSubmission: boolean;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submitRequest() {
    const action = existingSubmission ? "mengirim ulang" : "meminta";
    if (
      !window.confirm(
        `Yakin ingin ${action} penarikan beasiswa "${title}"? Beasiswa tetap terlihat oleh mahasiswa sampai Admin Utama menyetujui permintaan ini.`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const db = getFirebaseFirestore();
      const scholarshipSnapshot = await getDoc(
        doc(db, "scholarships", scholarshipId),
      );
      if (
        !scholarshipSnapshot.exists() ||
        scholarshipSnapshot.data().publicationState !== "published"
      ) {
        throw new Error("Beasiswa tidak lagi tersedia untuk ditarik.");
      }

      const sourceData =
        existingSubmission?.proposedData ?? scholarshipSnapshot.data();
      const proposedData = {
        ...sourceData,
        publicationState: "withdrawn",
        updatedAt: serverTimestamp(),
        updatedByUid: uid,
      };
      const batch = writeBatch(db);
      const submissionRef = existingSubmission
        ? doc(db, "scholarshipSubmissions", existingSubmission.id)
        : doc(collection(db, "scholarshipSubmissions"));
      if (existingSubmission) {
        batch.update(submissionRef, {
          proposedData,
          status: "pending_review",
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(submissionRef, {
          type: "delete",
          targetScholarshipId: scholarshipId,
          proposedData,
          status: "pending_review",
          submittedByUid: uid,
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(
        doc(
          collection(
            db,
            "scholarshipSubmissions",
            submissionRef.id,
            "reviewEvents",
          ),
        ),
        {
          action: existingSubmission ? "resubmitted" : "submitted",
          actorUid: uid,
          actorRoleAtTime: role,
          createdAt: serverTimestamp(),
        },
      );
      await batch.commit();
      setIsSubmitted(true);
      setSuccess("Permintaan penarikan terkirim untuk ditinjau Admin Utama.");
    } catch (submitError) {
      setError(getFirebaseErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <span>
      {existingSubmission ? (
        <button
          className="text-link"
          disabled={isSubmitting || isSubmitted}
          onClick={() => void submitRequest()}
          type="button"
        >
          Kirim ulang penarikan
        </button>
      ) : (
        <button
          className="text-link"
          disabled={isSubmitting || isSubmitted || hasPendingSubmission}
          onClick={() => void submitRequest()}
          type="button"
        >
          {isSubmitting
            ? "Mengirim..."
            : isSubmitted
              ? "Menunggu tinjauan"
              : "Minta penarikan"}
        </button>
      )}
      {error && <span role="alert">{error}</span>}
      {success && <span role="status">{success}</span>}
    </span>
  );
}

export function ReviewQueuePage() {
  return (
    <AdminShell superAdminOnly>
      <ReviewQueue />
    </AdminShell>
  );
}

function ReviewQueue() {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
      setIsLoading(true);
      setError("");
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali.");
        setIsLoading(false);
        return;
      }
      void getDocs(
        query(
          collection(getFirebaseFirestore(), "scholarshipSubmissions"),
          where("status", "==", "pending_review"),
        ),
      )
        .then((snapshot) => {
          if (isMounted) {
            setSubmissions(
              snapshot.docs.flatMap((item) => {
                const parsed = parseSubmission(item.id, item.data());
                return parsed ? [parsed] : [];
              }),
            );
          }
        })
        .catch((loadError: unknown) => {
          if (isMounted) setError(getFirebaseErrorMessage(loadError));
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    });
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [reloadKey]);

  return (
    <>
      <p className="eyebrow">Admin Utama</p>
      <h1>Antrean tinjauan</h1>
      {isLoading ? (
        <p role="status">Memuat antrean...</p>
      ) : error ? (
        <div className="notice notice-warning" role="alert">
          <p>{error}</p>
          <button
            className="button button-secondary"
            onClick={() => {
              setIsLoading(true);
              setError("");
              setReloadKey((current) => current + 1);
            }}
            type="button"
          >
            Coba lagi
          </button>
        </div>
      ) : submissions.length === 0 ? (
        <div className="notice notice-info" role="status">
          Tidak ada pengajuan menunggu tinjauan.
        </div>
      ) : (
        <ul className="admin-record-list">
          {submissions.map((submission) => (
            <li key={submission.id}>
              <span>{submissionTitle(submission)}</span>
              <span>{SUBMISSION_TYPE_LABELS[submission.type]}</span>
              <Link
                className="text-link"
                href={`/admin/tinjauan/detail/?id=${encodeURIComponent(submission.id)}`}
              >
                Tinjau
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ReviewSubmissionPage() {
  return (
    <AdminShell superAdminOnly>
      <ReviewSubmission />
    </AdminShell>
  );
}

function ReviewSubmission() {
  const { uid } = useAdminContext();
  const [submission, setSubmission] = useState<SubmissionRecord | null>(null);
  const [currentPublished, setCurrentPublished] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [reviewEvents, setReviewEvents] = useState<ReviewEventRecord[]>([]);
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
      setIsLoading(true);
      setError("");
      const submissionId = new URLSearchParams(window.location.search).get(
        "id",
      );
      if (!submissionId) {
        setError("ID pengajuan tidak tersedia.");
        setIsLoading(false);
        return;
      }
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali.");
        setIsLoading(false);
        return;
      }
      void (async () => {
        try {
          const db = getFirebaseFirestore();
          const [snapshot, eventsSnapshot] = await Promise.all([
            getDoc(doc(db, "scholarshipSubmissions", submissionId)),
            getDocs(
              collection(
                db,
                "scholarshipSubmissions",
                submissionId,
                "reviewEvents",
              ),
            ),
          ]);
          if (!isMounted) return;
          const parsed = snapshot.exists()
            ? parseSubmission(snapshot.id, snapshot.data())
            : null;
          if (!parsed) {
            setError("Pengajuan tidak ditemukan atau datanya tidak lengkap.");
            return;
          }

          let publishedData: Record<string, unknown> | null = null;
          if (parsed.type === "update") {
            const publishedSnapshot = await getDoc(
              doc(db, "scholarships", parsed.targetScholarshipId),
            );
            if (publishedSnapshot.exists()) {
              publishedData = publishedSnapshot.data();
            }
          }
          if (!isMounted) return;

          const parsedEvents = eventsSnapshot.docs
            .flatMap((eventDoc) => {
              const event = parseReviewEvent(eventDoc.id, eventDoc.data());
              return event ? [event] : [];
            })
            .sort((first, second) => first.createdAtMs - second.createdAtMs);

          setSubmission(parsed);
          setCurrentPublished(publishedData);
          setReviewEvents(parsedEvents);
        } catch (loadError: unknown) {
          if (isMounted) setError(getFirebaseErrorMessage(loadError));
        } finally {
          if (isMounted) setIsLoading(false);
        }
      })();
    });
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [reloadKey]);

  async function review(action: "approved" | "changes_requested") {
    if (!submission) return;
    if (action === "changes_requested" && !note.trim()) {
      setError("Catatan perbaikan wajib diisi.");
      return;
    }
    setError("");
    setSuccess("");
    setIsSaving(true);
    try {
      const db = getFirebaseFirestore();
      const batch = writeBatch(db);
      const submissionRef = doc(db, "scholarshipSubmissions", submission.id);
      const trimmedNote = note.trim();
      batch.update(submissionRef, {
        status: action,
        lastReviewedByUid: uid,
        lastReviewedAt: serverTimestamp(),
        lastReviewNote: trimmedNote,
        updatedAt: serverTimestamp(),
      });
      if (action === "approved" && submission.proposedData) {
        batch.set(doc(db, "scholarships", submission.targetScholarshipId), {
          ...submission.proposedData,
          lastApprovedSubmissionId: submission.id,
        });
      }
      batch.set(
        doc(
          collection(
            db,
            "scholarshipSubmissions",
            submission.id,
            "reviewEvents",
          ),
        ),
        {
          action,
          actorUid: uid,
          actorRoleAtTime: "super_admin",
          ...(trimmedNote ? { note: trimmedNote } : {}),
          createdAt: serverTimestamp(),
        },
      );
      await batch.commit();
      setSubmission((current) =>
        current
          ? {
              ...current,
              status: action,
              ...(trimmedNote ? { lastReviewNote: trimmedNote } : {}),
            }
          : current,
      );
      setReviewEvents((current) => [
        ...current,
        {
          id: `local-${Date.now()}`,
          action,
          actorRoleAtTime: "super_admin",
          ...(trimmedNote ? { note: trimmedNote } : {}),
          createdAtMs: Date.now(),
        },
      ]);
      setSuccess(
        action === "approved"
          ? submission.type === "delete"
            ? "Permintaan penarikan disetujui; beasiswa tidak lagi tampil kepada mahasiswa."
            : "Pengajuan disetujui dan versi terbit diperbarui."
          : "Pengajuan dikembalikan kepada pengaju dengan catatan perbaikan.",
      );
    } catch (reviewError) {
      setError(getFirebaseErrorMessage(reviewError));
    } finally {
      setIsSaving(false);
    }
  }

  function requestReview(action: "approved" | "changes_requested") {
    if (action === "approved") {
      const message =
        submission?.type === "delete"
          ? "Setujui penarikan beasiswa ini? Beasiswa tidak lagi terlihat oleh mahasiswa."
          : "Setujui dan terbitkan informasi beasiswa ini untuk mahasiswa?";
      if (!window.confirm(message)) return;
    }
    void review(action);
  }

  const reviewFields = useMemo(() => {
    if (!submission?.proposedData) return [];
    return REVIEW_FIELD_ORDER.filter(
      (field) =>
        field in (submission.proposedData ?? {}) ||
        (currentPublished !== null && field in currentPublished),
    );
  }, [currentPublished, submission]);

  return (
    <>
      <p className="eyebrow">Tinjauan Admin Utama</p>
      <h1>Periksa pengajuan</h1>
      {isLoading ? (
        <p role="status">Memuat pengajuan...</p>
      ) : submission ? (
        <>
          <div className="admin-submission-detail">
            <dl>
              <div>
                <dt>Jenis pengajuan</dt>
                <dd>{SUBMISSION_TYPE_LABELS[submission.type]}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{SUBMISSION_STATUS_LABELS[submission.status]}</dd>
              </div>
              {submission.lastReviewNote && (
                <div>
                  <dt>Catatan tinjauan terakhir</dt>
                  <dd>{submission.lastReviewNote}</dd>
                </div>
              )}
              {submission.type === "delete" && (
                <div>
                  <dt>Permintaan</dt>
                  <dd>
                    Menarik beasiswa dari katalog mahasiswa. Data tetap
                    tersimpan untuk pengelolaan.
                  </dd>
                </div>
              )}
              {reviewFields.map((field) => {
                const proposedValue = submission.proposedData?.[field];
                const proposedFormatted = formatReviewValue(
                  field,
                  proposedValue,
                );
                const previousValue = currentPublished?.[field];
                const previousFormatted = currentPublished
                  ? formatReviewValue(field, previousValue)
                  : null;
                const hasChanged =
                  submission.type === "update" &&
                  currentPublished !== null &&
                  previousFormatted !== proposedFormatted;

                return (
                  <div
                    className={hasChanged ? "is-changed" : undefined}
                    key={field}
                  >
                    <dt>
                      {REVIEW_FIELD_LABELS[field]}
                      {hasChanged && (
                        <span className="admin-diff-badge">Diubah</span>
                      )}
                    </dt>
                    <dd>
                      {hasChanged && previousFormatted && (
                        <p className="admin-diff-previous">
                          Sebelumnya: {previousFormatted}
                        </p>
                      )}
                      {REVIEW_LINK_LABELS[field] &&
                      typeof proposedValue === "string" &&
                      isHttpsUrl(proposedValue) ? (
                        <a
                          className="text-link"
                          href={proposedValue}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {REVIEW_LINK_LABELS[field]}
                        </a>
                      ) : (
                        proposedFormatted
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
          {reviewEvents.length > 0 && (
            <section className="admin-review-history">
              <h2>Riwayat tinjauan</h2>
              <ul>
                {reviewEvents.map((event) => (
                  <li key={event.id}>
                    <strong>
                      {REVIEW_EVENT_ACTION_LABELS[event.action] ?? event.action}
                    </strong>
                    <span>
                      {userRoleLabel(event.actorRoleAtTime)}
                      {event.createdAtMs
                        ? ` · ${formatEventTime(event.createdAtMs)}`
                        : ""}
                    </span>
                    {event.note && <p>{event.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <label className="form-field">
            <span>Catatan perbaikan (wajib bila dikembalikan)</span>
            <textarea
              maxLength={2000}
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          {error && (
            <div className="notice notice-warning" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="notice notice-info" role="status">
              <p>{success}</p>
              <Link className="text-link" href="/admin/tinjauan/">
                Kembali ke antrean tinjauan
              </Link>
            </div>
          )}
          <div className="scholarship-card-actions">
            <button
              className="button button-primary"
              disabled={isSaving || submission.status !== "pending_review"}
              onClick={() => requestReview("approved")}
              type="button"
            >
              {isSaving
                ? "Memproses..."
                : submission.type === "delete"
                  ? "Setujui penarikan"
                  : "Setujui dan terbitkan"}
            </button>
            <button
              className="button button-secondary"
              disabled={isSaving || submission.status !== "pending_review"}
              onClick={() => requestReview("changes_requested")}
              type="button"
            >
              Minta perbaikan
            </button>
            <Link className="button button-secondary" href="/admin/tinjauan/">
              Kembali ke antrean
            </Link>
          </div>
        </>
      ) : (
        <div className="notice notice-warning" role="alert">
          {error || "Pengajuan tidak tersedia."}
          <div className="scholarship-card-actions">
            <button
              className="button button-secondary"
              onClick={() => {
                setIsLoading(true);
                setError("");
                setReloadKey((current) => current + 1);
              }}
              type="button"
            >
              Coba lagi
            </button>
            <Link className="text-link" href="/admin/tinjauan/">
              Kembali ke antrean
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export function AdminUsersPage() {
  return (
    <AdminShell superAdminOnly>
      <AdminUsers />
    </AdminShell>
  );
}

function AdminUsers() {
  const [users, setUsers] = useState<
    { uid: string; email: string; displayName: string; role: string }[]
  >([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingUid, setUpdatingUid] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const snapshot = await getDocs(
        collection(getFirebaseFirestore(), "users"),
      );
      setUsers(
        snapshot.docs.map((item) => ({
          uid: item.id,
          email: String(item.data().email ?? ""),
          displayName: String(item.data().displayName ?? ""),
          role: String(item.data().role ?? "student"),
        })),
      );
    } catch (loadError) {
      setError(getFirebaseErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    return onAuthStateChanged(getFirebaseAuth(), (user) => {
      if (!user) {
        setError("Sesi akun tidak ditemukan. Masuk kembali.");
        setIsLoading(false);
        return;
      }
      void loadUsers();
    });
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const queryText = search.trim().toLocaleLowerCase("id");
    if (!queryText) return users;
    return users.filter((user) =>
      `${user.displayName} ${user.email} ${userRoleLabel(user.role)}`
        .toLocaleLowerCase("id")
        .includes(queryText),
    );
  }, [search, users]);

  async function setEditorRole(
    uid: string,
    role: "student" | "scholarship_editor",
  ) {
    setError("");
    setSuccess("");
    setUpdatingUid(uid);
    try {
      await updateDoc(doc(getFirebaseFirestore(), "users", uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      setUsers((current) =>
        current.map((user) => (user.uid === uid ? { ...user, role } : user)),
      );
      setSuccess(
        role === "student"
          ? "Akses Admin pengelola diubah menjadi mahasiswa."
          : "Akses Admin pengelola diberikan.",
      );
    } catch (updateError) {
      setError(getFirebaseErrorMessage(updateError));
    } finally {
      setUpdatingUid("");
    }
  }

  return (
    <>
      <p className="eyebrow">Admin Utama</p>
      <h1>Kelola akses admin</h1>
      <p>Admin Utama tidak dapat ditetapkan dari halaman ini.</p>
      {users.length > 0 && (
        <label className="form-field admin-search-field">
          <span>Cari pengguna</span>
          <input
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama, email, atau peran..."
            type="search"
            value={search}
          />
        </label>
      )}
      {error && (
        <div className="notice notice-warning" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="notice notice-info" role="status">
          {success}
        </div>
      )}
      {isLoading ? (
        <p role="status">Memuat akun...</p>
      ) : error && users.length === 0 ? (
        <button
          className="button button-secondary"
          onClick={() => {
            if (!getFirebaseAuth().currentUser) {
              setError("Sesi akun tidak ditemukan. Masuk kembali.");
              return;
            }
            void loadUsers();
          }}
          type="button"
        >
          Coba lagi
        </button>
      ) : filteredUsers.length === 0 ? (
        <div className="notice notice-info" role="status">
          {users.length === 0
            ? "Belum ada akun yang dapat dikelola."
            : "Tidak ada akun yang cocok dengan pencarian."}
        </div>
      ) : (
        <ul className="admin-record-list">
          {filteredUsers.map((user) => (
            <li key={user.uid}>
              <div className="admin-record-main">
                <strong>{user.displayName || user.email}</strong>
                {user.displayName && user.email && (
                  <span className="admin-record-meta">{user.email}</span>
                )}
              </div>
              <span>{userRoleLabel(user.role)}</span>
              {user.role !== "super_admin" && (
                <button
                  className="button button-secondary"
                  disabled={updatingUid === user.uid}
                  onClick={() =>
                    void setEditorRole(
                      user.uid,
                      user.role === "scholarship_editor"
                        ? "student"
                        : "scholarship_editor",
                    )
                  }
                  type="button"
                >
                  {updatingUid === user.uid
                    ? "Menyimpan..."
                    : user.role === "scholarship_editor"
                      ? "Jadikan mahasiswa"
                      : "Jadikan admin pengelola"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
