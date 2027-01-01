import { useEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

/**
 * Lightweight, pointer-events-none glowing cyan-to-pink holographic cursor trail.
 * Automatically disabled when prefers-reduced-motion is enabled or on coarse touch pointers.
 */
export function NeonCursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const points: TrailPoint[] = [];
    const maxLife = 22;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMove = (e: PointerEvent) => {
      points.push({ x: e.clientX, y: e.clientY, age: 0 });
      if (points.length > 42) points.shift();
    };

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, width, height);

      for (let i = points.length - 1; i >= 0; i--) {
        points[i].age += 1;
        if (points[i].age >= maxLife) {
          points.splice(i, 1);
        }
      }

      if (points.length < 2) return;

      for (let i = 1; i < points.length; i++) {
        const p0 = points[i - 1];
        const p1 = points[i];
        const t = i / points.length;
        const alpha = (1 - p1.age / maxLife) * 0.65;

        const r = Math.round(56 + (255 - 56) * t);
        const g = Math.round(217 + (46 - 217) * t);
        const b = Math.round(245 + (159 - 245) * t);

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5 + t * 2.5;
        ctx.lineCap = "round";
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.75)`;
        ctx.shadowBlur = 10;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 hidden md:block"
      aria-hidden="true"
    />
  );
}
