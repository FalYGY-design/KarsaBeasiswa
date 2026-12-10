import { deleteUser, signOut, type User } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
} from "@/lib/firebase/client";
import {
  PRIVACY_POLICY_READY,
  PRIVACY_POLICY_VERSION,
} from "@/lib/privacy-policy";

export async function createStudentProfile(
  user: User,
  displayName: string,
  acceptedPrivacyVersion: string,
) {
  if (!PRIVACY_POLICY_READY || PRIVACY_POLICY_VERSION === "PENDING_APPROVAL") {
    throw new Error(
      "Pendaftaran belum dibuka karena pemberitahuan privasi masih menunggu persetujuan.",
    );
  }
  if (acceptedPrivacyVersion !== PRIVACY_POLICY_VERSION) {
    throw new Error("Persetujuan privasi tidak sesuai dengan versi yang berlaku.");
  }
  if (!user.email) {
    throw new Error("Akun tidak memiliki alamat email yang dapat digunakan.");
  }

  await setDoc(doc(getFirebaseFirestore(), "users", user.uid), {
    email: user.email.trim().toLowerCase(),
    displayName: displayName.trim(),
    role: "student",
    privacyPolicyVersion: acceptedPrivacyVersion,
    privacyPolicyAcceptedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function removeUnfinishedAccount(user: User) {
  try {
    await deleteUser(user);
  } catch (deleteError) {
    try {
      await signOut(getFirebaseAuth());
    } catch (signOutError) {
      throw new Error(
        `Profil akun gagal disiapkan, penghapusan akun juga gagal (${messageOf(deleteError)}), dan sesi belum dapat ditutup (${messageOf(signOutError)}). Hubungi pengelola sebelum mencoba membuat akun lagi.`,
      );
    }

    throw new Error(
      `Profil akun gagal disiapkan dan akun Auth belum berhasil dihapus (${messageOf(deleteError)}). Sesi sudah ditutup; hubungi pengelola untuk pemulihan.`,
    );
  }
}

function messageOf(error: unknown) {
  return getFirebaseErrorMessage(error);
}
