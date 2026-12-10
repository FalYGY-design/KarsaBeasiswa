import type { Metadata } from "next";
import { DemoCatalogPage } from "@/features/scholarships/demo-page";

export const metadata: Metadata = {
  title: "Demo katalog beasiswa",
  description: "Pratinjau interaktif KarsaBeasiswa dengan data simulasi.",
  robots: { index: false, follow: false },
};

export default function DemoRoute() {
  return <DemoCatalogPage />;
}
