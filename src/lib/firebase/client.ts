import { FirebaseError, initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (value) => typeof value === "string" && value.trim().length > 0,
);

export const isGoogleAuthEnabled =
  process.env.NEXT_PUBLIC_FIREBASE_GOOGLE_AUTH_ENABLED === "true";

function getApp() {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Konfigurasi Firebase belum lengkap. Isi variabel NEXT_PUBLIC_FIREBASE_* di .env.local.",
    );
  }

  return getApps()[0] ?? initializeApp(firebaseConfig);
}

export function getFirebaseAuth() {
  return getAuth(getApp());
}

export function getFirebaseFirestore() {
  return getFirestore(getApp());
}

export function getFirebaseErrorCode(error: unknown): string | undefined {
  return error instanceof FirebaseError ? error.code : undefined;
}

export function getFirebaseErrorMessage(error: unknown): string {
  const code = getFirebaseErrorCode(error);

  if (code === "auth/invalid-email") {
    return "Format email belum benar. Periksa kembali alamat emailmu.";
  }
  if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
    return "Email atau kata sandi belum cocok.";
  }
  if (code === "auth/email-already-in-use") {
    return "Akun dengan email ini sudah ada. Coba masuk.";
  }
  if (code === "auth/weak-password") {
    return "Kata sandi belum cukup kuat. Gunakan minimal 8 karakter.";
  }
  if (code === "auth/too-many-requests") {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (code === "auth/network-request-failed") {
    return "Koneksi gagal. Periksa internetmu lalu coba lagi.";
  }
  if (code === "auth/popup-closed-by-user") {
    return "Proses masuk Google dibatalkan.";
  }
  if (code === "auth/popup-blocked") {
    return "Popup masuk Google diblokir browser. Izinkan popup lalu coba lagi.";
  }
  if (code === "auth/expired-action-code" || code === "auth/invalid-action-code") {
    return "Tautan ini sudah kedaluwarsa atau tidak valid. Minta tautan baru.";
  }
  if (code === "firestore/permission-denied" || code === "permission-denied") {
    return "Firestore menolak akses. Pastikan email sudah diverifikasi, lalu keluar dan masuk kembali.";
  }
  if (code === "firestore/unavailable" || code === "unavailable") {
    return "Layanan data sedang tidak tersedia. Periksa koneksi lalu coba lagi.";
  }
  if (code?.startsWith("firestore/")) {
    return "Data tidak dapat disimpan saat ini. Coba lagi nanti.";
  }
  if (code?.startsWith("auth/")) {
    return "Permintaan akun tidak dapat diselesaikan. Periksa data lalu coba lagi.";
  }
  if (error instanceof FirebaseError) {
    return "Layanan belum dapat menyelesaikan permintaan. Coba lagi nanti.";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Terjadi gangguan saat menghubungi layanan akun. Coba lagi.";
}
