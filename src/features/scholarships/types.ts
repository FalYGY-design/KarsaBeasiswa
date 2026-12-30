export type ScholarshipRequirement = {
  id: string;
  text: string;
};

export type ScholarshipBenefit =
  | string
  | string[]
  | Record<string, string>;

export type Scholarship = {
  id: string;
  title: string;
  organizerName: string;
  logoUrl?: string;
  description: string;
  benefit: ScholarshipBenefit;
  requirements: ScholarshipRequirement[];
  category: string;
  educationLevels: string[];
  registrationStartDate?: string;
  deadlineDate: string;
  officialSourceUrl?: string;
  applicationUrl?: string;
  sourceUpdatedAt: string;
};

export type ScholarshipLoadResult = {
  scholarships: Scholarship[];
  invalidCount: number;
};

export type ScholarshipDeadlineState =
  | "upcoming"
  | "active"
  | "ended"
  | "invalid";

export function deadlineState(
  deadlineDate: string,
  now: Date = new Date(),
  registrationStartDate?: string,
): ScholarshipDeadlineState {
  if (
    !isIsoDate(deadlineDate) ||
    (registrationStartDate !== undefined && !isIsoDate(registrationStartDate)) ||
    (registrationStartDate !== undefined &&
      registrationStartDate > deadlineDate)
  ) {
    return "invalid";
  }

  const today = makassarDate(now);
  if (deadlineDate < today) return "ended";
  if (registrationStartDate && registrationStartDate > today) return "upcoming";
  return "active";
}

export function daysUntilDate(
  targetDate: string,
  now: Date = new Date(),
): number | null {
  if (!isIsoDate(targetDate)) return null;
  const today = makassarDate(now);
  const startMs = Date.parse(`${today}T00:00:00.000Z`);
  const targetMs = Date.parse(`${targetDate}T00:00:00.000Z`);
  return Math.round((targetMs - startMs) / 86_400_000);
}

export function formatDeadlineCountdown(
  deadlineDate: string,
  now: Date = new Date(),
  registrationStartDate?: string,
): string | null {
  const state = deadlineState(deadlineDate, now, registrationStartDate);
  if (state === "active") {
    const daysLeft = daysUntilDate(deadlineDate, now);
    if (daysLeft === null) return null;
    if (daysLeft === 0) return "Berakhir hari ini";
    if (daysLeft === 1) return "Berakhir besok";
    return `${daysLeft} hari lagi`;
  }
  if (state === "upcoming" && registrationStartDate) {
    const daysToOpen = daysUntilDate(registrationStartDate, now);
    if (daysToOpen === null) return null;
    if (daysToOpen === 1) return "Dibuka besok";
    return `Dibuka dalam ${daysToOpen} hari`;
  }
  return null;
}

export function formatScholarshipDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Makassar",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

export function parseScholarship(
  id: string,
  value: unknown,
): Scholarship | null {
  if (!isRecord(value)) return null;
  const requirements = value.requirements;
  const benefit = parseBenefit(value.benefit);
  const requirementIds = Array.isArray(requirements)
    ? requirements.map((item) => (isRequirement(item) ? item.id : ""))
    : [];
  const validRequirementIds = isStringArray(value.requirementIds)
    ? value.requirementIds
    : null;

  if (
    value.publicationState !== "published" ||
    !isNonEmptyString(value.title) ||
    !isNonEmptyString(value.organizerName) ||
    !isNonEmptyString(value.description) ||
    !benefit ||
    !Array.isArray(requirements) ||
    !requirements.every(isRequirement) ||
    !validRequirementIds ||
    new Set(requirementIds).size !== requirementIds.length ||
    validRequirementIds.length !== requirementIds.length ||
    !requirementIds.every((id) => validRequirementIds.includes(id)) ||
    !isNonEmptyString(value.category) ||
    !isStringArray(value.educationLevels) ||
    !isIsoDate(value.deadlineDate) ||
    !isIsoDate(value.sourceUpdatedAt)
  ) {
    return null;
  }

  for (const url of [value.officialSourceUrl, value.applicationUrl]) {
    if (url !== undefined && url !== null && !isHttpsUrl(url)) return null;
  }

  if (
    value.logoUrl !== undefined &&
    value.logoUrl !== null &&
    !isHttpsUrl(value.logoUrl)
  ) {
    return null;
  }
  if (
    value.registrationStartDate !== undefined &&
    value.registrationStartDate !== null &&
    !isIsoDate(value.registrationStartDate)
  ) {
    return null;
  }
  if (
    isIsoDate(value.registrationStartDate) &&
    isIsoDate(value.deadlineDate) &&
    value.registrationStartDate > value.deadlineDate
  ) {
    return null;
  }

  return {
    id,
    title: value.title,
    organizerName: value.organizerName,
    ...(isNonEmptyString(value.logoUrl) ? { logoUrl: value.logoUrl } : {}),
    description: value.description,
    benefit,
    requirements,
    category: value.category,
    educationLevels: value.educationLevels,
    ...(isIsoDate(value.registrationStartDate)
      ? { registrationStartDate: value.registrationStartDate }
      : {}),
    deadlineDate: value.deadlineDate,
    ...(isHttpsUrl(value.officialSourceUrl)
      ? { officialSourceUrl: value.officialSourceUrl }
      : {}),
    ...(isHttpsUrl(value.applicationUrl)
      ? { applicationUrl: value.applicationUrl }
      : {}),
    sourceUpdatedAt: value.sourceUpdatedAt,
  };
}

export function formatBenefit(benefit: ScholarshipBenefit): string[] {
  if (typeof benefit === "string") return [benefit];
  if (Array.isArray(benefit)) return benefit;
  return Object.entries(benefit).map(([label, value]) => `${label}: ${value}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

function isRequirement(value: unknown): value is ScholarshipRequirement {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.text)
  );
}

function parseBenefit(value: unknown): ScholarshipBenefit | null {
  if (isNonEmptyString(value)) return value;
  if (isStringArray(value)) return value;
  if (isRecord(value)) {
    const entries = Object.entries(value);
    if (entries.every(([, item]) => typeof item === "string")) {
      return Object.fromEntries(
        entries.map(([label, item]) => [label, String(item)]),
      );
    }
  }
  return null;
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function makassarDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
