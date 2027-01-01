import { useEffect, useRef } from "react";
import { ArchitectureGraph } from "../dashboard/ArchitectureGraph";
import { ScrollScrubVideo } from "../animations/ScrollScrubVideo";
import { ARCHITECTURE_EDGES, ARCHITECTURE_NODES } from "../../lib/sampleData";
import { ensureGsapRegistered, gsap } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const CONVERGING_CHIPS = [
  "auth_middleware.py",
  "repo_indexer.py",
  "ArchitectureGraph.tsx",
  "schema.sql",
  "ast_parser.py",
  "session_service.py",
];

export function Scene4Clarity() {
  const sectionRef = useRef<HTMLElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const scanBeamRef = useRef<HTMLDivElement>(null);
  const graphWrapRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      const ctx = gsap.context(() => {
        const chips = chipsRef.current?.querySelectorAll(".converge-chip") ?? [];
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=140%",
            pin: true,
            scrub: 1,
          },
        });

        tl.fromTo(
          chips,
          { opacity: 0.95, y: 0, scale: 1.04 },
          { opacity: 0.25, y: 18, scale: 0.85, stagger: 0.06, ease: "none" },
          0
        )
          .fromTo(
            scanBeamRef.current,
            { xPercent: -110, opacity: 0.9 },
            { xPercent: 110, opacity: 0.25, ease: "none" },
            0.05
          )
          .fromTo(
            graphWrapRef.current,
            {
              opacity: 0.35,
              scale: 0.88,
              y: 38,
              rotateX: 28,
              transformPerspective: 1400,
            },
            {
              opacity: 1,
              scale: 1,
              y: 0,
              rotateX: 0,
              transformPerspective: 1400,
              ease: "none",
            },
            0.12
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  return (
    <section
      id="scene-4"
      ref={sectionRef}
      className="relative flex min-h-screen items-center overflow-hidden bg-gradient-to-b from-[#040611] via-[#070d24] to-[#040611] py-20"
    >
      {/* Optional scroll-scrubbed transformation video behind the graph */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-45">
        <ScrollScrubVideo
          src="/videos/chaos-to-structure.mp4"
          slotLabel="Chaos to structure transformation video"
          triggerRef={sectionRef}
          fallback={
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_60%)]" />
          }
          showPlaceholderBadge={false}
        />
      </div>

      {/* Sweeping cyan-violet scan beam synced to scroll */}
      <div
        ref={scanBeamRef}
        className="scan-beam pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 opacity-0"
        aria-hidden="true"
      />
      <div className="relative z-20 mx-auto w-full max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-950/50 px-3.5 py-1 text-xs font-medium text-violet-200">
              Scene 04 — The Solution
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              From complexity to{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-400 bg-clip-text text-transparent">
                clarity.
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-300">
            Scattered files converge into an interconnected architecture map
            spanning frontend, backend, database, dependencies, and complexity
            insights.
          </p>
        </div>

        {/* Converging file chips */}
        <div
          ref={chipsRef}
          className="flex flex-wrap items-center gap-2"
          aria-hidden="true"
        >
          {CONVERGING_CHIPS.map((chip) => (
            <span
              key={chip}
              className="converge-chip rounded-lg border border-cyan-400/30 bg-slate-950/80 px-3 py-1 font-mono text-[11px] text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.15)]"
            >
              {chip}
            </span>
          ))}
        </div>

        {/* Animated React Flow Architecture Graph */}
        <div ref={graphWrapRef} className="relative">
          <div
            className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-violet-600/20 via-cyan-500/20 to-blue-600/20 blur-xl"
            aria-hidden="true"
          />
          <div className="relative">
            <ArchitectureGraph
              heightClass="h-[380px] sm:h-[420px]"
              interactive={false}
              nodes={ARCHITECTURE_NODES}
              edges={ARCHITECTURE_EDGES}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
