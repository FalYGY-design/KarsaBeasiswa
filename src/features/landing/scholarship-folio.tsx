"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { DEMO_SCHOLARSHIPS } from "@/features/scholarships/demo-data";
import { formatScholarshipDate } from "@/features/scholarships/types";
import "./scholarship-folio.css";

const SHORT = "KARSA";
const ISSUE = "Edisi Mahasiswa · 2026";
const SUBHEADER = "Panduan Persiapan";
const EMAIL = "naufalaingzzss@gmail.com";

const CONTENTS = [
  { title: "Dari ruang persiapan", kind: "Pengantar", page: 2, spread: 1 },
  { title: "Membaca syarat resmi", kind: "Panduan", page: 4, spread: 2 },
  { title: "Contoh katalog simulasi", kind: "Pratinjau", page: 6, spread: 3 },
  { title: "Checklist berkas umum", kind: "Persiapan", page: 7, spread: 3 },
  { title: "Prinsip & privasi", kind: "Komitmen", page: 8, spread: 4 },
  { title: "Kontak & mulai pakai", kind: "Akses", page: 9, spread: 4 },
];

const PRINCIPLES = [
  [
    "“Setiap program mencantumkan penyelenggara, rujukan sumber resmi, dan tanggal pemeriksaan terakhir.”",
    "Transparansi Sumber",
  ],
  [
    "“Tidak pernah meminta atau menyimpan KTP, transkrip nilai, esai, maupun berkas pendaftaran.”",
    "Privasi Minimal",
  ],
  [
    "“Daftar favorit dan progres checklist tersimpan privat dan dapat dihapus mandiri kapan saja.”",
    "Kendali Penuh",
  ],
];

const LEVELS = ["D3", "D4", "S1", "S2", "S3", "Profesi"];

const SPREADS = [
  "Sampul depan",
  "Pengantar · Daftar isi",
  "Membaca syarat resmi",
  "Simulasi · Checklist",
  "Prinsip · Mulai pakai",
  "Sampul belakang",
];

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = Object.assign(document.createElement("textarea"), {
      value: text,
    });
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

// While a page turns it is drawn as a chain of hinged vertical strips so the paper curls.
const STRIPS = 6;
const BEND = 34;

function Bend({
  front,
  back,
  k = 0,
}: {
  front: ReactNode;
  back: ReactNode;
  k?: number;
}) {
  return (
    <div className="fo-strip">
      <div className="fo-strip-f">
        <div className="fo-strip-c" style={{ left: `${-k * 100}%` }}>
          {front}
        </div>
      </div>
      <div className="fo-strip-b">
        <div
          className="fo-strip-c"
          style={{ left: `${-(STRIPS - 1 - k) * 100}%` }}
        >
          {back}
        </div>
      </div>
      {k < STRIPS - 1 && <Bend front={front} back={back} k={k + 1} />}
    </div>
  );
}

function Page({
  n,
  side,
  children,
  className = "",
  bleed,
}: {
  n: number;
  side: "l" | "r";
  children: ReactNode;
  className?: string;
  bleed?: boolean;
}) {
  return (
    <div className={`fo-page is-${side}${bleed ? " is-bleed" : ""}`}>
      <div className={`fo-page-in ${className}`}>
        {!bleed && n > 0 && (
          <p className="fo-run" aria-hidden="true">
            {side === "l" ? `${SHORT} — ${ISSUE}` : SUBHEADER}
          </p>
        )}
        {children}
        {!bleed && n > 0 && (
          <p className="fo-folio" aria-hidden="true">
            {n}
          </p>
        )}
      </div>
      <span className="fo-shade" aria-hidden="true" />
    </div>
  );
}

function CoverArtwork() {
  return (
    <svg
      aria-hidden="true"
      className="fo-cover-art"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 360 320"
    >
      <defs>
        <pattern
          height="24"
          id="fo-cover-grid"
          patternUnits="userSpaceOnUse"
          width="24"
        >
          <path
            d="M24 0H0v24"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect fill="#1d3878" height="320" width="360" />
      <rect fill="url(#fo-cover-grid)" height="320" width="360" />
      <circle cx="282" cy="86" fill="#85d9c8" fillOpacity="0.26" r="88" />
      <path
        d="M36 250C88 184 152 150 228 150c48 0 92 16 132 42v128H36V250Z"
        fill="#132652"
      />
      <rect
        fill="none"
        height="136"
        rx="12"
        stroke="#eaf0fb"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        width="176"
        x="152"
        y="46"
      />
      <rect
        fill="#ffffff"
        fillOpacity="0.92"
        height="10"
        rx="5"
        width="92"
        x="170"
        y="74"
      />
      <rect
        fill="#85d9c8"
        height="8"
        rx="4"
        width="64"
        x="170"
        y="96"
      />
      <rect
        fill="#eaf0fb"
        fillOpacity="0.45"
        height="8"
        rx="4"
        width="124"
        x="170"
        y="116"
      />
      <rect
        fill="#eaf0fb"
        fillOpacity="0.3"
        height="8"
        rx="4"
        width="102"
        x="170"
        y="136"
      />
    </svg>
  );
}

