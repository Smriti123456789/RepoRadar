import { useEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface Petal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  rotation: number;
  rotSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  flipPhase: number;
  flipSpeed: number;
  opacity: number;
  baseColor: string;
  tipColor: string;
}

const PETAL_COLORS = [
  { base: "#f9a8d4", tip: "#fdf2f8" }, // soft sakura pink
  { base: "#fbcfe8", tip: "#ffffff" }, // pale blush
  { base: "#f472b6", tip: "#fce7f3" }, // rose pink
  { base: "#f7b2d9", tip: "#fff5fa" }, // delicate pastel pink
];

function createPetal(width: number, height: number, scatterY = false): Petal {
  const depth = Math.random();
  const palette =
    PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
  return {
    x: Math.random() * (width + 100) - 50,
    y: scatterY ? Math.random() * height : -18 - Math.random() * 60,
    size: 3.2 + depth * 3.8,
    speedY: 0.35 + depth * 0.65,
    speedX: 0.14 + Math.random() * 0.24,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.024,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 0.008 + Math.random() * 0.012,
    swayAmp: 0.32 + Math.random() * 0.6,
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: 0.014 + Math.random() * 0.022,
    opacity: 0.25 + depth * 0.35,
    baseColor: palette.base,
    tipColor: palette.tip,
  };
}

function drawPetal(ctx: CanvasRenderingContext2D, p: Petal) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  // Subtle 3D tumbling illusion
  const flipScale = 0.4 + 0.6 * Math.abs(Math.cos(p.flipPhase));
  ctx.scale(1, flipScale);

  const s = p.size;
  const grad = ctx.createLinearGradient(0, -s, 0, s);
  grad.addColorStop(0, p.tipColor);
  grad.addColorStop(0.6, p.baseColor);
  grad.addColorStop(1, p.baseColor);

  ctx.globalAlpha = p.opacity;
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, s * 0.92);
  ctx.bezierCurveTo(-s * 0.62, s * 0.44, -s * 0.66, -s * 0.52, -s * 0.14, -s * 0.9);
  ctx.quadraticCurveTo(0, -s * 0.64, s * 0.14, -s * 0.9);
  ctx.bezierCurveTo(s * 0.66, -s * 0.52, s * 0.62, s * 0.44, 0, s * 0.92);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Ambient small pink falling sakura petals rendered on a lightweight 2D canvas.
 * Replaces the 3D particle dust while keeping pointer-events disabled.
 */
export function ThreeAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 640;
    const petalCount = isMobile ? 12 : 24;
    const petals: Petal[] = Array.from({ length: petalCount }, () =>
      createPetal(width, height, true)
    );

    let lastScrollY = window.scrollY;
    let scrollImpulse = 0;
    const onScroll = () => {
      const current = window.scrollY;
      const delta = current - lastScrollY;
      lastScrollY = current;
      scrollImpulse = Math.max(-3.5, Math.min(3.5, scrollImpulse + delta * 0.01));
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, width, height);

      scrollImpulse *= 0.92;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += p.swaySpeed;
        p.flipPhase += p.flipSpeed;
        p.rotation += p.rotSpeed;

        p.x += p.speedX + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.speedY + scrollImpulse * 0.3;

        if (p.y > height + 24 || p.x > width + 70 || p.x < -70) {
          petals[i] = createPetal(width, height, false);
        }

        drawPetal(ctx, petals[i]);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-10"
      aria-hidden="true"
    />
  );
}
