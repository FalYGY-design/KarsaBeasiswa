"use client";

import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { createStudentProfile, removeUnfinishedAccount } from "@/features/auth/profile";
import {
  getFirebaseAuth,
  getFirebaseErrorCode,
  getFirebaseErrorMessage,
  isFirebaseConfigured,
  isGoogleAuthEnabled,
} from "@/lib/firebase/client";
import {
  PRIVACY_POLICY_READY,
  PRIVACY_POLICY_VERSION,
} from "@/lib/privacy-policy";

function ConfigNotice() {
  if (isFirebaseConfigured) return null;

  return (
    <div className="notice notice-warning" role="status">
      <span className="notice-icon" aria-hidden="true">
        !
      </span>
      <span>
        Firebase belum dikonfigurasi. Isi variabel di <code>.env.local</code>,
        lalu mulai ulang server pengembangan.
      </span>
    </div>
  );
}

function PrivacyNotice() {
  if (PRIVACY_POLICY_READY) return null;

  return (
    <div className="notice notice-warning" role="status">
      <span className="notice-icon" aria-hidden="true">
        !
      </span>
      <span>
        Pendaftaran akun ditutup sementara sampai pemberitahuan privasi
        dilengkapi dan disetujui. Baca{" "}
        <Link className="inline-link" href="/privasi/">
          draf pemberitahuan privasi
        </Link>
        .
      </span>
    </div>
  );
}

function actionCodeSettings(path: string) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return {
    url: new URL(`${basePath}${path}`, window.location.origin).toString(),
    handleCodeInApp: true,
  };
}

