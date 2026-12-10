import { ScholarshipList } from "@/features/scholarships/scholarship-list";
import { DemoShell } from "@/features/scholarships/demo-shell";

export function DemoCatalogPage() {
  return (
    <DemoShell>
      <div className="demo-disclaimer" role="note">
        <span className="demo-disclaimer-label">DATA SIMULASI</span>
        <p>
          Semua program, penyelenggara, manfaat, persyaratan, dan tenggat di
          halaman ini fiktif. Gunakan hanya untuk melihat cara kerja aplikasi,
          bukan sebagai informasi atau ajakan mendaftar.
        </p>
      </div>
      <ScholarshipList demoMode mode="catalog" />
    </DemoShell>
  );
}
