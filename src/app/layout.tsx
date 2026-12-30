import type { Metadata } from "next";
import { Inter, Oswald, Poppins, TASA_Orbiter } from "next/font/google";
import "./globals.css";

const headingFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

const bodyFont = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const displayWordmarkFont = Oswald({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-oswald",
});

const editorialHeadingFont = TASA_Orbiter({
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  variable: "--font-tasa-orbiter",
});

export const metadata: Metadata = {
  title: {
    default: "Katalog beasiswa dan persiapan mahasiswa — KarsaBeasiswa",
    template: "%s | KarsaBeasiswa",
  },
  description:
    "KarsaBeasiswa membantu mahasiswa mencari peluang beasiswa, memahami persyaratan, dan menyiapkan langkah sebelum mendaftar.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${headingFont.variable} ${bodyFont.variable} ${displayWordmarkFont.variable} ${editorialHeadingFont.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>{children}</body>
    </html>
  );
}
