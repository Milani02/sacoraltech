"use client";

import { useEffect, useRef } from "react";
import localFont from "next/font/local";

// Fontes locais: o next/font/google quebrava o build no servidor de deploy.
const greatVibes = localFont({
  src: "../../fonts/great-vibes.woff2",
  weight: "400",
  display: "swap",
});
const cormorant = localFont({
  src: [
    { path: "../../fonts/cormorant-garamond.woff2", weight: "300 700", style: "normal" },
    { path: "../../fonts/cormorant-garamond-italic.woff2", weight: "300 700", style: "italic" },
  ],
  display: "swap",
});

// Tem que bater com o atraso/duração de .xmas-write e .xmas-pen no globals.css.
const WRITE_DELAY = 400;
const WRITE_MS = 2400;

function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="currentColor" />
    </svg>
  );
}

/**
 * "Feliz Natal e um Próspero Ano Novo" para o painel claro do login.
 * O título é escrito por uma caneta dourada (que solta poeira nos fogos)
 * e, ao terminar, dispara uma salva de fogos sobre o texto.
 */
export function ChristmasGreeting() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const start = performance.now() + WRITE_DELAY;
    const tick = (now: number) => {
      if (now >= start && tipRef.current) {
        const r = tipRef.current.getBoundingClientRect();
        window.dispatchEvent(
          new CustomEvent("login:pen", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }),
        );
      }
      if (now < start + WRITE_MS) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const salvo = setTimeout(() => {
      const el = titleRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      window.dispatchEvent(
        new CustomEvent("login:salvo", {
          detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width },
        }),
      );
    }, WRITE_DELAY + WRITE_MS - 150);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(salvo);
    };
  }, []);

  return (
    <div className="relative flex select-none flex-col items-center text-center">
      {/* halo dourado atrás do texto */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-[min(560px,95%)] -translate-x-1/2 -translate-y-1/2"
        style={{ background: "radial-gradient(closest-side, rgba(251,191,36,0.16), rgba(251,191,36,0.06) 55%, transparent)" }}
        aria-hidden
      />

      <div
        className={`${cormorant.className} xmas-fade-up relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.4em] text-amber-700`}
      >
        <Sparkle className="size-3" />
        Boas Festas
        <Sparkle className="size-3" />
      </div>

      <div className="relative">
        <h2
          ref={titleRef}
          className={`${greatVibes.className} xmas-write xmas-title px-6 py-1 text-8xl leading-[1.25]`}
        >
          Feliz Natal
        </h2>
        {/* ponta luminosa da caneta, corre junto com a revelação */}
        <span className="xmas-pen pointer-events-none absolute inset-y-0 left-0" aria-hidden>
          <span
            ref={tipRef}
            className="absolute right-0 top-1/2 size-2.5 -translate-y-1/2 translate-x-1/2 rounded-full"
            style={{ background: "#fff7d6", boxShadow: "0 0 10px 4px #fbbf24, 0 0 26px 10px #f59e0b88" }}
          />
        </span>

        {/* brilhos piscando ao redor do título */}
        <Sparkle className="xmas-twinkle absolute -left-2 top-3 size-4 text-amber-500" style={{ animationDelay: "0.2s" }} />
        <Sparkle className="xmas-twinkle absolute -right-1 top-0 size-5 text-amber-400" style={{ animationDelay: "1.1s" }} />
        <Sparkle className="xmas-twinkle absolute bottom-2 right-6 size-3 text-rose-500" style={{ animationDelay: "0.7s" }} />
        <Sparkle className="xmas-twinkle absolute bottom-0 left-10 size-3 text-emerald-600" style={{ animationDelay: "1.6s" }} />
      </div>

      <div className="xmas-fade-up relative mt-1 flex items-center gap-3" style={{ animationDelay: "2.5s" }}>
        <span className="h-px w-12" style={{ background: "linear-gradient(90deg, transparent, #d97706)" }} aria-hidden />
        <p className={`${cormorant.className} text-3xl font-medium italic tracking-wide text-emerald-900`}>
          e um Próspero Ano Novo
        </p>
        <span className="h-px w-12" style={{ background: "linear-gradient(90deg, #d97706, transparent)" }} aria-hidden />
      </div>
    </div>
  );
}
