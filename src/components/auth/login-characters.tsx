"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Painel de personagens animados.
 * - Flutuam suavemente e piscam de tempos em tempos.
 * - As pupilas seguem o mouse.
 * - Ao digitar o e-mail, o personagem laranja se inclina para o formulário (espia)
 *   e todos olham para o campo.
 * - Enquanto a senha está escondida, ficam de olhos abertos tentando ver.
 * - Quando a senha é revelada, fecham os olhos.
 */

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function Eyes({
  lr,
  ud,
  closed,
  size = 16,
  gap = 16,
  pupil = 7,
}: {
  lr: number;
  ud: number;
  closed: boolean;
  size?: number;
  gap?: number;
  pupil?: number;
}) {
  const range = size / 2 - pupil / 2 - 1;
  const tx = lr * range;
  const ty = ud * range * 0.7;
  return (
    <div className="flex items-center" style={{ gap }}>
      {[0, 1].map((i) => (
        <div
          key={i}
          className="flex items-center justify-center rounded-full bg-white"
          style={{
            width: size,
            height: closed ? 3 : size,
            transition: "height .18s ease",
          }}
        >
          {!closed ? (
            <div
              className="rounded-full bg-neutral-900"
              style={{
                width: pupil,
                height: pupil,
                transform: `translate(${tx}px, ${ty}px)`,
                transition: "transform .12s ease-out",
              }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ---------- Gorro de Natal ---------- */

const f1 = (n: number) => Math.round(n * 10) / 10;

/** Tufos de pelo da aba, em três fileiras ao longo de uma curva levemente arqueada. */
const FUR_TUFTS = Array.from({ length: 12 }, (_, i) => {
  const t = i / 11;
  const x = 16 + t * 168;
  const y = 124 + 8 * (2 * t - 1) ** 2;
  return [
    { cx: f1(x), cy: f1(y - 8), r: i % 2 ? 11 : 12.5 },
    { cx: f1(x), cy: f1(y + 1), r: 12 },
    { cx: f1(x + (i % 2 ? 3 : -3)), cy: f1(y + 9), r: i % 2 ? 11 : 10 },
  ];
}).flat();

/** Pequenos arcos que dão textura de pelúcia à aba. */
const FUR_TEXTURE = Array.from({ length: 14 }, (_, i) => {
  const t = (i + 0.5) / 14;
  const x = 20 + t * 160;
  const y = 124 + 8 * (2 * t - 1) ** 2 + ((i % 3) - 1) * 6;
  return `M${f1(x - 4)} ${f1(y)} q4 -4 8 0`;
});

const POMPOM_TUFTS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  return { cx: f1(176 + Math.cos(a) * 10), cy: f1(94 + Math.sin(a) * 10), r: i % 2 ? 7 : 8.5 };
});

/**
 * Gorro de Natal ilustrado (aba de pelúcia, dobras sombreadas e pompom).
 * O tamanho é dado pela largura da aba (`brim`), que deve acompanhar a
 * largura da cabeça do personagem no ponto em que o gorro encaixa; `sink`
 * é quanto a aba desce abaixo do topo da cabeça.
 */
function SantaHat({
  brim,
  sink,
  rotate = 0,
  offsetX = 0,
  flip = false,
}: {
  brim: number;
  sink: number;
  rotate?: number;
  offsetX?: number;
  /** Espelha o gorro (ponta caída para a esquerda). */
  flip?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  // A aba ocupa ~96% da largura do desenho e seu centro fica em y=125 de 170.
  const width = brim / 0.96;
  const top = sink - width * (125 / 200);

  return (
    <svg
      viewBox="0 0 200 170"
      width={width}
      height={width * 0.85}
      className="pointer-events-none absolute left-1/2 z-10 overflow-visible"
      style={{
        top,
        transform: `translateX(calc(-50% + ${offsetX}px)) rotate(${rotate}deg)${flip ? " scaleX(-1)" : ""}`,
      }}
    >
      <defs>
        <linearGradient id={`${id}red`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#f0464b" />
          <stop offset=".55" stopColor="#d21f2a" />
          <stop offset="1" stopColor="#9c111c" />
        </linearGradient>
        <linearGradient id={`${id}tip`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dc2832" />
          <stop offset="1" stopColor="#a3121d" />
        </linearGradient>
        <linearGradient id={`${id}fur`} gradientUnits="userSpaceOnUse" x1="0" y1="104" x2="0" y2="146">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#f5f7f9" />
          <stop offset="1" stopColor="#d3d9e1" />
        </linearGradient>
        <radialGradient id={`${id}pom`} cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".6" stopColor="#f2f4f7" />
          <stop offset="1" stopColor="#cdd3dc" />
        </radialGradient>
        <filter id={`${id}soft`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`${id}edge`}>
          <feDropShadow dx="0" dy="1.2" stdDeviation=".8" floodColor="#6b7684" floodOpacity=".45" />
        </filter>
      </defs>

      {/* sombra projetada na cabeça */}
      <ellipse cx="100" cy="146" rx="82" ry="7" fill="#000" opacity=".2" filter={`url(#${id}soft)`} />

      {/* corpo do gorro, com dobras em vinho */}
      <path d="M24 126 C24 84 46 44 92 26 C120 15 150 18 166 40 C160 62 150 90 156 126 Z" fill={`url(#${id}red)`} />
      <path d="M156 126 C150 90 158 62 166 40 C146 60 132 90 130 126 Z" fill="#7f0c16" opacity=".5" />
      <path d="M46 120 C46 88 62 58 92 40 C72 62 62 90 62 120 Z" fill="#fff" opacity=".14" />
      <g stroke="#7a0b14" fill="none" strokeLinecap="round">
        <path d="M80 120 C82 98 92 76 110 60" strokeWidth="3" opacity=".3" />
        <path d="M110 122 C110 106 116 90 128 78" strokeWidth="2.5" opacity=".25" />
      </g>

      {/* ponta caída + pompom (balança de leve) */}
      <g className="hat-tip">
        <path
          d="M116 22 C146 8 178 20 188 50 C192 64 188 80 182 90 C176 72 166 60 150 54 C142 40 132 30 116 22 Z"
          fill={`url(#${id}tip)`}
        />
        <path d="M150 54 C166 60 176 72 182 90 C170 78 158 70 140 66 C146 62 149 58 150 54 Z" fill="#6a0910" />
        <path d="M130 21 C154 14 174 24 182 44" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".22" />
        <g fill={`url(#${id}pom)`} filter={`url(#${id}edge)`}>
          {POMPOM_TUFTS.map((c, i) => (
            <circle key={i} {...c} />
          ))}
          <circle cx="176" cy="94" r="12" />
        </g>
        <g stroke="#c3cad3" fill="none" strokeWidth="1.2" strokeLinecap="round">
          <path d="M170 96 q3 -3 6 0" />
          <path d="M178 102 q3 -3 6 0" />
          <path d="M176 88 q3 -3 6 0" />
        </g>
      </g>

      {/* aba de pelúcia */}
      <g fill={`url(#${id}fur)`} filter={`url(#${id}edge)`}>
        {FUR_TUFTS.map((c, i) => (
          <circle key={i} {...c} />
        ))}
      </g>
      <g stroke="#c9d0d9" fill="none" strokeWidth="1.3" strokeLinecap="round" opacity=".8">
        {FUR_TEXTURE.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

export function LoginCharacters({
  emailFocused = false,
  passwordFocused = false,
  revealPassword = false,
}: {
  emailFocused?: boolean;
  passwordFocused?: boolean;
  revealPassword?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ lr: 0, ud: 0 });
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      const el = ref.current;
      const cx = el
        ? el.getBoundingClientRect().left + el.offsetWidth / 2
        : window.innerWidth / 2;
      const cy = el
        ? el.getBoundingClientRect().top + el.offsetHeight / 2
        : window.innerHeight / 2;
      setMouse({
        lr: clamp((e.clientX - cx) / 320, -1, 1),
        ud: clamp((e.clientY - cy) / 320, -1, 1),
      });
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    function schedule() {
      timeout = setTimeout(
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 140);
          schedule();
        },
        2400 + Math.random() * 2600,
      );
    }
    schedule();
    return () => clearTimeout(timeout);
  }, []);

  // Olhos fechados só quando a senha é revelada (ou piscando).
  const closed = revealPassword || blink;

  // Para onde olham: ao mexer no formulário, olham para o campo (direita/baixo);
  // caso contrário, seguem o mouse.
  const peeking = emailFocused;
  let look = mouse;
  if (passwordFocused && !revealPassword) {
    look = { lr: 0.7, ud: 0.4 }; // tentando ver a senha
  } else if (emailFocused) {
    look = { lr: 0.6, ud: 0.2 };
  }
  const { lr, ud } = look;

  // Laranja espia: sobe um pouco e inclina para o formulário (direita).
  const orangePeek = peeking
    ? "translateY(-12px) rotate(13deg)"
    : "translateY(0) rotate(0deg)";

  return (
    <div ref={ref} className="relative h-72 w-full max-w-md" aria-hidden>
      {/* personagem laranja (alto) */}
      <div
        className="char-bob absolute left-[18%] bottom-0 h-60 w-32"
        style={{ animationDelay: "0s" }}
      >
        <div
          className="size-full rounded-t-[3.5rem] transition-transform duration-500 ease-out"
          style={{ background: "var(--char-orange)", transform: orangePeek, transformOrigin: "bottom center" }}
        >
          <SantaHat brim={116} sink={16} rotate={-8} offsetX={4} />
          <div className="absolute left-1/2 top-9 -translate-x-1/2">
            <Eyes lr={lr} ud={ud} closed={closed} />
          </div>
        </div>
      </div>

      {/* personagem verde (estreito) */}
      <div
        className="char-bob absolute left-[42%] bottom-0 h-48 w-24"
        style={{ animationDelay: "0.8s" }}
      >
        <div
          className="size-full rounded-t-[3rem]"
          style={{ background: "var(--char-green)" }}
        >
          <SantaHat brim={86} sink={22} rotate={10} />
          <div className="absolute left-1/2 top-8 -translate-x-1/2">
            <Eyes lr={lr} ud={ud} closed={closed} size={13} gap={12} pupil={6} />
          </div>
        </div>
      </div>

      {/* personagem azul (domo grande) */}
      <div
        className="char-bob absolute left-0 bottom-0 h-44 w-52"
        style={{ animationDelay: "1.4s" }}
      >
        <div
          className="size-full rounded-t-full"
          style={{ background: "var(--char-blue)" }}
        >
          <SantaHat brim={110} sink={22} rotate={-20} offsetX={-40} flip />
          <div className="absolute left-1/2 top-16 -translate-x-1/2">
            <Eyes lr={lr} ud={ud} closed={closed} size={14} gap={28} pupil={6} />
          </div>
        </div>
      </div>

      {/* personagem amarelo (domo com boca) */}
      <div
        className="char-bob absolute right-0 bottom-0 h-52 w-40"
        style={{ animationDelay: "0.4s" }}
      >
        <div
          className="size-full rounded-t-full"
          style={{ background: "var(--char-yellow)" }}
        >
          <SantaHat brim={120} sink={24} rotate={7} />
          <div className="absolute left-1/2 top-12 -translate-x-1/2 flex flex-col items-center gap-3">
            <Eyes lr={lr} ud={ud} closed={closed} size={13} gap={26} pupil={6} />
            <div className="h-0.5 w-8 rounded-full bg-neutral-900/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
