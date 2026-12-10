"use client";

import { onAuthStateChanged, reload, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Brand } from "@/components/brand";
import {
  getFirebaseAuth,
  getFirebaseErrorMessage,
  getFirebaseFirestore,
  isFirebaseConfigured,
} from "@/lib/firebase/client";

export type AdminRole = "scholarship_editor" | "super_admin";
type AdminContextValue = { uid: string; role: AdminRole };

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdminContext() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("Admin page must be inside AdminShell.");
  return context;
}

export function AdminShell({
  children,
  superAdminOnly = false,
}: {
  children: ReactNode;
  superAdminOnly?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<AdminContextValue | null>(null);
  const [isChecking, setIsChecking] = useState(isFirebaseConfigured);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState(
    isFirebaseConfigured
      ? ""
      : "Konfigurasi Firebase belum tersedia. Area admin belum dapat dibuka.",
  );

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let isMounted = true;
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/login/");
        return;
      }
      void loadAdmin(user);
    });

    async function loadAdmin(user: NonNullable<typeof auth.currentUser>) {
      try {
        await reload(user);
        const freshUser = auth.currentUser;
        if (!freshUser?.emailVerified) {
          router.replace("/verifikasi-email/");
          return;
        }
        const profile = await getDoc(
          doc(getFirebaseFirestore(), "users", freshUser.uid),
        );
        const role = profile.data()?.role;
        if (role !== "scholarship_editor" && role !== "super_admin") {
          router.replace("/403/");
          return;
        }
        if (superAdminOnly && role !== "super_admin") {
          router.replace("/403/");
          return;
        }
        if (isMounted) {
          setAdmin({ uid: freshUser.uid, role });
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
  }, [router, superAdminOnly]);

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

  const navigation = [
    { href: "/admin/beasiswa/", label: "Kelola beasiswa" },
    ...(admin?.role === "super_admin"
      ? [
          { href: "/admin/tinjauan/", label: "Tinjauan" },
          { href: "/admin/pengguna/", label: "Pengguna" },
        ]
      : []),
  ];
  const currentPath = pathname.replace(/\/$/, "") || "/";

  return (
    <main className="member-page">
      <a className="skip-link" href="#member-main">
        Lewati ke konten
      </a>
      <header className="member-topbar">
        <Brand />
        <p>Area admin</p>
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
        <aside
          className="member-sidebar admin-sidebar"
          aria-label="Navigasi admin"
        >
          <p className="member-sidebar-heading">PENGELOLAAN</p>
          <nav>
            {navigation.map((item) => {
              const route = item.href.replace(/\/$/, "");
              const isActive =
                currentPath === route || currentPath.startsWith(`${route}/`);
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
            <strong>Informasi tepercaya</strong>
            <p>Kelola sumber, syarat, tenggat, dan status publikasi.</p>
          </div>
        </aside>
        <section className="member-main" id="member-main" tabIndex={-1}>
          <div className="member-content member-content-wide">
            {isChecking ? (
              <p role="status">Memeriksa akses admin...</p>
            ) : error ? (
              <div className="notice notice-warning" role="alert">
                {error}
              </div>
            ) : admin ? (
              <AdminContext.Provider value={admin}>
                {children}
              </AdminContext.Provider>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
