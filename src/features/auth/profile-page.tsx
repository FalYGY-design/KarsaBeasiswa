"use client";

import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Brand } from "@/components/brand";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
  isFirebaseConfigured,
} from "@/lib/firebase/client";

const PRIVATE_COLLECTIONS = ["favorites", "checklists"] as const;
const DELETE_BATCH_SIZE = 400;

export function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [profileExists, setProfileExists] = useState(false);
  const [isChecking, setIsChecking] = useState(isFirebaseConfigured);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    isFirebaseConfigured
      ? ""
      : "Konfigurasi Firebase belum tersedia. Profil belum dapat dibuka.",
  );
  const [success, setSuccess] = useState("");
  const hasPasswordProvider =
    user?.providerData.some((provider) => provider.providerId === "password") ??
    false;
  const hasGoogleProvider =
    user?.providerData.some((provider) => provider.providerId === "google.com") ??
    false;

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let isMounted = true;
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.replace("/login/");
        return;
      }
      void loadProfile(currentUser);
    });

    async function loadProfile(currentUser: User) {
      try {
        await reload(currentUser);
        const freshUser = auth.currentUser;
        if (!freshUser?.emailVerified) {
          router.replace("/verifikasi-email/");
          return;
        }

        const profile = await getDoc(
          doc(getFirebaseFirestore(), "users", freshUser.uid),
        );
        if (!isMounted) return;

        setUser(freshUser);
        setProfileExists(profile.exists());
        setDisplayName(
          profile.exists()
            ? String(profile.data().displayName ?? "")
            : freshUser.displayName ?? "",
        );
        if (!profile.exists()) {
          setError(
            "Profil Firestore tidak ditemukan. Kamu tetap dapat menghapus akun dan data pribadimu.",
          );
        }
      } catch (loadError) {
        if (isMounted) setError(getFirebaseErrorMessage(loadError));
      } finally {
        if (isMounted) setIsChecking(false);
      }
    }

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !profileExists) return;

    const normalizedName = displayName.trim();
    if (!normalizedName || normalizedName.length > 100) {
      setError("Nama harus diisi dan maksimal 100 karakter.");
      return;
    }

    setError("");
    setSuccess("");
    setIsSaving(true);
    try {
      await updateDoc(doc(getFirebaseFirestore(), "users", user.uid), {
        displayName: normalizedName,
        updatedAt: serverTimestamp(),
      });
      setDisplayName(normalizedName);
      setSuccess("Profil berhasil diperbarui.");
    } catch (saveError) {
      setError(getFirebaseErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  async function logout() {
    setError("");
    setIsSigningOut(true);
    try {
      await signOut(getFirebaseAuth());
      router.replace("/");
    } catch (logoutError) {
      setError(getFirebaseErrorMessage(logoutError));
      setIsSigningOut(false);
    }
  }

  async function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !confirmDeletion) {
      setError("Konfirmasi penghapusan akun sebelum melanjutkan.");
      return;
    }
    if (!user.email) {
      setError("Akun tidak memiliki email untuk autentikasi ulang.");
      return;
    }
    if (!hasPasswordProvider && !hasGoogleProvider) {
      setError(
        "Metode masuk akun ini belum didukung untuk mengonfirmasi penghapusan.",
      );
      return;
    }
    if (hasPasswordProvider && !password) {
      setError("Masukkan kata sandi untuk mengonfirmasi identitasmu.");
      return;
    }

    setError("");
    setSuccess("");
    setIsDeleting(true);
    let cleanupStarted = false;
    try {
      if (hasPasswordProvider) {
        await reauthenticateWithCredential(
          user,
          EmailAuthProvider.credential(user.email, password),
        );
      } else {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
      }
      cleanupStarted = true;

      const db = getFirebaseFirestore();
      for (const collectionName of PRIVATE_COLLECTIONS) {
        const snapshot = await getDocs(
          collection(db, "users", user.uid, collectionName),
        );
        for (let offset = 0; offset < snapshot.docs.length; offset += DELETE_BATCH_SIZE) {
          const batch = writeBatch(db);
          snapshot.docs
            .slice(offset, offset + DELETE_BATCH_SIZE)
            .forEach((privateDocument) => batch.delete(privateDocument.ref));
          await batch.commit();
        }
      }

      const profileRef = doc(db, "users", user.uid);
      const profile = await getDoc(profileRef);
      if (profile.exists()) await deleteDoc(profileRef);

      await deleteUser(user);
      router.replace("/");
    } catch (deleteError) {
      setError(
        cleanupStarted
          ? `Penghapusan belum tuntas. Sebagian atau seluruh data profil, favorit, dan checklist mungkin sudah terhapus, tetapi akun Auth belum dipastikan terhapus. Masuk kembali dan ulangi penghapusan atau hubungi pengelola. ${getFirebaseErrorMessage(deleteError)}`
          : getFirebaseErrorMessage(deleteError),
      );
      setIsDeleting(false);
    }
  }

  return (
    <main className="member-page">
      <header className="member-header">
        <Brand />
        <button
          className="button button-secondary"
          disabled={isSigningOut || isDeleting || !isFirebaseConfigured}
          onClick={logout}
          type="button"
        >
          {isSigningOut ? "Keluar..." : "Keluar"}
        </button>
      </header>
      <section className="member-content" aria-labelledby="profile-title">
        {isChecking ? (
          <p role="status">Memeriksa profil akun...</p>
        ) : !user ? (
          <div className="notice notice-warning" role="alert">
            {error || "Sesi akun tidak tersedia."}
          </div>
        ) : (
          <>
            <p className="eyebrow">Pengaturan akun</p>
            <h1 id="profile-title">Profilmu</h1>
            <p>
              Perbarui nama tampilan atau hapus akun beserta data pribadi yang
              tersimpan di KarsaBeasiswa.
            </p>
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
            <section aria-labelledby="profile-details-title">
              <h2 id="profile-details-title">Informasi akun</h2>
              <p>{user.email}</p>
              {profileExists ? (
                <form className="auth-form" onSubmit={saveProfile}>
                  <label className="form-field">
                    <span>Nama lengkap</span>
                    <input
                      autoComplete="name"
                      disabled={isSaving || isDeleting}
                      maxLength={100}
                      onChange={(event) => setDisplayName(event.target.value)}
                      required
                      value={displayName}
                    />
                  </label>
                  <button
                    className="button button-primary"
                    disabled={isSaving || isDeleting}
                    type="submit"
                  >
                    {isSaving ? "Menyimpan..." : "Simpan perubahan"}
                  </button>
                </form>
              ) : (
                <p className="form-help">
                  Profil belum tersedia untuk diubah. Penghapusan akun tetap
                  dapat dicoba jika kamu ingin menghapus akun ini.
                </p>
              )}
            </section>
            <section aria-labelledby="delete-account-title">
              <h2 id="delete-account-title">Hapus akun</h2>
              <p>
                Tindakan ini menghapus profil, favorit, checklist, dan akun
                Firebase-mu. Catatan review admin yang memakai UID pseudonim
                mengikuti masa retensi pada pemberitahuan privasi.
              </p>
              <form className="auth-form" onSubmit={removeAccount}>
                {hasPasswordProvider ? (
                  <label className="form-field">
                    <span>Kata sandi akun</span>
                    <input
                      autoComplete="current-password"
                      disabled={isDeleting}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type="password"
                      value={password}
                    />
                  </label>
                ) : hasGoogleProvider ? (
                  <p className="form-help">
                    Konfirmasikan identitas dengan akun Google yang sama saat
                    diminta.
                  </p>
                ) : (
                  <p className="form-help" role="alert">
                    Metode masuk akun ini belum didukung untuk mengonfirmasi
                    penghapusan.
                  </p>
                )}
                <label className="consent-row">
                  <input
                    checked={confirmDeletion}
                    disabled={isDeleting}
                    onChange={(event) => setConfirmDeletion(event.target.checked)}
                    required
                    type="checkbox"
                  />
                  <span>
                    Saya paham bahwa penghapusan data ini tidak dapat dibatalkan.
                  </span>
                </label>
                <button
                  className="button button-secondary"
                  disabled={
                    isDeleting ||
                    !isFirebaseConfigured ||
                    !confirmDeletion ||
                    (hasPasswordProvider && !password) ||
                    (!hasPasswordProvider && !hasGoogleProvider)
                  }
                  type="submit"
                >
                  {isDeleting ? "Menghapus data..." : "Hapus akun dan data"}
                </button>
              </form>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