function FormFeedback({
  error,
  success,
}: {
  error: string;
  success: string;
}) {
  if (error) {
    return (
      <div className="form-feedback form-feedback-error" role="alert">
        {error}
      </div>
    );
  }
  if (success) {
    return (
      <div className="form-feedback form-feedback-success" role="status">
        {success}
      </div>
    );
  }
  return null;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await signInWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim(),
        password,
      );

      router.replace("/app/");
    } catch (submitError) {
      if (
        getFirebaseErrorCode(submitError) === "auth/invalid-credential" ||
        getFirebaseErrorCode(submitError) === "auth/user-not-found" ||
        getFirebaseErrorCode(submitError) === "auth/wrong-password"
      ) {
        setError("Email atau kata sandi belum cocok.");
      } else {
        setError(getFirebaseErrorMessage(submitError));
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function submitGoogle() {
    setError("");
    if (!isGoogleAuthEnabled) {
      setError("Masuk dengan Google belum diaktifkan untuk aplikasi ini.");
      return;
    }
    if (!PRIVACY_POLICY_READY || !privacyAccepted) {
      setError("Baca dan setujui pemberitahuan privasi sebelum melanjutkan.");
      return;
    }
    setIsLoading(true);

    try {
      const auth = getFirebaseAuth();
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const additionalInfo = getAdditionalUserInfo(result);
      const displayName = result.user.displayName?.trim();

      if (additionalInfo?.isNewUser) {
        if (!displayName) {
          await removeUnfinishedAccount(result.user);
          setError(
            "Nama tampilan dari akun Google tidak tersedia. Coba daftar menggunakan email.",
          );
          return;
        }

        try {
          await createStudentProfile(
            result.user,
            displayName,
            PRIVACY_POLICY_VERSION,
          );
        } catch (profileError) {
          await removeUnfinishedAccount(result.user);
          throw profileError;
        }
      }

      router.replace("/app/");
    } catch (submitError) {
      setError(getFirebaseErrorMessage(submitError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-form">
      <ConfigNotice />
      <form onSubmit={submitEmail}>
        <label className="form-field">
          <span>Email</span>
          <input
            autoComplete="email"
            disabled={!isFirebaseConfigured || isLoading}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="form-field">
          <span>Kata sandi</span>
          <input
            autoComplete="current-password"
            disabled={!isFirebaseConfigured || isLoading}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        <div className="form-row">
          <Link className="text-link" href="/lupa-password/">
            Lupa kata sandi?
          </Link>
        </div>
        <FormFeedback error={error} success="" />
        <button
          className="button button-primary button-full"
          disabled={!isFirebaseConfigured || isLoading}
          type="submit"
        >
          {isLoading ? "Memeriksa..." : "Masuk"}
        </button>
      </form>

      {isGoogleAuthEnabled && (
        <>
          <div className="auth-divider">
            <span>atau lanjutkan dengan</span>
          </div>

          <label className="consent-row">
            <input
              checked={privacyAccepted}
              disabled={!PRIVACY_POLICY_READY || isLoading}
              onChange={(event) => setPrivacyAccepted(event.target.checked)}
              type="checkbox"
            />
            <span>
              Saya telah membaca dan menyetujui{" "}
              <Link className="inline-link" href="/privasi/">
                pemberitahuan privasi
              </Link>
              .
            </span>
          </label>
          <button
            className="button button-secondary button-full"
            disabled={
              !isFirebaseConfigured ||
              isLoading ||
              !PRIVACY_POLICY_READY ||
              !privacyAccepted
            }
            onClick={submitGoogle}
            type="button"
          >
            <GoogleGlyph />
            Lanjutkan dengan Google
          </button>
        </>
      )}
      <p className="auth-switch">
        Belum punya akun? <Link href="/daftar/">Daftar</Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!PRIVACY_POLICY_READY) {
      setError(
        "Pendaftaran belum dibuka karena pemberitahuan privasi masih menunggu persetujuan.",
      );
      return;
    }
    if (!privacyAccepted) {
      setError("Baca dan setujui pemberitahuan privasi sebelum mendaftar.");
      return;
    }
    if (!displayName.trim()) {
      setError("Nama lengkap wajib diisi.");
      return;
    }
    if (password.length < 8) {
      setError("Kata sandi harus terdiri dari minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi belum cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const credential = await createUserWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim().toLowerCase(),
        password,
      );

      try {
        await createStudentProfile(
          credential.user,
          displayName,
          PRIVACY_POLICY_VERSION,
        );
      } catch (profileError) {
        await removeUnfinishedAccount(credential.user);
        throw profileError;
      }

      router.replace("/app/");
    } catch (submitError) {
      setError(getFirebaseErrorMessage(submitError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-form">
      <ConfigNotice />
      <PrivacyNotice />
      <form onSubmit={submit}>
        <label className="form-field">
          <span>Nama lengkap</span>
          <input
            autoComplete="name"
            disabled={!isFirebaseConfigured || !PRIVACY_POLICY_READY || isLoading}
            maxLength={100}
            onChange={(event) => setDisplayName(event.target.value)}
            required
            type="text"
            value={displayName}
          />
        </label>
        <label className="form-field">
          <span>Email</span>
          <input
            autoComplete="email"
            disabled={!isFirebaseConfigured || !PRIVACY_POLICY_READY || isLoading}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="form-field">
          <span>Kata sandi</span>
          <input
            autoComplete="new-password"
            disabled={!isFirebaseConfigured || !PRIVACY_POLICY_READY || isLoading}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <small>Gunakan minimal 8 karakter.</small>
        </label>
        <label className="form-field">
          <span>Konfirmasi kata sandi</span>
          <input
            autoComplete="new-password"
            disabled={!isFirebaseConfigured || !PRIVACY_POLICY_READY || isLoading}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            type="password"
            value={confirmPassword}
          />
        </label>
        <label className="consent-row">
          <input
            checked={privacyAccepted}
            disabled={!PRIVACY_POLICY_READY || isLoading}
            onChange={(event) => setPrivacyAccepted(event.target.checked)}
            required
            type="checkbox"
          />
          <span>
            Saya telah membaca dan menyetujui{" "}
            <Link className="inline-link" href="/privasi/">
              pemberitahuan privasi
            </Link>
            .
          </span>
        </label>
        <FormFeedback error={error} success="" />
        <button
          className="button button-primary button-full"
          disabled={
            !isFirebaseConfigured ||
            !PRIVACY_POLICY_READY ||
            !privacyAccepted ||
            isLoading
          }
          type="submit"
        >
          {isLoading ? "Membuat akun..." : "Buat akun"}
        </button>
      </form>
      <p className="auth-switch">
        Sudah punya akun? <Link href="/login/">Masuk</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      await sendPasswordResetEmail(
        getFirebaseAuth(),
        email.trim(),
        actionCodeSettings("/reset-password/"),
      );
      setSuccess(
        "Jika alamat email dapat digunakan, instruksi reset akan dikirim. Periksa kotak masuk dan folder spam.",
      );
    } catch (submitError) {
      const code = getFirebaseErrorCode(submitError);
      if (code === "auth/user-not-found" || code === "auth/invalid-email") {
        setSuccess(
          "Jika alamat email dapat digunakan, instruksi reset akan dikirim. Periksa kotak masuk dan folder spam.",
        );
      } else {
        setError(getFirebaseErrorMessage(submitError));
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-form">
      <ConfigNotice />
      <form onSubmit={submit}>
        <label className="form-field">
          <span>Email</span>
          <input
            autoComplete="email"
            disabled={!isFirebaseConfigured || isLoading}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <p className="form-help">
          Jika alamat email dapat digunakan, instruksi reset akan dikirim. Kami
          tidak menampilkan status pendaftaran email.
        </p>
        <FormFeedback error={error} success={success} />
        <button
          className="button button-primary button-full"
          disabled={!isFirebaseConfigured || isLoading}
          type="submit"
        >
          {isLoading ? "Mengirim..." : "Kirim instruksi reset"}
        </button>
      </form>
      <p className="auth-switch">
        Ingat kata sandi? <Link href="/login/">Masuk</Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm() {
  const [actionCode, setActionCode] = useState("");
  const [isCheckingCode, setIsCheckingCode] = useState(true);
  const [isCodeValid, setIsCodeValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function checkPasswordResetCode() {
      await Promise.resolve();
      const code = new URLSearchParams(window.location.search).get("oobCode");
      if (!isMounted) return;

      if (!code) {
        setError("Tautan reset tidak lengkap. Minta tautan reset yang baru.");
        setIsCheckingCode(false);
        return;
      }
      if (!isFirebaseConfigured) {
        setError("Firebase belum dikonfigurasi. Tautan belum dapat diperiksa.");
        setIsCheckingCode(false);
        return;
      }

      setActionCode(code);
      try {
        await verifyPasswordResetCode(getFirebaseAuth(), code);
        if (isMounted) setIsCodeValid(true);
      } catch (codeError) {
        if (isMounted) setError(getFirebaseErrorMessage(codeError));
      } finally {
        if (isMounted) setIsCheckingCode(false);
      }
    }

    void checkPasswordResetCode();
    return () => {
      isMounted = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Kata sandi harus terdiri dari minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi belum cocok.");
      return;
    }

    setIsLoading(true);
    try {
      await confirmPasswordReset(getFirebaseAuth(), actionCode, password);
      setSuccess("Kata sandi berhasil diperbarui. Kamu bisa masuk kembali.");
      setIsCodeValid(false);
      setActionCode("");
      setPassword("");
      setConfirmPassword("");
    } catch (submitError) {
      setError(getFirebaseErrorMessage(submitError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-form">
      {isCheckingCode && (
        <p className="form-help" role="status">
          Memeriksa tautan reset...
        </p>
      )}
      {isCodeValid && (
        <form onSubmit={submit}>
          <label className="form-field">
            <span>Kata sandi baru</span>
            <input
              autoComplete="new-password"
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            <small>Gunakan minimal 8 karakter.</small>
          </label>
          <label className="form-field">
            <span>Konfirmasi kata sandi baru</span>
            <input
              autoComplete="new-password"
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
          </label>
          <button
            className="button button-primary button-full"
            disabled={isLoading}
            type="submit"
          >
            {isLoading ? "Menyimpan..." : "Simpan kata sandi baru"}
          </button>
        </form>
      )}
      <FormFeedback error={error} success={success} />
      {success && (
        <Link className="button button-primary button-full" href="/login/">
          Kembali ke masuk
        </Link>
      )}
      {!isCodeValid && !isCheckingCode && !success && (
        <Link className="button button-secondary button-full" href="/lupa-password/">
          Minta tautan reset baru
        </Link>
      )}
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg aria-hidden="true" className="google-glyph" viewBox="0 0 18 18">
      <path
        d="M17.64 9.2c0-.64-.06-1.25-.17-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.71v2.25h2.91c1.7-1.57 2.69-3.88 2.69-6.6Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.47-.81 5.96-2.2l-2.91-2.25c-.81.54-1.84.86-3.05.86-2.35 0-4.34-1.59-5.05-3.73H.94v2.32A9 9 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.95 10.68A5.4 5.4 0 0 1 3.67 9c0-.58.1-1.14.28-1.68V5H.94A9 9 0 0 0 0 9c0 1.45.35 2.82.94 4l3.01-2.32Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.32 0 2.5.45 3.43 1.35L15 2.36A8.56 8.56 0 0 0 9 0 9 9 0 0 0 .94 5l3.01 2.32C4.66 5.17 6.65 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  );
}
