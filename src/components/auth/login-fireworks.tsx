"use client";

import { useEffect, useRef } from "react";

/**
 * Fogos de artifício em canvas para o painel claro da tela de login.
 * - Foguetes sobem do rodapé e explodem em formatos variados
 *   (peônia, anel, estrela e salgueiro dourado com estalos).
 * - Ouve `login:pen` (poeira dourada da caneta que escreve a saudação)
 *   e `login:salvo` (salva de fogos quando a escrita termina).
 * - Desligado para quem prefere movimento reduzido.
 */

type Point = { x: number; y: number };

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  trail: Point[];
  trailLen: number;
  flicker: boolean;
  crackle: boolean;
};

type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  palette: string[];
  trail: Point[];
};

// Cores saturadas o bastante para aparecer sobre fundo claro.
const PALETTES = [
  ["#e11d48", "#fb7185", "#f59e0b"], // carmim + ouro
  ["#d97706", "#f59e0b", "#fbbf24"], // ouro
  ["#15803d", "#22c55e", "#f59e0b"], // verde + ouro
  ["#1d4ed8", "#3b82f6", "#e11d48"], // azul + carmim
  ["#9333ea", "#c084fc", "#ec4899"], // violeta + rosa
];
const GOLD = ["#b45309", "#d97706", "#f59e0b"];

const MAX_SPARKS = 1400;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

function spark(x: number, y: number, angle: number, speed: number, color: string, opts: Partial<Spark> = {}): Spark {
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    age: 0,
    life: rand(55, 80),
    color,
    size: 2.6,
    gravity: 0.05,
    drag: 0.975,
    trail: [],
    trailLen: 9,
    flicker: false,
    crackle: false,
    ...opts,
  };
}

function burst(x: number, y: number, palette: string[], scale: number): Spark[] {
  const kind = pick(["peony", "peony", "ring", "star", "willow"] as const);
  const out: Spark[] = [];

  if (kind === "peony") {
    const n = 90;
    for (let i = 0; i < n; i++) {
      out.push(
        spark(x, y, rand(0, Math.PI * 2), rand(1.6, 4.2) * scale, pick(palette), {
          flicker: Math.random() < 0.3,
          crackle: Math.random() < 0.12,
        }),
      );
    }
  } else if (kind === "ring") {
    const n = 52;
    const tilt = rand(0.45, 1);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const s = spark(x, y, a, 3.6 * scale, palette[0], { life: rand(60, 72) });
      s.vy *= tilt; // anel visto em perspectiva
      out.push(s);
    }
    for (let i = 0; i < 18; i++) {
      out.push(spark(x, y, rand(0, Math.PI * 2), rand(0.4, 1.4) * scale, palette[2], { life: 45, size: 1.6 }));
    }
  } else if (kind === "star") {
    const n = 90;
    const rot = rand(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // raio modulado em 5 pontas
      const r = 0.45 + 0.55 * Math.abs(Math.cos((a * 5) / 2));
      out.push(spark(x, y, a + rot, 4 * r * scale, i % 3 ? palette[1] : palette[2], { life: rand(60, 75) }));
    }
  } else {
    // salgueiro dourado: cai devagar com rastro longo e estalos no fim
    const n = 64;
    for (let i = 0; i < n; i++) {
      out.push(
        spark(x, y, rand(0, Math.PI * 2), rand(1.2, 3.2) * scale, pick(GOLD), {
          life: rand(95, 130),
          gravity: 0.035,
          drag: 0.965,
          trailLen: 16,
          size: 2,
          crackle: Math.random() < 0.3,
          flicker: true,
        }),
      );
    }
  }
  return out;
}

