import assert from "node:assert/strict";
import { test } from "node:test";
import {
  daysUntilDate,
  deadlineState,
  formatDeadlineCountdown,
  parseScholarship,
} from "../src/features/scholarships/types.ts";

const DEC_15_MAKASSAR = new Date("2026-12-15T04:00:00.000Z");

test("deadlineState classifies active, upcoming, ended, and invalid dates", () => {
  assert.equal(deadlineState("2026-12-20", DEC_15_MAKASSAR), "active");
  assert.equal(
    deadlineState("2026-12-25", DEC_15_MAKASSAR, "2026-12-18"),
    "upcoming",
  );
  assert.equal(deadlineState("2026-12-14", DEC_15_MAKASSAR), "ended");
  assert.equal(
    deadlineState("2026-12-10", DEC_15_MAKASSAR, "2026-12-15"),
    "invalid",
  );
  assert.equal(deadlineState("2026-02-30", DEC_15_MAKASSAR), "invalid");
});

test("daysUntilDate and formatDeadlineCountdown format active and upcoming countdowns", () => {
  assert.equal(daysUntilDate("2026-12-15", DEC_15_MAKASSAR), 0);
  assert.equal(
    formatDeadlineCountdown("2026-12-15", DEC_15_MAKASSAR),
    "Berakhir hari ini",
  );
  assert.equal(
    formatDeadlineCountdown("2026-12-16", DEC_15_MAKASSAR),
    "Berakhir besok",
  );
  assert.equal(
    formatDeadlineCountdown("2026-12-20", DEC_15_MAKASSAR),
    "5 hari lagi",
  );
  assert.equal(
    formatDeadlineCountdown("2026-12-25", DEC_15_MAKASSAR, "2026-12-16"),
    "Dibuka besok",
  );
  assert.equal(
    formatDeadlineCountdown("2026-12-25", DEC_15_MAKASSAR, "2026-12-19"),
    "Dibuka dalam 4 hari",
  );
  assert.equal(formatDeadlineCountdown("2026-12-10", DEC_15_MAKASSAR), null);
});

test("parseScholarship validates published records including optional logoUrl and registrationStartDate", () => {
  const validPayload = {
    publicationState: "published",
    title: "Beasiswa Unggulan",
    organizerName: "Kementerian Pendidikan",
    logoUrl: "https://example.org/logo.png",
    description: "Program dukungan pendidikan tinggi.",
    benefit: "Biaya pendidikan dan tunjangan hidup",
    requirements: [{ id: "req-1", text: "Mahasiswa aktif" }],
    requirementIds: ["req-1"],
    category: "Prestasi",
    educationLevels: ["S1", "S2"],
    registrationStartDate: "2026-12-20",
    deadlineDate: "2027-01-15",
    officialSourceUrl: "https://example.org/info",
    applicationUrl: "https://example.org/daftar",
    sourceUpdatedAt: "2026-12-15",
  };

  const parsed = parseScholarship("beasiswa-1", validPayload);
  assert.ok(parsed);
  assert.equal(parsed.logoUrl, "https://example.org/logo.png");
  assert.equal(parsed.registrationStartDate, "2026-12-20");

  assert.equal(
    parseScholarship("bad-logo", {
      ...validPayload,
      logoUrl: "http://insecure.example/logo.png",
    }),
    null,
  );
  assert.equal(
    parseScholarship("bad-state", {
      ...validPayload,
      publicationState: "withdrawn",
    }),
    null,
  );
  assert.equal(
    parseScholarship("bad-reqs", {
      ...validPayload,
      requirementIds: ["req-2"],
    }),
    null,
  );
});
