import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import {
  assertSucceeds,
  assertFails,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  query,
  where,
  writeBatch,
} from "firebase/firestore";

const projectId = "demo-karsa-beasiswa";
let testEnvironment;

before(async () => {
  const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: { rules },
  });
});

after(async () => {
  await testEnvironment?.cleanup();
});

async function seedStudentProfile(uid, email) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users", uid), {
      email,
      displayName: "Mahasiswa",
      role: "student",
      privacyPolicyVersion: "2026-12-v1",
      privacyPolicyAcceptedAt: Timestamp.now(),
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  });
}

async function seedScholarship(id, publicationState, requirementIds = []) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "scholarships", id), {
      publicationState,
      requirementIds,
    });
  });
}

async function setUserRole(uid, role) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(context.firestore(), "users", uid), { role });
  });
}

test("guest cannot read published scholarship data", async () => {
  const db = testEnvironment.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "scholarships", "scholarship-1")));
});

test("verified account can read published but not withdrawn scholarships", async () => {
  await seedScholarship("published-1", "published");
  await seedScholarship("withdrawn-1", "withdrawn");
  const db = testEnvironment
    .authenticatedContext("student-reader", {
      email: "reader@example.test",
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(db, "scholarships", "published-1")));
  await assertFails(getDoc(doc(db, "scholarships", "withdrawn-1")));
});

test("verified account can query only published scholarships", async () => {
  await seedScholarship("published-query", "published");
  await seedScholarship("withdrawn-query", "withdrawn");
  const db = testEnvironment
    .authenticatedContext("student-query", {
      email: "query@example.test",
      email_verified: true,
    })
    .firestore();

  const publishedQuery = query(
    collection(db, "scholarships"),
    where("publicationState", "==", "published"),
  );
  const results = await assertSucceeds(getDocs(publishedQuery));
  if (results.docs.some((document) => document.id === "withdrawn-query")) {
    throw new Error("Published scholarship query returned a withdrawn record.");
  }
});

test("newly registered account without email verification can read published scholarships", async () => {
  await seedScholarship("published-unverified", "published");
  await seedScholarship("withdrawn-unverified", "withdrawn");
  const db = testEnvironment
    .authenticatedContext("student-unverified-reader", {
      email: "unverified-reader@example.test",
      email_verified: false,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(db, "scholarships", "published-unverified")));
  await assertFails(getDoc(doc(db, "scholarships", "withdrawn-unverified")));
});