function OpenerArtwork() {
  return (
    <svg
      aria-hidden="true"
      className="fo-open-art"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 360 480"
    >
      <defs>
        <linearGradient id="fo-open-grad" x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="#162b57" />
          <stop offset="55%" stopColor="#2b4c9b" />
          <stop offset="100%" stopColor="#3c67cc" />
        </linearGradient>
      </defs>
      <rect fill="url(#fo-open-grad)" height="480" width="360" />
      <circle cx="88" cy="116" fill="#85d9c8" fillOpacity="0.22" r="96" />
      <circle cx="292" cy="224" fill="#eaf0fb" fillOpacity="0.16" r="112" />
      <g stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.2">
        <line x1="28" x2="332" y1="68" y2="68" />
        <line x1="28" x2="332" y1="158" y2="158" />
        <line x1="28" x2="332" y1="248" y2="248" />
        <line x1="124" x2="124" y1="28" y2="336" />
        <line x1="236" x2="236" y1="28" y2="336" />
      </g>
      <rect
        fill="#ffffff"
        fillOpacity="0.14"
        height="120"
        rx="14"
        stroke="#85d9c8"
        strokeOpacity="0.65"
        strokeWidth="1.5"
        width="172"
        x="94"
        y="96"
      />
      <circle cx="132" cy="134" fill="#85d9c8" r="11" />
      <path
        d="M127.5 134l3 3 6-6.5"
        fill="none"
        stroke="#122347"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
      <rect
        fill="#ffffff"
        fillOpacity="0.92"
        height="9"
        rx="4.5"
        width="92"
        x="154"
        y="129.5"
      />
      <circle
        cx="132"
        cy="176"
        fill="none"
        r="10"
        stroke="#eaf0fb"
        strokeWidth="2"
      />
      <rect
        fill="#eaf0fb"
        fillOpacity="0.68"
        height="9"
        rx="4.5"
        width="80"
        x="154"
        y="171.5"
      />
    </svg>
  );
}

function StampEmblem() {
  return (
    <svg
      aria-hidden="true"
      className="fo-spot"
      viewBox="0 0 120 120"
    >
      <circle
        cx="60"
        cy="60"
        fill="none"
        r="52"
        stroke="#2b4c9b"
        strokeDasharray="4 4"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy="60"
        fill="none"
        r="41"
        stroke="#2b4c9b"
        strokeWidth="1.2"
      />
      <rect fill="#2b4c9b" height="16" rx="3" width="16" x="41" y="41" />
      <rect fill="#14a38b" height="16" rx="3" width="16" x="63" y="41" />
      <rect
        fill="#2b4c9b"
        fillOpacity="0.22"
        height="16"
        rx="3"
        width="16"
        x="41"
        y="63"
      />
      <rect fill="#2b4c9b" height="16" rx="3" width="16" x="63" y="63" />
    </svg>
  );
}

