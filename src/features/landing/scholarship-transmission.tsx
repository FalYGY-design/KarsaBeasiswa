"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  GLYPH_SETS,
  ScholarshipTransmissionEngine,
  type GlyphSet,
} from "./transmission-engine";
import "./scholarship-transmission.css";

gsap.registerPlugin(ScrollTrigger);

const FALLBACK_MONO =
  '"IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, monospace';
const SETS = Object.keys(GLYPH_SETS) as GlyphSet[];

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function ScholarshipTransmissionSection() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ScholarshipTransmissionEngine | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const logRef = useRef<HTMLPreElement>(null);
  const statRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef(0);
  const inViewRef = useRef(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isTouch = useMediaQuery("(pointer: coarse)");

  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [glyphs, setGlyphs] = useState<GlyphSet>("ascii");

  /* ------------------------------------------------------------ engine */
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let disposed = false;
    let engine: ScholarshipTransmissionEngine | null = null;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;

    const onVis = () => {
      if (document.hidden || !inViewRef.current) engine?.pause();
      else engine?.play();
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      setStatus("failed");
    };

    const nextMono = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-ibm-plex-mono")
      .trim();
    const monoFont = nextMono
      ? `${nextMono}, ui-monospace, "SFMono-Regular", Menlo, monospace`
      : FALLBACK_MONO;

    const fontWait =
      typeof document !== "undefined" && document.fonts?.load
        ? document.fonts.load(`500 50px ${monoFont}`).catch(() => undefined)
        : Promise.resolve();

    Promise.race([
      fontWait,
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]).then(() => {
      if (disposed) return;
      try {
        engine = new ScholarshipTransmissionEngine(canvas, { font: monoFont });
      } catch (err) {
        console.warn("[karsa-dekode] WebGL unavailable", err);
        setStatus("failed");
        return;
      }
      engineRef.current = engine;
      engine.resize(stage.clientWidth, stage.clientHeight);
      ro = new ResizeObserver(() =>
        engine?.resize(stage.clientWidth, stage.clientHeight),
      );
      ro.observe(stage);

      io = new IntersectionObserver(
        ([entry]) => {
          inViewRef.current = Boolean(entry?.isIntersecting);
          onVis();
        },
        { rootMargin: "220px 0px" },
      );
      if (trackRef.current) io.observe(trackRef.current);

      document.addEventListener("visibilitychange", onVis);
      canvas.addEventListener("webglcontextlost", onLost);

      // Render one immediate frame so the canvas is crisp before viewport entry
      const rect = trackRef.current?.getBoundingClientRect();
      inViewRef.current = Boolean(
        rect && rect.bottom > -220 && rect.top < window.innerHeight + 220,
      );
      if (inViewRef.current && !document.hidden) {
        engine.play();
      }
      setStatus("ready");
    });

    return () => {
      disposed = true;
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onLost);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setStatic(reduced);
  }, [reduced, status]);

  useEffect(() => {
    engineRef.current?.setGlyphs(glyphs);
  }, [glyphs, status]);

  /* ---------------------------------------------- pointer: lens, drag, pulse */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || status !== "ready") return;

    const local = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const isUi = (e: PointerEvent) =>
      !!(e.target as HTMLElement).closest("button, a");
    let down: { x: number; y: number; moved: number } | null = null;

    const move = (e: PointerEvent) => {
      const p = local(e);
      const eng = engineRef.current;
      if (!eng) return;
      if (down) {
        const dx = p.x - down.x;
        down.moved += Math.abs(dx) + Math.abs(p.y - down.y);
        down.x = p.x;
        down.y = p.y;
        eng.nudgeYaw(dx * 0.008);
      }
      const active = e.pointerType === "mouse" ? !isUi(e) : !!down;
      eng.setPointer(p.x, p.y, active);
    };

    const press = (e: PointerEvent) => {
      if (isUi(e)) return;
      const p = local(e);
      down = { x: p.x, y: p.y, moved: 0 };
      engineRef.current?.setPointer(p.x, p.y, true);
    };

    const release = (e: PointerEvent) => {
      if (!down) return;
      const p = local(e);
      if (down.moved < 8) engineRef.current?.pulseAt(p.x, p.y);
      down = null;
      if (e.pointerType !== "mouse") {
        engineRef.current?.setPointer(p.x, p.y, false);
      }
    };

    const leave = (e: PointerEvent) => {
      down = null;
      const p = local(e);
      engineRef.current?.setPointer(p.x, p.y, false);
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", leave);
    stage.addEventListener("pointerleave", leave);

    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      stage.removeEventListener("pointercancel", leave);
      stage.removeEventListener("pointerleave", leave);
    };
  }, [status]);

  /* ------------------------------------------------ intro + scroll story */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const ctx = gsap.context(() => {
      if (!reduced) {
        gsap
          .timeline({
            defaults: { ease: "expo.out" },
            scrollTrigger: {
              trigger: track,
              start: "top 80%",
              once: true,
            },
          })
          .from(".tx-top > *", {
            opacity: 0,
            y: -8,
            duration: 0.75,
            stagger: 0.06,
          })
          .from(
            ".tx-head .li",
            { yPercent: 110, duration: 1.15, stagger: 0.08 },
            0.12,
          )
          .from(
            ".tx-aside__in, .tx-dock button, .tx-hint__in",
            { opacity: 0, duration: 0.9, stagger: 0.06 },
            0.35,
          );
      }

      const story = { p: 0 };
      const apply = (p: number) => {
        progressRef.current = p;
        const mobile = window.innerWidth < 700;
        const res = smooth(0, 0.34, p);
        engineRef.current?.setState({
          cell: (mobile ? 15 : 20) - res * (mobile ? 7 : 11),
          bloom: 0.3 + 0.7 * smooth(0.12, 0.58, p),
          pitch: 0.3 + 0.76 * smooth(0.28, 0.72, p),
          decode: smooth(0.64, 0.92, p),
        });
      };

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.to(story, { p: 1, duration: 1, onUpdate: () => apply(story.p) }, 0)
        .to(".tx-hint", { opacity: 0, duration: 0.08 }, 0.03)
        .to(
          ".tx-head, .tx-aside",
          { opacity: 0, y: -24, duration: 0.12, stagger: 0.02 },
          0.18,
        )
        .to(".tx-log, .tx-dock", { opacity: 0, duration: 0.08 }, 0.72)
        .fromTo(
          ".tx-final",
          { opacity: 0, y: 24, pointerEvents: "none" },
          { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.11 },
          0.81,
        );

      stRef.current = ScrollTrigger.create({
        trigger: track,
        start: () => `top top+=${window.innerWidth <= 479 ? 68 : 76}`,
        end: "bottom bottom",
        invalidateOnRefresh: true,
        animation: reduced ? undefined : tl,
        scrub: reduced ? false : 0.7,
        onUpdate(self) {
          if (!reduced) return;
          const p = self.progress > 0.8 ? 1 : self.progress > 0.35 ? 0.6 : 0;
          tl.progress(p);
          apply(p);
        },
      });
      apply(0);
    }, stageRef);

    return () => {
      stRef.current = null;
      ctx.revert();
    };
  }, [reduced]);

  // Keep engine state synced once WebGL initializes
  useEffect(() => {
    if (status !== "ready") return;
    stRef.current?.update();
    const p = stRef.current ? stRef.current.progress : progressRef.current;
    const mobile = window.innerWidth < 700;
    engineRef.current?.setState({
      cell: (mobile ? 15 : 20) - smooth(0, 0.34, p) * (mobile ? 7 : 11),
      bloom: 0.3 + 0.7 * smooth(0.12, 0.58, p),
      pitch: 0.3 + 0.76 * smooth(0.28, 0.72, p),
      decode: smooth(0.64, 0.92, p),
    });
  }, [status]);

  /* ------------------------------------ live log: real numbers from the engine */
  useEffect(() => {
    if (status !== "ready") return;
    const lines: string[] = [];
    const t0 = performance.now();
    const id = window.setInterval(
      () => {
        if (!inViewRef.current || document.hidden) return;
        const eng = engineRef.current;
        if (!eng) return;
        const s = eng.state;
        const secs = ((performance.now() - t0) / 1000)
          .toFixed(2)
          .padStart(6, "0");
        const yaw = ((((s.yaw * 180) / Math.PI) % 360) + 360) % 360;
        const pick = Math.floor(performance.now() / 180) % 4;
        const line =
          pick === 0
            ? `> t+${secs}  cell ${s.cell.toFixed(1)}px  orbit ${s.bloom.toFixed(2)}`
            : pick === 1
              ? `> t+${secs}  yaw ${yaw.toFixed(0).padStart(3, "0")}°  pitch ${((s.pitch * 180) / Math.PI).toFixed(0)}°`
              : pick === 2
                ? `> t+${secs}  march ${(eng.stats.scale * 100).toFixed(0)}%  ${eng.stats.fps} fps`
                : `> t+${secs}  dekode ${(s.decode * 100).toFixed(0).padStart(3, "0")}%  lensa ${s.lensR ? "aktif" : "siaga"}`;
        lines.push(line);
        if (lines.length > 14) lines.shift();
        if (logRef.current) logRef.current.textContent = lines.join("\n");
        if (statRef.current) {
          statRef.current.textContent = `${s.cell.toFixed(0)}px · ${eng.stats.fps} fps`;
        }
      },
      reduced ? 1000 : 180,
    );
    return () => window.clearInterval(id);
  }, [status, reduced]);

  const replay = () => {
    const st = stRef.current;
    if (!st) return;
    window.scrollTo({
      top: st.start,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="dekode"
      ref={trackRef}
      className="tx-root tx-track"
      data-status={status}
      aria-label="Visualisasi 3D KarsaBeasiswa — topi wisuda dirender sebagai teks langsung"
    >
      <div ref={stageRef} className="tx-stage">
        <canvas ref={canvasRef} className="tx-canvas" aria-hidden="true" />

        <div className="tx-top">
          <span>Karsa/Visual</span>
          <span className="tx-top__c">
            Dekode <em>№ 01</em>
          </span>
          <span className="tx-top__r">
            <i className="tx-dot" aria-hidden="true" /> Live ·{" "}
            <span ref={statRef}>—</span>
          </span>
        </div>

        <pre ref={logRef} className="tx-log" aria-hidden="true" />

        <h2 className="tx-head">
          <span className="ln">
            <span className="li">Setiap syarat</span>
          </span>
          <span className="ln">
            <span className="li">
              <em>jadi jelas.</em>
            </span>
          </span>
        </h2>

        <div className="tx-aside">
          <p className="tx-aside__in">
            Topi wisuda 3D, dirender langsung dari matematika menjadi teks,
            enam puluh kali per detik.{" "}
            {status === "failed"
              ? "Peramban ini tidak menjalankan WebGL, jadi visual 3D dinonaktifkan."
              : isTouch
                ? "Sentuh dan tahan untuk membuka lensa. Geser untuk memutar. Ketuk untuk gelombang."
                : "Arahkan kursor untuk membuka lensa. Seret untuk memutar. Klik untuk gelombang."}
          </p>
        </div>

        <div className="tx-hint" aria-hidden="true">
          <span className="tx-hint__in">Gulir untuk membuka lensa</span>
        </div>

        {/* Selalu terpasang agar timeline scroll tetap konsisten; disembunyikan hingga WebGL siap */}
        <div
          className="tx-dock"
          role="radiogroup"
          aria-label="Mode karakter tampilan"
          hidden={status !== "ready"}
        >
          {SETS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={glyphs === s}
              className={glyphs === s ? "is-active" : ""}
              onClick={() => setGlyphs(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="tx-final">
          <p className="tx-final__kicker">Terbuka penuh · 100%</p>
          <h3 className="tx-final__title">Siap melangkah.</h3>
          <p className="tx-final__body">
            Dari tumpukan syarat menjadi rencana persiapan yang terarah.
          </p>
          <div className="tx-final__actions">
            <Link href="/daftar/" className="tx-final__cta">
              Daftar akun <span aria-hidden="true">→</span>
            </Link>
            <button type="button" className="tx-final__btn" onClick={replay}>
              Putar ulang <span aria-hidden="true">↑</span>
            </button>
          </div>
        </div>

        {status === "loading" && (
          <div className="tx-loader" role="status">
            Menyelaraskan visual…
          </div>
        )}
      </div>
    </section>
  );
}