export function LoginFireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    const scale = () => Math.min(1.6, Math.max(1, width / 480));

    const launch = () => {
      if (!width) return;
      const targetY = height * rand(0.18, 0.45); // abaixo do logo
      const x = width * rand(0.12, 0.88);
      const g = 0.07;
      rockets.push({
        x,
        y: height + 8,
        vx: rand(-0.6, 0.6),
        vy: -Math.sqrt(2 * g * (height + 8 - targetY)) * 1.02,
        targetY,
        palette: pick(PALETTES),
        trail: [],
      });
    };

    const toLocal = (p: Point) => {
      const r = canvas.getBoundingClientRect();
      return { x: p.x - r.left, y: p.y - r.top };
    };

    const onPen = (e: Event) => {
      const { x, y } = toLocal((e as CustomEvent<Point>).detail);
      for (let i = 0; i < 2; i++) {
        sparks.push(
          spark(x, y, rand(0, Math.PI * 2), rand(0.3, 1.4), pick(GOLD), {
            life: rand(26, 40),
            size: 1.4,
            gravity: 0.03,
            trailLen: 3,
            flicker: true,
          }),
        );
      }
    };
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onSalvo = (e: Event) => {
      const detail = (e as CustomEvent<Point & { width: number }>).detail;
      const c = toLocal(detail);
      [-0.38, 0, 0.38].forEach((dx, i) => {
        timers.push(
          setTimeout(() => {
            sparks.push(...burst(c.x + dx * detail.width, c.y - rand(30, 70), pick(PALETTES), scale()));
          }, i * 220),
        );
      });
    };
    window.addEventListener("login:pen", onPen);
    window.addEventListener("login:salvo", onSalvo);

    let raf = 0;
    let last = performance.now();
    let nextLaunch = last + 600;

    const frame = (now: number) => {
      const dt = Math.min(now - last, 48) / 16.67;
      last = now;

      if (now >= nextLaunch) {
        launch();
        if (Math.random() < 0.25) launch();
        nextLaunch = now + rand(800, 1700);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";

      // foguetes subindo
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();
        r.vy += 0.07 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        for (let t = 1; t < r.trail.length; t++) {
          ctx.globalAlpha = (t / r.trail.length) * 0.7;
          ctx.strokeStyle = "#d97706";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(r.trail[t - 1].x, r.trail[t - 1].y);
          ctx.lineTo(r.trail[t].x, r.trail[t].y);
          ctx.stroke();
        }

        if (r.y <= r.targetY || r.vy >= -0.5) {
          sparks.push(...burst(r.x, r.y, r.palette, scale()));
          rockets.splice(i, 1);
        }
      }

      // faíscas
      const born: Spark[] = [];
      for (const s of sparks) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > s.trailLen) s.trail.shift();
        const drag = Math.pow(s.drag, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.age += dt;

        const p = s.age / s.life;
        let alpha = Math.max(0, 1 - Math.pow(p, 1.6));
        if (s.flicker && Math.random() < 0.35) alpha *= 0.35;

        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        for (let t = 1; t < s.trail.length; t++) {
          ctx.globalAlpha = alpha * (t / s.trail.length) * 0.85;
          ctx.beginPath();
          ctx.moveTo(s.trail[t - 1].x, s.trail[t - 1].y);
          ctx.lineTo(s.trail[t].x, s.trail[t].y);
          ctx.stroke();
        }
        // brilho suave + cabeça da faísca
        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha * 0.22;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.85, 0, Math.PI * 2);
        ctx.fill();

        // estalos: pequenas faíscas extras quando a faísca se apaga
        if (s.crackle && p >= 1) {
          for (let k = 0; k < 5; k++) {
            born.push(
              spark(s.x, s.y, rand(0, Math.PI * 2), rand(0.6, 1.6), "#f59e0b", {
                life: rand(12, 20),
                size: 1.2,
                trailLen: 2,
              }),
            );
          }
        }
      }
      sparks = sparks.filter((s) => s.age < s.life).concat(born);
      if (sparks.length > MAX_SPARKS) sparks = sparks.slice(sparks.length - MAX_SPARKS);
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      timers.forEach(clearTimeout);
      window.removeEventListener("login:pen", onPen);
      window.removeEventListener("login:salvo", onSalvo);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 -z-10 size-full" aria-hidden />;
}
