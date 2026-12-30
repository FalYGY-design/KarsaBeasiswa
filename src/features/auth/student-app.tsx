"use client";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
  isFirebaseConfigured,
} from "@/lib/firebase/client";

export function StudentShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(isFirebaseConfigured);
  const [error, setError] = useState(
    isFirebaseConfigured
      ? ""
      : "Konfigurasi Firebase belum tersedia. Area mahasiswa belum dapat dibuka.",
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [hasAdminAccess, setHasAdminAccess] = useState(false);
  const navigation: {
    href: string;
    label: string;
    activePaths?: string[];
  }[] = [
    {
      href: "/app/",
      label: "Cari beasiswa",
      activePaths: ["/app", "/beasiswa/detail", "/beasiswa/checklist"],
    },
    { href: "/favorit/", label: "Favorit saya" },
    { href: "/deadline/", label: "Tenggat" },
    { href: "/arsip/", label: "Arsip" },
    { href: "/profil/", label: "Profil" },
    ...(hasAdminAccess
      ? [{ href: "/admin/beasiswa/", label: "Kelola beasiswa" }]
      : []),
  ];
  const currentPath = pathname.replace(/\/$/, "") || "/";

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let isMounted = true;
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login/");
        return;
      }

      try {
        const profile = await getDoc(
          doc(getFirebaseFirestore(), "users", user.uid),
        );
        if (!isMounted) return;
        const role = profile.data()?.role;
        setHasAdminAccess(
          role === "scholarship_editor" || role === "super_admin",
        );
        setIsChecking(false);
      } catch (authError) {
        if (isMounted) {
          setError(getFirebaseErrorMessage(authError));
          setIsChecking(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [router]);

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

  return (
    <main className="member-page">
      <a className="skip-link" href="#member-main">
        Lewati ke konten
      </a>
      <header className="member-topbar">
        <Brand href="/app/" label="KarsaBeasiswa, ruang mahasiswa" />
        <p>Ruang mahasiswa</p>
        <button
          className="button button-secondary"
          disabled={isSigningOut || !isFirebaseConfigured}
          onClick={logout}
          type="button"
        >
          {isSigningOut ? "Keluar..." : "Keluar"}
        </button>
      </header>
      <div className="member-workspace">
        <aside className="member-sidebar" aria-label="Navigasi ruang mahasiswa">
          <p className="member-sidebar-heading">MENU UTAMA</p>
          <nav>
            {navigation.map((item) => {
              const route = item.href.replace(/\/$/, "");
              const isActive = (item.activePaths ?? [route]).some(
                (activePath) =>
                  currentPath === activePath ||
                  currentPath.startsWith(`${activePath}/`),
              );
              return (
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={isActive ? "is-active" : undefined}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="member-sidebar-note">
            <strong>Persiapan, bukan pengajuan</strong>
            <p>Periksa sumber resmi sebelum menyiapkan dokumen.</p>
          </div>
        </aside>
        <section className="member-main" id="member-main" tabIndex={-1}>
          <div className="member-content member-content-wide">
            {isChecking ? (
              <p role="status">Memeriksa sesi akun...</p>
            ) : error ? (
              <div className="notice notice-warning" role="alert">
                {error}
              </div>
            ) : (
              children
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
