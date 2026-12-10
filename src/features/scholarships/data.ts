import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import {
  parseScholarship,
  type ScholarshipLoadResult,
} from "@/features/scholarships/types";

export async function loadPublishedScholarships(): Promise<ScholarshipLoadResult> {
  const scholarshipQuery = query(
    collection(getFirebaseFirestore(), "scholarships"),
    where("publicationState", "==", "published"),
  );
  const snapshot = await getDocs(scholarshipQuery);
  let invalidCount = 0;
  const scholarships = snapshot.docs.flatMap((document) => {
    const scholarship = parseScholarship(document.id, document.data());
    if (!scholarship) {
      invalidCount += 1;
      return [];
    }
    return [scholarship];
  });

  return { scholarships, invalidCount };
}

export async function loadPublishedScholarship(id: string) {
  const snapshot = await getDoc(
    doc(getFirebaseFirestore(), "scholarships", id),
  );
  if (!snapshot.exists()) return null;
  return parseScholarship(snapshot.id, snapshot.data());
}

export async function loadFavoriteIds(uid: string): Promise<Set<string>> {
  const snapshot = await getDocs(
    collection(getFirebaseFirestore(), "users", uid, "favorites"),
  );
  return new Set(snapshot.docs.map((favorite) => favorite.id));
}
