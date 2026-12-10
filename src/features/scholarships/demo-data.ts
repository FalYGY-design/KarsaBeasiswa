import type { Scholarship } from "@/features/scholarships/types";

export const DEMO_SCHOLARSHIPS: Scholarship[] = [
  {
    id: "demo-prestasi-nusantara",
    title: "Contoh Beasiswa Prestasi Nusantara",
    organizerName: "Program simulasi KarsaBeasiswa",
    description:
      "Program fiktif untuk memperagakan cara membaca ringkasan peluang, manfaat, dan persyaratan.",
    benefit: [
      "Bantuan biaya pendidikan per semester",
      "Tunjangan pengembangan akademik",
    ],
    requirements: [
      { id: "demo-prestasi-1", text: "Contoh: terdaftar sebagai mahasiswa aktif." },
      { id: "demo-prestasi-2", text: "Contoh: melampirkan ringkasan prestasi." },
      { id: "demo-prestasi-3", text: "Contoh: menulis esai rencana studi." },
    ],
    category: "Prestasi",
    educationLevels: ["S1"],
    deadlineDate: "2027-01-31",
    officialSourceUrl: "https://example.com/demo-only",
    applicationUrl: "https://example.com/demo-only",
    sourceUpdatedAt: "2026-12-10",
  },
  {
    id: "demo-riset-muda",
    title: "Contoh Beasiswa Riset Muda",
    organizerName: "Program simulasi KarsaBeasiswa",
    description:
      "Contoh fiktif dukungan studi dan riset untuk menunjukkan tampilan informasi lintas jenjang.",
    benefit: [
      "Bantuan biaya studi",
      "Dukungan kebutuhan riset",
      "Mentoring akademik",
    ],
    requirements: [
      { id: "demo-riset-1", text: "Contoh: memiliki gagasan riset awal." },
      { id: "demo-riset-2", text: "Contoh: mendapat persetujuan pembimbing." },
      { id: "demo-riset-3", text: "Contoh: mengirim proposal singkat." },
    ],
    category: "Riset",
    educationLevels: ["S1", "S2"],
    deadlineDate: "2027-02-28",
    officialSourceUrl: "https://example.com/demo-only",
    applicationUrl: "https://example.com/demo-only",
    sourceUpdatedAt: "2026-12-10",
  },
  {
    id: "demo-talenta-digital",
    title: "Contoh Beasiswa Talenta Digital",
    organizerName: "Program simulasi KarsaBeasiswa",
    description:
      "Program fiktif untuk mendemonstrasikan filter kategori, jenjang, dan detail persiapan.",
    benefit: [
      "Bantuan biaya pendidikan",
      "Akses kelas pengembangan keterampilan",
    ],
    requirements: [
      { id: "demo-digital-1", text: "Contoh: memiliki minat pada teknologi." },
      { id: "demo-digital-2", text: "Contoh: mengisi profil singkat." },
      { id: "demo-digital-3", text: "Contoh: menyertakan portofolio sederhana." },
    ],
    category: "Teknologi",
    educationLevels: ["D3", "S1"],
    deadlineDate: "2027-03-31",
    officialSourceUrl: "https://example.com/demo-only",
    applicationUrl: "https://example.com/demo-only",
    sourceUpdatedAt: "2026-12-10",
  },
];

export function getDemoScholarship(id: string): Scholarship | null {
  return DEMO_SCHOLARSHIPS.find((scholarship) => scholarship.id === id) ?? null;
}
