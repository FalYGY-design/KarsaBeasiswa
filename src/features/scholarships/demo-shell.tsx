import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";

export function DemoShell({ children }: { children: ReactNode }) {
  return (
    <div className="demo-page-shell">
      <header className="demo-topbar">
        <div className="demo-topbar-inner">
          <Brand />
          <span className="demo-topbar-label">Pratinjau interaktif</span>
          <nav aria-label="Navigasi demo" className="demo-topbar-nav">
            <Link className="button button-secondary" href="/">
              Beranda
            </Link>
            <Link className="button button-primary" href="/login/">
              Masuk
            </Link>
          </nav>
        </div>
      </header>
      <main className="demo-content">{children}</main>
    </div>
  );
}