export function ScholarshipFolioSection() {
  const root = useRef<HTMLElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const leaves = useRef<(HTMLDivElement | null)[]>([]);
  const copyTimer = useRef(0);
  const rafRef = useRef(0);
  const shownRef = useRef(-1);

  const [spread, setSpread] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const [saved, setSaved] = useState(false);
  const [burst, setBurst] = useState(0);

  const L = 5;

  const m = useRef({
    f: 0,
    target: 0,
    v: 0,
    dir: 1,
    drag: null as null | {
      x: number;
      start: number;
      t: number;
      vx: number;
      moved: boolean;
    },
    reduced: false,
    pw: 300,
  });

  const copy = async () => {
    const ok = await copyText(EMAIL);
    setCopied(ok ? "ok" : "fail");
    clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(""), ok ? 2200 : 6000);
  };
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const renderBookFrame = useCallback(() => {
    const s = m.current;
    const b = book.current;
    if (!b) return;

    s.pw = Math.max(120, b.clientWidth / 2);
    const f = s.f;
    const shift =
      -0.5 * (1 - clamp(f, 0, 1)) + 0.5 * clamp(f - (L - 1), 0, 1);
    b.style.setProperty("--shift", shift.toFixed(4));

    const motion = s.drag ? s.drag.vx : s.target - s.f;
    if (Math.abs(motion) > 0.001) s.dir = Math.sign(motion);

    b.style.setProperty(
      "--stack-l",
      smooth(clamp((f - 0.82) / 0.18, 0, 1)).toFixed(3),
    );
    b.style.setProperty(
      "--stack-r",
      (1 - smooth(clamp((f - (L - 1)) / 0.18, 0, 1))).toFixed(3),
    );
    const pt = f - Math.floor(f);
    const air =
      f > 0 && f < L && pt > 0.001 && pt < 0.999 ? Math.sin(Math.PI * pt) : 0;
    b.style.setProperty("--cast-r", (f <= L - 1 ? air * (1 - pt) : 0).toFixed(3));
    b.style.setProperty("--cast-l", (f >= 1 ? air * pt : 0).toFixed(3));
    b.style.setProperty("--pt", pt.toFixed(3));

    leaves.current.forEach((leaf, i) => {
      if (!leaf) return;
      const p = clamp(f - i, 0, 1);
      const turning = p > 0.001 && p < 0.999;
      leaf.style.zIndex = String(turning ? L + 5 : p >= 0.5 ? i + 1 : L - i);
      leaf.classList.toggle("is-turning", turning);
      if (!turning) {
        leaf.style.transform = `perspective(2600px) rotateY(${p >= 0.5 ? -180 : 0}deg)`;
        return;
      }

      leaf.style.transform = "perspective(2600px)";
      const curl = -BEND * Math.sin(Math.PI * p) * s.dir;
      const sum = (STRIPS * (STRIPS - 1)) / 2;
      const strips = leaf.querySelectorAll<HTMLElement>(".fo-strip");
      const local = Array.from(strips, (_, k) =>
        k === 0 ? -180 * p : (curl * k) / sum,
      );
      const total: number[] = [];
      local.reduce((acc, a, k) => (total[k] = acc + a), 0);
      const shade = (deg: number) =>
        Math.abs(Math.sin((deg * Math.PI) / 180)) * 0.34;
      strips.forEach((st, k) => {
        st.style.transform = `rotateY(${local[k].toFixed(2)}deg)`;
        const left = k === 0 ? total[0] : (total[k - 1] + total[k]) / 2;
        const right =
          k === strips.length - 1 ? total[k] : (total[k] + total[k + 1]) / 2;
        st.style.setProperty("--d0", shade(left).toFixed(3));
        st.style.setProperty("--d1", shade(right).toFixed(3));
      });
    });

    const r = Math.round(clamp(f, 0, L));
    if (r !== shownRef.current) {
      shownRef.current = r;
      setSpread(r);
    }
  }, [L]);

  const startLoop = useCallback(() => {
    if (narrow || rafRef.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const s = m.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let settled = false;

      if (!s.drag) {
        if (s.reduced) {
          s.f = s.target;
          s.v = 0;
          settled = true;
        } else {
          s.v += ((s.target - s.f) * 90 - s.v * 19.5) * dt;
          s.f += s.v * dt;
          if (Math.abs(s.target - s.f) < 0.0005 && Math.abs(s.v) < 0.001) {
            s.f = s.target;
            s.v = 0;
            settled = true;
          }
        }
      }

      renderBookFrame();

      if (settled) {
        rafRef.current = 0;
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [narrow, renderBookFrame]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const check = () => {
      setNarrow(el.clientWidth < 720);
      renderBookFrame();
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    m.current.reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    return () => ro.disconnect();
  }, [renderBookFrame]);

  useEffect(() => {
    if (!narrow) {
      renderBookFrame();
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [narrow, renderBookFrame]);

  const go = useCallback(
    (n: number) => {
      const t = clamp(n, 0, L);
      m.current.target = t;
      if (narrow) {
        const deck = root.current?.querySelector(".fo-deck");
        const page = deck?.children[Math.max(0, t * 2 - 1)] as
          | HTMLElement
          | undefined;
        if (deck && page) {
          deck.scrollTo({
            left: page.offsetLeft - (deck.clientWidth - page.offsetWidth) / 2,
            behavior: m.current.reduced ? "auto" : "smooth",
          });
        }
        setSpread(t);
      } else {
        startLoop();
      }
    },
    [L, narrow, startLoop],
  );

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowRight") go(Math.round(m.current.target) + 1);
      else if (e.key === "ArrowLeft") go(Math.round(m.current.target) - 1);
      else return;
      e.preventDefault();
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [go]);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("a, button, input"))
      return;
    m.current.drag = {
      x: e.clientX,
      start: Math.round(m.current.target),
      t: performance.now(),
      vx: 0,
      moved: false,
    };
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const d = s.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Capture can fail for synthetic pointers; dragging still works without it.
      }
      startLoop();
    }
    const now = performance.now();
    const f = clamp(
      d.start - dx / (s.pw * 1.6),
      Math.max(0, d.start - 1),
      Math.min(L, d.start + 1),
    );
    d.vx = (f - s.f) / Math.max(0.008, (now - d.t) / 1000);
    d.t = now;
    s.f = f;
    s.v = 0;
  };

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const d = s.drag;
    s.drag = null;
    if (!d) return;
    if (d.moved) {
      const proj = s.f + clamp(d.vx * 0.15, -0.6, 0.6);
      s.target = clamp(
        Math.round(proj),
        Math.max(0, d.start - 1),
        Math.min(L, d.start + 1),
      );
      s.v = d.vx;
      startLoop();
      return;
    }
    const r = book.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width;
    if (x > 0.72) go(d.start + 1);
    else if (x < 0.28) go(d.start - 1);
  };

  const faces: ReactNode[] = [
    <Page key="cover" n={0} side="r" className="fo-cover" bleed>
      <CoverArtwork />
      <p className="fo-cover-top">
        <span>{ISSUE}</span>
        <span>Gratis</span>
      </p>
      <h3 className="fo-mast">{SHORT}</h3>
      <p className="fo-cover-sub">
        Buku saku persiapan
        <br />
        &amp; panduan beasiswa
      </p>
      <p className="fo-cover-by">oleh KarsaBeasiswa</p>
    </Page>,

    <Page key="desk" n={2} side="l" className="fo-desk">
      <p className="fo-kicker">Dari ruang persiapan</p>
      <h3 className="fo-h">
        Halo. Persiapan beasiswa tidak harus berantakan.
      </h3>
      <p>
        KarsaBeasiswa dibuat agar mahasiswa D3, D4, S1, hingga pascasarjana bisa
        membaca syarat, manfaat, dan tenggat dari satu ruang yang tenang.
      </p>
      <p>
        Balik halaman buku saku ini untuk melihat alur persiapan, atau lompat
        langsung lewat daftar isi di sebelah kanan.
      </p>
      <p className="fo-sign">— Tim KarsaBeasiswa</p>
      <StampEmblem />
      <p className="fo-chip">
        <i aria-hidden="true" /> Daftar langsung · Tanpa kode email
      </p>
    </Page>,

    <Page key="contents" n={3} side="r" className="fo-toc">
      <p className="fo-kicker">Daftar isi</p>
      <ol>
        {CONTENTS.map((c) => (
          <li key={c.title}>
            <button type="button" onClick={() => go(c.spread)}>
              <span className="fo-toc-n">
                {String(c.page).padStart(2, "0")}
              </span>
              <span className="fo-toc-t">{c.title}</span>
              <span className="fo-toc-k">{c.kind}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="fo-note">
        Tips: seret tepi halaman, klik panah, atau gunakan tombol ← →.
      </p>
    </Page>,

    <Page key="guide-open" n={4} side="l" className="fo-open" bleed>
      <OpenerArtwork />
      <div className="fo-open-title">
        <p className="fo-kicker">Panduan · Langkah awal</p>
        <h3>Membaca Syarat Tanpa Terlewat</h3>
      </div>
    </Page>,

    <Page key="guide-essay" n={5} side="r" className="fo-essay">
      <p className="fo-lede">
        <span className="fo-drop">B</span>anyak mahasiswa melewatkan peluang
        bukan karena kurang siap secara akademik, melainkan karena baru membaca
        syarat penting beberapa hari sebelum pendaftaran ditutup.
      </p>
      <blockquote>
        “Persiapan yang tenang dimulai dari melihat jadwal buka, bukan mengejar
        hari terakhir.”
      </blockquote>
      <p>
        Di ruang mahasiswa, program yang <strong>sedang dibuka</strong> maupun{" "}
        <strong>segera dibuka</strong> ditampilkan jelas beserta tanggal
        pemeriksaan sumber resminya.
      </p>
      <a className="fo-link" href="#cara-kerja">
        Lihat 4 fitur utama <span aria-hidden="true">→</span>
      </a>
    </Page>,

    <Page key="sim-grid" n={6} side="l" className="fo-field">
      <p className="fo-kicker">Pratinjau · Data simulasi</p>
      <div className="fo-sim-list">
        {DEMO_SCHOLARSHIPS.map((item) => (
          <div className="fo-sim-item" key={item.id}>
            <span className="fo-sim-meta">
              {item.category} · {item.educationLevels.join(" / ")}
            </span>
            <strong>{item.title}</strong>
            <p>Tenggat contoh: {formatScholarshipDate(item.deadlineDate)}</p>
          </div>
        ))}
      </div>
      <p className="fo-note">
        Ilustrasi fiktif untuk demo, bukan jadwal pendaftaran resmi.
      </p>
    </Page>,

    <Page key="checklist-page" n={7} side="r" className="fo-book">
      <p className="fo-kicker">Persiapan · Checklist</p>
      <div className="fo-book-row">
        <div className="fo-mini-card" aria-hidden="true">
          <span>
            Cek
            <br />
            Berkas
          </span>
          <small>2 / 3 selesai</small>
        </div>
        <div>
          <h3 className="fo-h">Centang satu per satu</h3>
          <p>
            Catat status surat aktif kuliah, ringkasan prestasi, hingga draf
            esai langsung di akunmu tanpa perlu mengunggah dokumen pribadi.
          </p>
          <p className="fo-out">Tersimpan privat di akun</p>
          <Link className="fo-btn" href="/demo/">
            Buka katalog demo
          </Link>
        </div>
      </div>
    </Page>,

    <Page key="principles" n={8} side="l" className="fo-press">
      <p className="fo-kicker">Prinsip &amp; privasi</p>
      {PRINCIPLES.map(([quote, by]) => (
        <figure key={by}>
          <blockquote>{quote}</blockquote>
          <figcaption>{by}</figcaption>
        </figure>
      ))}
      <p className="fo-kicker is-small">Cakupan jenjang</p>
      <p className="fo-clients">{LEVELS.join(" · ")}</p>
    </Page>,

    <Page key="contact" n={9} side="r" className="fo-contact">
      <p className="fo-kicker">Mulai sekarang</p>
      <h3 className="fo-h">
        Siap menyusun target beasiswamu lebih rapi hari ini?
      </h3>
      <p className="fo-chip">
        <i aria-hidden="true" /> Gratis untuk mahasiswa
      </p>
      <button
        className={`fo-copy${copied ? ` is-${copied}` : ""}`}
        type="button"
        onClick={copy}
      >
        <span>{EMAIL}</span>
        <em>
          {copied === "ok"
            ? "Tersalin ✓"
            : copied === "fail"
              ? "Pilih untuk salin"
              : "Salin"}
        </em>
      </button>
      <div className="fo-row">
        <Link className="fo-btn" href="/daftar/">
          Daftar akun
        </Link>
        <Link className="fo-btn is-line" href="/login/">
          Masuk
        </Link>
      </div>
      <p className="fo-socials">
        <Link href="/demo/">Katalog Demo</Link> ·{" "}
        <Link href="/privasi/">Pemberitahuan Privasi</Link>
      </p>
    </Page>,

    <Page key="back" n={10} side="l" className="fo-back" bleed>
      <p className="fo-back-big">
        Persiapan rapi,
        <br />
        peluang dekat.
      </p>
      <p className="fo-back-small">
        Disusun untuk mahasiswa Indonesia. Periksa selalu situs resmi
        penyelenggara sebelum mendaftar.
      </p>
      <div className="fo-barcode" aria-hidden="true">
        {Array.from({ length: 34 }, (_, i) => (
          <i key={i} style={{ width: [1, 2, 1, 3, 1, 2][i % 6] }} />
        ))}
      </div>
      <p className="fo-back-price">KarsaBeasiswa · {ISSUE}</p>
    </Page>,
  ];

  const visible = (face: number) =>
    face === spread * 2 || face === spread * 2 - 1;

  return (
    <section
      aria-labelledby="handbook-heading"
      className={`fo${narrow ? " is-narrow" : ""}`}
      id="panduan"
      ref={root}
      style={{ "--spreads": L } as CSSProperties}
      tabIndex={-1}
    >
      <div className="fo-section-head">
        <div>
          <p className="fo-section-eyebrow">Buku saku interaktif</p>
          <h2 className="fo-section-title" id="handbook-heading">
            Balik halaman untuk membaca panduan singkat.
          </h2>
        </div>
        <p className="fo-section-hint">
          {narrow
            ? "Geser kartu ke samping untuk membaca tiap halaman panduan."
            : "Seret halaman, klik sudut kanan bawah, atau gunakan tombol panah ← →."}
        </p>
      </div>

      {narrow ? (
        <div
          className="fo-deck"
          onScroll={(e) => {
            const d = e.currentTarget;
            const mid = d.scrollLeft + d.clientWidth / 2;
            let i = 0;
            Array.from(d.children).forEach((c, k) => {
              const el = c as HTMLElement;
              if (el.offsetLeft <= mid) i = k;
            });
            setSpread(Math.floor((i + 1) / 2));
          }}
        >
          {faces}
        </div>
      ) : (
        <div className="fo-stage">
          <button
            aria-label="Halaman sebelumnya"
            className="fo-arrow is-prev"
            disabled={spread === 0}
            onClick={() => go(spread - 1)}
            type="button"
          >
            ←
          </button>
          <div
            aria-label={`${SPREADS[spread]}. Gunakan tombol panah kiri atau kanan untuk membalik halaman.`}
            aria-roledescription="buku panduan"
            className="fo-book-3d"
            onDragStart={(e) => e.preventDefault()}
            onPointerCancel={onUp}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            ref={book}
            role="group"
            tabIndex={0}
          >
            <div className="fo-stack is-l" aria-hidden="true" />
            <div className="fo-stack is-r" aria-hidden="true" />
            <div className="fo-cast is-l" aria-hidden="true" />
            <div className="fo-cast is-r" aria-hidden="true" />
            {Array.from({ length: L }, (_, i) => (
              <div
                className="fo-leaf"
                key={i}
                ref={(el) => {
                  leaves.current[i] = el;
                }}
              >
                <div className="fo-face is-front" inert={!visible(i * 2)}>
                  {faces[i * 2]}
                </div>
                <div className="fo-face is-back" inert={!visible(i * 2 + 1)}>
                  {faces[i * 2 + 1]}
                </div>
                <div className="fo-bend" aria-hidden="true" inert>
                  <Bend back={faces[i * 2 + 1]} front={faces[i * 2]} />
                </div>
              </div>
            ))}
            {spread < L && <span className="fo-corner" aria-hidden="true" />}
          </div>
          <button
            aria-label="Halaman berikutnya"
            className="fo-arrow is-next"
            disabled={spread === L}
            onClick={() => go(spread + 1)}
            type="button"
          >
            →
          </button>
        </div>
      )}

      <div className="fo-bottom">
        <div className="fo-save">
          <button
            aria-label="Simpan panduan ini"
            aria-pressed={saved}
            className={`fo-heart${saved ? " is-on" : ""}`}
            onClick={() => {
              setSaved((v) => !v);
              if (!saved) setBurst((b) => b + 1);
            }}
            type="button"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
            </svg>
            {burst > 0 && (
              <span aria-hidden="true" className="fo-burst" key={burst}>
                {Array.from({ length: 8 }, (_, i) => (
                  <i
                    key={i}
                    style={{ "--a": `${i * 45}deg` } as CSSProperties}
                  />
                ))}
              </span>
            )}
          </button>
          <div>
            <p className="fo-save-t">{SPREADS[spread]}</p>
            <p className="fo-save-s">
              {ISSUE} · {saved ? "Tersimpan" : "Simpan panduan"}
            </p>
          </div>
        </div>

        <div aria-label="Halaman buku panduan" className="fo-dots" role="tablist">
          {SPREADS.map((t, i) => (
            <button
              aria-label={t}
              aria-selected={spread === i}
              key={t}
              onClick={() => go(i)}
              role="tab"
              type="button"
            />
          ))}
        </div>

        <Link className="fo-demo-link" href="/demo/">
          Buka demo ↗
        </Link>
      </div>

      <p aria-live="polite" className="fo-sr">
        {SPREADS[spread]}
        {copied === "ok" ? ". Email tersalin." : ""}
      </p>
    </section>
  );
}
