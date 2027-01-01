import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  color: string;
  tipColor: string;
  kind: "petal" | "sparkle";
}

const BURST_COLORS = [
  { base: "#FFACD5", tip: "#FFF5FC" },
  { base: "#FFDBB6", tip: "#FFFFFF" },
  { base: "#DEC4FF", tip: "#FAF5FF" },
  { base: "#FF8ACB", tip: "#FFD2E8" },
  { base: "#BBA7ED", tip: "#FFF5FC" },
];

export function Footer() {
  const [bursting, setBursting] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (canvasRef.current) {
        canvasRef.current.remove();
        canvasRef.current = null;
      }
    };
  }, []);

  const triggerMagicBurst = useCallback((originX: number, originY: number) => {
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (canvasRef.current) {
      canvasRef.current.remove();
      canvasRef.current = null;
    }

    const canvas = document.createElement("canvas");
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;";
    document.body.appendChild(canvas);
    canvasRef.current = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particles: BurstParticle[] = Array.from({ length: 46 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 46 + (Math.random() - 0.5) * 0.35;
      const speed = 2.6 + Math.random() * 6.8;
      const palette =
        BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
      const kind: "petal" | "sparkle" =
        i % 3 === 0 ? "sparkle" : "petal";
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1.8 + Math.random() * 2.8),
        size: kind === "sparkle" ? 3 + Math.random() * 4.5 : 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.14,
        life: 0,
        maxLife: 62 + Math.random() * 38,
        color: palette.base,
        tipColor: palette.tip,
        kind,
      };
    });

    const drawSparkle = (p: BurstParticle, alpha: number) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.tipColor;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.4);
      ctx.quadraticCurveTo(s * 0.18, -s * 0.18, s * 1.4, 0);
      ctx.quadraticCurveTo(s * 0.18, s * 0.18, 0, s * 1.4);
      ctx.quadraticCurveTo(-s * 0.18, s * 0.18, -s * 1.4, 0);
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.18, 0, -s * 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawPetal = (p: BurstParticle, alpha: number) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;
      const s = p.size;
      const grad = ctx.createLinearGradient(0, -s, 0, s);
      grad.addColorStop(0, p.tipColor);
      grad.addColorStop(1, p.color);
      ctx.fillStyle = grad;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.bezierCurveTo(-s * 0.65, s * 0.45, -s * 0.68, -s * 0.5, -s * 0.14, -s * 0.9);
      ctx.quadraticCurveTo(0, -s * 0.64, s * 0.14, -s * 0.9);
      ctx.bezierCurveTo(s * 0.68, -s * 0.5, s * 0.65, s * 0.45, 0, s * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let ringRadius = 46;
    let ringAlpha = 0.78;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // Expanding glowing shockwave ring
      if (ringAlpha > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(originX, originY, ringRadius, 0, Math.PI * 2);
        const rg = ctx.createLinearGradient(
          originX - ringRadius,
          originY,
          originX + ringRadius,
          originY
        );
        rg.addColorStop(0, "#FFDBB6");
        rg.addColorStop(0.5, "#FFACD5");
        rg.addColorStop(1, "#DEC4FF");
        ctx.strokeStyle = rg;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = ringAlpha;
        ctx.stroke();
        ctx.restore();
        ringRadius += 10.5;
        ringAlpha *= 0.9;
      }

      let alive = 0;
      for (const p of particles) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        alive += 1;

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        // Gently float upward like magical sakura drifting to the top
        p.vy = p.vy * 0.95 - 0.08;
        p.rotation += p.rotSpeed;

        const t = p.life / p.maxLife;
        const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;

        if (p.kind === "sparkle") {
          drawSparkle(p, Math.max(0, alpha));
        } else {
          drawPetal(p, Math.max(0, alpha * 0.92));
        }
      }

      if (alive > 0 || ringAlpha > 0.01) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        canvas.remove();
        canvasRef.current = null;
        rafRef.current = 0;
      }
    };

    tick();
  }, []);

  const handleMagicScrollTop = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerMagicBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

    setBursting(true);
    setRippleKey((k) => k + 1);
    window.setTimeout(() => setBursting(false), 900);

    // Slight pause so you enjoy the bloom right as the smooth ascent begins
    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 140);
  };

  return (
    <footer id="about" className="relative z-20 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-[36px] border border-[#F0DFFF]/15 bg-[radial-gradient(ellipse_60%_70%_at_70%_20%,#69437B88,transparent_65%),linear-gradient(140deg,#372340,#211833_55%,#422346)] px-8 py-12 shadow-[0_24px_64px_rgba(10,6,18,0.55)] sm:px-14 sm:py-16">
        <p className="rr-eyebrow mb-6 text-[#D0BFDC]">
          06 / 06 · End of story
        </p>

        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-8">
            <h2 className="rr-neon-pink font-display text-[clamp(3.2rem,9vw,6.8rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
              RepoRadar
            </h2>

            <nav className="flex flex-wrap items-center gap-x-7 gap-y-2 text-sm font-semibold text-[#FFF5FC]">
              <a href="#cinematic-film" className="transition hover:text-[#FFD2E8]">
                Replay story
              </a>
              <a href="#scene-5" className="transition hover:text-[#FFD2E8]">
                Analyze
              </a>
              <a href="#dashboard-workspace" className="transition hover:text-[#FFD2E8]">
                Workspace
              </a>
              <a href="#security-panel" className="transition hover:text-[#FFD2E8]">
                Security
              </a>
            </nav>
          </div>

          <button
            type="button"
            onClick={handleMagicScrollTop}
            aria-label="Scroll back to top with sakura burst"
            className="group relative flex h-28 w-28 shrink-0 items-center justify-center overflow-visible rounded-full bg-gradient-to-br from-[#FFDBB6] via-[#FFB5DB] to-[#DEC4FF] text-[#170F21] shadow-[0_14px_38px_rgba(255,172,213,0.38)] transition duration-300 hover:scale-108 hover:shadow-[0_0_46px_rgba(255,172,213,0.6)] active:scale-95 sm:h-36 sm:w-36 cursor-pointer"
          >
            {rippleKey > 0 && (
              <span
                key={rippleKey}
                className="ms-ripple-active pointer-events-none absolute top-1/2 left-1/2 h-28 w-28 rounded-full border-2 border-[#FFD2E8] sm:h-36 sm:w-36"
                aria-hidden="true"
              />
            )}
            <ArrowUp
              className={`relative z-10 h-9 w-9 transition-transform duration-300 group-hover:-translate-y-1 sm:h-11 sm:w-11 ${
                bursting ? "ms-arrow-launched" : ""
              }`}
              strokeWidth={1.9}
            />
          </button>
        </div>
      </div>
    </footer>
  );
}
