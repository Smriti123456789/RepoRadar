import { useEffect, useRef } from "react";
import { GitBranch, Radar } from "lucide-react";
import { CharacterStage } from "../animations/CharacterStage";
import { RepoRadarLogo } from "../ui/RepoRadarLogo";
import { GlowButton } from "../ui/GlowButton";
import { ensureGsapRegistered, gsap } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const REORGANIZING_FILES = [
  { name: "auth_middleware.py", startX: -140, startY: -60 },
  { name: "repo_indexer.py", startX: 160, startY: -70 },
  { name: "ast_parser.py", startX: -120, startY: 50 },
  { name: "ArchitectureGraph.tsx", startX: 150, startY: 45 },
];

export function Scene3Arrival() {
  const sectionRef = useRef<HTMLElement>(null);
  const scanWaveRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const uiCardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      const ctx = gsap.context(() => {
        const orbs = orbitRef.current?.querySelectorAll(".reorg-chip") ?? [];
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=155%",
            pin: true,
            scrub: 1,
          },
        });

        tl.fromTo(
          scanWaveRef.current,
          { xPercent: -120, opacity: 0.95 },
          { xPercent: 140, opacity: 0.15, ease: "none" },
          0
        )
          .fromTo(
            logoWrapRef.current,
            { scale: 0.72, opacity: 0 },
            { scale: 1, opacity: 1, ease: "none" },
            0.05
          )
          .fromTo(
            orbs,
            {
              opacity: 0.9,
              x: (i: number) => REORGANIZING_FILES[i]?.startX ?? 0,
              y: (i: number) => REORGANIZING_FILES[i]?.startY ?? 0,
              scale: 1.05,
            },
            {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 0.92,
              stagger: 0.08,
              ease: "none",
            },
            0.12
          )
          .fromTo(
            uiCardRef.current,
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, ease: "none" },
            0.35
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  return (
    <section
      id="scene-3"
      ref={sectionRef}
      className="relative flex min-h-screen items-center overflow-hidden bg-[#040611] py-20"
    >
      {/* Ambient radial energy core */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.2),transparent_62%)]"
        aria-hidden="true"
      />

      {/* Glowing violet/cyan scanning wave */}
      <div
        ref={scanWaveRef}
        className="scan-beam pointer-events-none absolute inset-y-0 left-0 z-10 w-[45%] opacity-0"
        aria-hidden="true"
      />

      <div className="relative z-20 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: ARIA amazed */}
        <div className="order-2 mx-auto w-full max-w-md lg:order-1 lg:col-span-5">
          <CharacterStage
            pose="amazed"
            glowColor="cyan"
            alt="ARIA looking in awe as RepoRadar's scanning wave reorganizes the repository"
          />
        </div>

        {/* Right: RepoRadar Transformation + Animated URL Input */}
        <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-950/40 px-3.5 py-1 text-xs font-medium text-cyan-200">
            Scene 03 — The Transformation
          </div>

          {/* Glowing Logo + Scanning Rings */}
          <div
            ref={logoWrapRef}
            className="relative flex items-center gap-5 py-2"
          >
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
              <span
                className="animate-scan-pulse absolute inset-0 rounded-full border border-cyan-400/50"
                aria-hidden="true"
              />
              <span
                className="animate-radar-sweep absolute -inset-3 rounded-full border border-dashed border-violet-500/45"
                aria-hidden="true"
              />
              <RepoRadarLogo size={56} showWordmark={false} />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Scanning wave locks on.{" "}
                <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">
                  Files reorganize.
                </span>
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Disconnected modules connect into an intelligible architecture.
              </p>
            </div>
          </div>

          {/* Reorganizing file chips converging into order */}
          <div
            ref={orbitRef}
            className="flex flex-wrap items-center gap-2.5 py-1"
            aria-hidden="true"
          >
            {REORGANIZING_FILES.map((file) => (
              <span
                key={file.name}
                className="reorg-chip rounded-lg border border-cyan-400/35 bg-[#080d21]/90 px-3 py-1 font-mono text-[11px] text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.18)]"
              >
                {file.name}
              </span>
            ))}
          </div>

          {/* Futuristic URL Submission Interface (Visual Demonstration) */}
          <div
            ref={uiCardRef}
            className="glass-panel space-y-4 rounded-2xl border border-cyan-400/30 p-6 shadow-[0_0_50px_rgba(34,211,238,0.14)]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
                Repository Target
              </span>
              <span className="rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] text-violet-200">
                Visual Demonstration
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-violet-500/35 bg-[#050814] px-4 py-3">
                <GitBranch className="h-4 w-4 shrink-0 text-cyan-300" />
                <input
                  type="text"
                  readOnly
                  value="https://github.com/psf/requests"
                  aria-label="Demonstration GitHub Repository URL"
                  className="w-full bg-transparent font-mono text-xs text-cyan-100 focus:outline-none sm:text-sm"
                />
              </div>

              <GlowButton
                type="button"
                onClick={() => {
                  document
                    .getElementById("scene-4")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="shrink-0"
              >
                <Radar className="h-4 w-4" />
                ANALYZE REPOSITORY
              </GlowButton>
            </div>

            <p className="text-[11px] text-slate-400">
              Preview only: scrolling or clicking continues directly into the
              structured 3D architecture transformation below.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