test("newly registered account without email verification can read and update its own profile", async () => {
  await seedStudentProfile("student-unverified-profile", "unverified-profile@example.test");
  await seedStudentProfile("student-other-profile", "other-profile@example.test");
  const db = testEnvironment
    .authenticatedContext("student-unverified-profile", {
      email: "unverified-profile@example.test",
      email_verified: false,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(db, "users", "student-unverified-profile")));
  await assertSucceeds(
    updateDoc(doc(db, "users", "student-unverified-profile"), {
      displayName: "Mahasiswa Baru",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(getDoc(doc(db, "users", "student-other-profile")));
});

test("verified account can read its own profile", async () => {
  await seedStudentProfile("student-2", "student2@example.test");
  const db = testEnvironment
    .authenticatedContext("student-2", {
      email: "student2@example.test",
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(getDoc(doc(db, "users", "student-2")));
});

test("verified account can delete its own profile", async () => {
  await seedStudentProfile("student-delete", "delete@example.test");
  const db = testEnvironment
    .authenticatedContext("student-delete", {
      email: "delete@example.test",
      email_verified: true,
    })
    .firestore();

  await assertSucceeds(deleteDoc(doc(db, "users", "student-delete")));
});

test("verified account can list and delete only its own private tracking data", async () => {
  await seedStudentProfile("student-private", "private@example.test");
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users", "student-private", "favorites", "award-1"), {
      scholarshipId: "award-1",
      createdAt: Timestamp.now(),
    });
    await setDoc(doc(db, "users", "student-private", "checklists", "award-1"), {
      scholarshipId: "award-1",
      checkedRequirementIds: ["requirement-1"],
      updatedAt: Timestamp.now(),
    });
  });

  test("verified account can favorite a published scholarship", async () => {
    await seedScholarship("favorite-published", "published");
    const db = testEnvironment
      .authenticatedContext("student-favorite", {
        email: "favorite@example.test",
        email_verified: true,
      })
      .firestore();

    await assertSucceeds(
      setDoc(doc(db, "users", "student-favorite", "favorites", "favorite-published"), {
        scholarshipId: "favorite-published",
        createdAt: serverTimestamp(),
      }),
    );
  });

  test("student cannot favorite a missing or withdrawn scholarship", async () => {
    await seedScholarship("favorite-withdrawn", "withdrawn");
    const db = testEnvironment
      .authenticatedContext("student-favorite-denied", {
        email: "favorite-denied@example.test",
        email_verified: true,
      })
      .firestore();

    await assertFails(
      setDoc(
        doc(db, "users", "student-favorite-denied", "favorites", "favorite-missing"),
        { scholarshipId: "favorite-missing", createdAt: serverTimestamp() },
      ),
    );
    await assertFails(
      setDoc(
        doc(
          db,
          "users",
          "student-favorite-denied",
          "favorites",
          "favorite-withdrawn",
        ),
        { scholarshipId: "favorite-withdrawn", createdAt: serverTimestamp() },
      ),
    );
  });

  test("student can update a checklist using only published requirement IDs", async () => {
    await seedScholarship("checklist-award", "published", ["req-1", "req-2"]);
    const db = testEnvironment
      .authenticatedContext("student-checklist", {
        email: "checklist@example.test",
        email_verified: true,
      })
      .firestore();
    const checklistRef = doc(
      db,
      "users",
      "student-checklist",
      "checklists",
      "checklist-award",
    );

    await assertSucceeds(
      setDoc(checklistRef, {
        scholarshipId: "checklist-award",
        checkedRequirementIds: ["req-1"],
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      updateDoc(checklistRef, {
        checkedRequirementIds: ["req-1", "req-2"],
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(checklistRef, {
        checkedRequirementIds: ["req-not-real"],
        updatedAt: serverTimestamp(),
      }),
    );
  });

  const ownerDb = testEnvironment
    .authenticatedContext("student-private", {
      email: "private@example.test",
      email_verified: true,
    })
    .firestore();
  await assertSucceeds(
    getDocs(collection(ownerDb, "users", "student-private", "favorites")),
  );
  await assertSucceeds(
    deleteDoc(doc(ownerDb, "users", "student-private", "favorites", "award-1")),
  );
  await assertSucceeds(
    deleteDoc(doc(ownerDb, "users", "student-private", "checklists", "award-1")),
  );
});

test("another account cannot read or delete private tracking data", async () => {
  await seedStudentProfile("student-owner", "owner@example.test");
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      doc(context.firestore(), "users", "student-owner", "favorites", "award-1"),
      { scholarshipId: "award-1", createdAt: Timestamp.now() },
    );
  });

  const otherDb = testEnvironment
    .authenticatedContext("student-other", {
      email: "other@example.test",
      email_verified: true,
    })
    .firestore();
  await assertFails(
    getDoc(doc(otherDb, "users", "student-owner", "favorites", "award-1")),
  );
  await assertFails(
    deleteDoc(doc(otherDb, "users", "student-owner", "favorites", "award-1")),
  );
  await assertFails(deleteDoc(doc(otherDb, "users", "student-owner")));
});

test("newly registered account without email verification can manage and delete its own profile and tracking data", async () => {
  await seedStudentProfile("student-unverified", "unverified@example.test");
  await seedScholarship("award-unverified", "published", ["req-1"]);
  const db = testEnvironment
    .authenticatedContext("student-unverified", {
      email: "unverified@example.test",
      email_verified: false,
    })
    .firestore();

  await assertSucceeds(
    setDoc(doc(db, "users", "student-unverified", "favorites", "award-unverified"), {
      scholarshipId: "award-unverified",
      createdAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(doc(db, "users", "student-unverified", "checklists", "award-unverified"), {
      scholarshipId: "award-unverified",
      checkedRequirementIds: ["req-1"],
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    deleteDoc(doc(db, "users", "student-unverified", "favorites", "award-unverified")),
  );
  await assertSucceeds(
    deleteDoc(doc(db, "users", "student-unverified", "checklists", "award-unverified")),
  );
  await assertSucceeds(deleteDoc(doc(db, "users", "student-unverified")));
});

test("account can create its own profile after accepting the active privacy version", async () => {
  const db = testEnvironment
    .authenticatedContext("student-1", {
      email: "student@example.test",
      email_verified: false,
    })
    .firestore();

  await assertSucceeds(
    setDoc(doc(db, "users", "student-1"), {
      email: "student@example.test",
      displayName: "Mahasiswa",
      role: "student",
      privacyPolicyVersion: "2026-12-v1",
      privacyPolicyAcceptedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});

test("student cannot promote itself by updating its profile", async () => {
  await seedStudentProfile("student-3", "student3@example.test");
  const db = testEnvironment
    .authenticatedContext("student-3", {
      email: "student3@example.test",
      email_verified: true,
    })
    .firestore();

  await assertFails(
    updateDoc(doc(db, "users", "student-3"), {
      role: "super_admin",
      updatedAt: serverTimestamp(),
    }),
  );
});

test("super admin can assign editor role but a student cannot", async () => {
  await seedStudentProfile("super-admin", "super@example.test");
  await seedStudentProfile("role-target", "target@example.test");
  await setUserRole("super-admin", "super_admin");

  const superAdminDb = testEnvironment
    .authenticatedContext("super-admin", {
      email: "super@example.test",
      email_verified: true,
    })
    .firestore();
  await assertSucceeds(
    updateDoc(doc(superAdminDb, "users", "role-target"), {
      role: "scholarship_editor",
      updatedAt: serverTimestamp(),
    }),
  );

  const studentDb = testEnvironment
    .authenticatedContext("role-target", {
      email: "target@example.test",
      email_verified: true,
    })
    .firestore();
  await assertFails(
    updateDoc(doc(studentDb, "users", "role-target"), {
      role: "super_admin",
      updatedAt: serverTimestamp(),
    }),
  );
});

test("editor submission is reviewed atomically before a scholarship is published", async () => {
  await seedStudentProfile("editor-user", "editor@example.test");
  await seedStudentProfile("reviewer-user", "reviewer@example.test");
  await setUserRole("editor-user", "scholarship_editor");
  await setUserRole("reviewer-user", "super_admin");

  const editorDb = testEnvironment
    .authenticatedContext("editor-user", {
      email: "editor@example.test",
      email_verified: true,
    })
    .firestore();
  const reviewerDb = testEnvironment
    .authenticatedContext("reviewer-user", {
      email: "reviewer@example.test",
      email_verified: true,
    })
    .firestore();
  const submissionRef = doc(collection(editorDb, "scholarshipSubmissions"));
  const proposal = {
    title: "Beasiswa Uji",
    organizerName: "Penyelenggara Uji",
    description: "Informasi uji dari sumber resmi.",
    benefit: "Bantuan pendidikan",
    requirements: [{ id: "req-1", text: "Persyaratan satu" }],
    requirementIds: ["req-1"],
    category: "Pendidikan",
    educationLevels: ["S1"],
    deadlineDate: "2027-01-31",
    sourceUpdatedAt: "2026-12-09",
    publicationState: "published",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdByUid: "editor-user",
    updatedByUid: "editor-user",
  };
  const submissionBatch = writeBatch(editorDb);
  submissionBatch.set(submissionRef, {
    type: "create",
    targetScholarshipId: "scholarship-approved",
    proposedData: proposal,
    status: "pending_review",
    submittedByUid: "editor-user",
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  submissionBatch.set(
    doc(submissionRef, "reviewEvents", "submitted"),
    {
      action: "submitted",
      actorUid: "editor-user",
      actorRoleAtTime: "scholarship_editor",
      createdAt: serverTimestamp(),
    },
  );
  await assertSucceeds(submissionBatch.commit());

  const invalidUrlRef = doc(collection(editorDb, "scholarshipSubmissions"));
  const invalidUrlBatch = writeBatch(editorDb);
  invalidUrlBatch.set(invalidUrlRef, {
    type: "create",
    targetScholarshipId: "scholarship-invalid-url",
    proposedData: { ...proposal, applicationUrl: "http://example.org/daftar" },
    status: "pending_review",
    submittedByUid: "editor-user",
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  invalidUrlBatch.set(doc(invalidUrlRef, "reviewEvents", "submitted"), {
    action: "submitted",
    actorUid: "editor-user",
    actorRoleAtTime: "scholarship_editor",
    createdAt: serverTimestamp(),
  });
  await assertFails(invalidUrlBatch.commit());

  const submittedSnapshot = await getDoc(doc(reviewerDb, "scholarshipSubmissions", submissionRef.id));
  const approvedProposal = submittedSnapshot.data().proposedData;
  const approvalBatch = writeBatch(reviewerDb);
  approvalBatch.update(doc(reviewerDb, "scholarshipSubmissions", submissionRef.id), {
    status: "approved",
    lastReviewedByUid: "reviewer-user",
    lastReviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  approvalBatch.set(doc(reviewerDb, "scholarships", "scholarship-approved"), {
    ...approvedProposal,
    lastApprovedSubmissionId: submissionRef.id,
  });
  approvalBatch.set(
    doc(
      reviewerDb,
      "scholarshipSubmissions",
      submissionRef.id,
      "reviewEvents",
      "approved",
    ),
    {
      action: "approved",
      actorUid: "reviewer-user",
      actorRoleAtTime: "super_admin",
      createdAt: serverTimestamp(),
    },
  );
  await assertSucceeds(approvalBatch.commit());
  await assertFails(
    updateDoc(doc(editorDb, "scholarships", "scholarship-approved"), {
      title: "Perubahan langsung tanpa persetujuan",
      updatedAt: serverTimestamp(),
    }),
  );
});

test("editor can resubmit a returned create request with a review event", async () => {
  await seedStudentProfile("resubmit-editor", "resubmit@example.test");
  await setUserRole("resubmit-editor", "scholarship_editor");

  const editorDb = testEnvironment
    .authenticatedContext("resubmit-editor", {
      email: "resubmit@example.test",
      email_verified: true,
    })
    .firestore();
  const submissionRef = doc(editorDb, "scholarshipSubmissions", "returned-create");
  const proposal = {
    title: "Beasiswa Revisi",
    organizerName: "Penyelenggara Uji",
    description: "Informasi uji dari sumber resmi.",
    benefit: "Bantuan pendidikan",
    requirements: [{ id: "req-1", text: "Persyaratan satu" }],
    requirementIds: ["req-1"],
    category: "Pendidikan",
    educationLevels: ["S1"],
    deadlineDate: "2027-01-31",
    officialSourceUrl: "https://example.org/sumber",
    applicationUrl: "https://example.org/daftar",
    sourceUpdatedAt: "2026-12-09",
    publicationState: "published",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    createdByUid: "resubmit-editor",
    updatedByUid: "resubmit-editor",
  };
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      doc(context.firestore(), "scholarshipSubmissions", "returned-create"),
      {
        type: "create",
        targetScholarshipId: "resubmitted-scholarship",
        proposedData: proposal,
        status: "changes_requested",
        submittedByUid: "resubmit-editor",
        submittedAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      },
    );
  });

  const resubmitBatch = writeBatch(editorDb);
  resubmitBatch.update(submissionRef, {
    proposedData: { ...proposal, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    status: "pending_review",
    updatedAt: serverTimestamp(),
  });
  resubmitBatch.set(
    doc(submissionRef, "reviewEvents", "resubmitted"),
    {
      action: "resubmitted",
      actorUid: "resubmit-editor",
      actorRoleAtTime: "scholarship_editor",
      createdAt: serverTimestamp(),
    },
  );
  await assertSucceeds(resubmitBatch.commit());
});

test("super admin can approve an update and a withdrawal", async () => {
  await seedStudentProfile("revision-editor", "revision@example.test");
  await seedStudentProfile("revision-reviewer", "revision-reviewer@example.test");
  await setUserRole("revision-editor", "scholarship_editor");
  await setUserRole("revision-reviewer", "super_admin");

  const reviewerDb = testEnvironment
    .authenticatedContext("revision-reviewer", {
      email: "revision-reviewer@example.test",
      email_verified: true,
    })
    .firestore();
  const createdAt = Timestamp.now();
  const initialData = {
    title: "Beasiswa Versi Awal",
    organizerName: "Penyelenggara Uji",
    description: "Informasi uji dari sumber resmi.",
    benefit: "Bantuan pendidikan",
    requirements: [{ id: "req-1", text: "Persyaratan satu" }],
    requirementIds: ["req-1"],
    category: "Pendidikan",
    educationLevels: ["S1"],
    deadlineDate: "2027-01-31",
    officialSourceUrl: "https://example.org/sumber",
    applicationUrl: "https://example.org/daftar",
    sourceUpdatedAt: "2026-12-09",
    publicationState: "published",
    createdAt,
    updatedAt: createdAt,
    createdByUid: "revision-editor",
    updatedByUid: "revision-editor",
  };
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      doc(context.firestore(), "scholarships", "revision-scholarship"),
      initialData,
    );
  });

  async function submitAndApprove(type, proposedData, submissionId) {
    const editorDb = testEnvironment
      .authenticatedContext("revision-editor", {
        email: "revision@example.test",
        email_verified: true,
      })
      .firestore();
    const submissionRef = doc(editorDb, "scholarshipSubmissions", submissionId);
    const submitBatch = writeBatch(editorDb);
    submitBatch.set(submissionRef, {
      type,
      targetScholarshipId: "revision-scholarship",
      proposedData,
      status: "pending_review",
      submittedByUid: "revision-editor",
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    submitBatch.set(doc(submissionRef, "reviewEvents", "submitted"), {
      action: "submitted",
      actorUid: "revision-editor",
      actorRoleAtTime: "scholarship_editor",
      createdAt: serverTimestamp(),
    });
    await assertSucceeds(submitBatch.commit());
    const storedSubmission = await getDoc(
      doc(reviewerDb, "scholarshipSubmissions", submissionId),
    );
    const storedProposal = storedSubmission.data().proposedData;

    const approvalBatch = writeBatch(reviewerDb);
    approvalBatch.update(
      doc(reviewerDb, "scholarshipSubmissions", submissionId),
      {
        status: "approved",
        lastReviewedByUid: "revision-reviewer",
        lastReviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    );
    approvalBatch.set(
      doc(reviewerDb, "scholarships", "revision-scholarship"),
      { ...storedProposal, lastApprovedSubmissionId: submissionId },
    );
    approvalBatch.set(
      doc(reviewerDb, "scholarshipSubmissions", submissionId, "reviewEvents", "approved"),
      {
        action: "approved",
        actorUid: "revision-reviewer",
        actorRoleAtTime: "super_admin",
        createdAt: serverTimestamp(),
      },
    );
    await assertSucceeds(approvalBatch.commit());
  }

  const updateProposal = {
    ...initialData,
    title: "Beasiswa Versi Perubahan",
    updatedAt: serverTimestamp(),
  };
  await submitAndApprove("update", updateProposal, "approved-update");
  const publishedSnapshot = await getDoc(
    doc(reviewerDb, "scholarships", "revision-scholarship"),
  );
  const deleteProposal = {
    ...publishedSnapshot.data(),
    publicationState: "withdrawn",
    updatedAt: serverTimestamp(),
    updatedByUid: "revision-editor",
  };
  await submitAndApprove("delete", deleteProposal, "approved-delete");
});

test("account cannot register a profile with a stale privacy version", async () => {
  const db = testEnvironment
    .authenticatedContext("student-1", {
      email: "student@example.test",
      email_verified: false,
    })
    .firestore();

  await assertFails(
    setDoc(doc(db, "users", "student-1"), {
      email: "student@example.test",
      displayName: "Mahasiswa",
      role: "student",
      privacyPolicyVersion: "PENDING_APPROVAL",
      privacyPolicyAcceptedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});

test("account cannot assign itself an administrator role", async () => {
  const db = testEnvironment
    .authenticatedContext("student-1", {
      email: "student@example.test",
      email_verified: true,
    })
    .firestore();

  await assertFails(
    setDoc(doc(db, "users", "student-1"), {
      email: "student@example.test",
      displayName: "Mahasiswa",
      role: "super_admin",
      privacyPolicyVersion: "PENDING_APPROVAL",
      privacyPolicyAcceptedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});

test("unknown collections remain denied by default", async () => {
  const db = testEnvironment
    .authenticatedContext("student-1", {
      email: "student@example.test",
      email_verified: true,
    })
    .firestore();

  await assertFails(getDocs(collection(db, "unplanned-data")));
});
