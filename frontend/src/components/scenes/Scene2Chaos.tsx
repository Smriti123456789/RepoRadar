import { useEffect, useRef } from "react";
import { FolderTree } from "lucide-react";
import { CharacterStage } from "../animations/CharacterStage";
import { FloatingCodeWindow } from "../animations/FloatingCodeWindow";
import { CHAOS_WINDOWS, SAMPLE_REPO_FOLDERS } from "../../lib/sampleData";
import { ensureGsapRegistered, gsap } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const CODE_SYMBOLS = [
  { glyph: "{}", top: "16%", left: "44%", color: "text-cyan-300/60" },
  { glyph: "=>", top: "28%", left: "54%", color: "text-violet-300/60" },
  { glyph: "async", top: "64%", left: "48%", color: "text-blue-300/60" },
  { glyph: "</>", top: "76%", left: "58%", color: "text-cyan-300/55" },
  { glyph: "import", top: "20%", left: "22%", color: "text-violet-300/55" },
  { glyph: "fn()", top: "72%", left: "28%", color: "text-purple-300/55" },
  { glyph: "Promise", top: "44%", left: "42%", color: "text-cyan-200/45" },
];

export function Scene2Chaos() {
  const sectionRef = useRef<HTMLElement>(null);
  const windowsRef = useRef<HTMLDivElement>(null);
  const symbolsRef = useRef<HTMLDivElement>(null);
  const typingRef = useRef<HTMLDivElement>(null);
  const overwhelmedRef = useRef<HTMLDivElement>(null);
  const captionsRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      const ctx = gsap.context(() => {
        const cards = windowsRef.current?.querySelectorAll(".chaos-card") ?? [];
        const symbols = symbolsRef.current?.querySelectorAll(".chaos-symbol") ?? [];

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=175%",
            pin: true,
            scrub: 1,
          },
        });

        // Files emerge radially from monitor origin into 3D space
        tl.fromTo(
          cards,
          {
            opacity: 0,
            scale: 0.38,
            y: 70,
            z: -240,
            rotateX: 16,
          },
          {
            opacity: 1,
            scale: 1.05,
            y: -14,
            z: 0,
            rotateX: 0,
            stagger: 0.07,
            ease: "none",
          },
          0
        )
          .fromTo(
            symbols,
            { opacity: 0, scale: 0.5, y: 40 },
            {
              opacity: 0.9,
              scale: 1.15,
              y: -26,
              stagger: 0.06,
              ease: "none",
            },
            0.08
          )
          .fromTo(
            typingRef.current,
            { opacity: 1, scale: 1 },
            { opacity: 0, scale: 0.94, ease: "none" },
            0.34
          )
          .fromTo(
            overwhelmedRef.current,
            { opacity: 0, scale: 0.95 },
            { opacity: 1, scale: 1.03, ease: "none" },
            0.38
          )
          .fromTo(
            captionsRef.current,
            { y: 24, opacity: 0.78 },
            { y: 0, opacity: 1, ease: "none" },
            0.18
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  return (
    <section
      id="scene-2"
      ref={sectionRef}
      className="scene-3d-stage relative flex min-h-screen items-center overflow-hidden bg-gradient-to-b from-[#040611] via-[#090c22] to-[#040611] py-20"
    >
      {/* Floating programming symbols emerging in depth */}
      <div
        ref={symbolsRef}
        className="pointer-events-none absolute inset-0 z-10 hidden md:block"
        aria-hidden="true"
      >
        {CODE_SYMBOLS.map((sym) => (
          <span
            key={sym.glyph}
            className={`chaos-symbol absolute font-mono text-sm font-semibold tracking-wide ${sym.color} drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]`}
            style={{ top: sym.top, left: sym.left }}
          >
            {sym.glyph}
          </span>
        ))}
      </div>

      {/* Background & Midground Floating Code Windows (desktop/tablet) */}
      <div
        ref={windowsRef}
        className="pointer-events-none absolute inset-0 hidden md:block"
        aria-hidden="true"
      >
        {CHAOS_WINDOWS.map((item) => (
          <FloatingCodeWindow
            key={item.id}
            item={item}
            className="chaos-card absolute"
          />
        ))}
      </div>

      {/* Main readable foreground */}
      <div className="relative z-40 mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Repo Tree & Narrative */}
        <div
          ref={captionsRef}
          className="glass-panel space-y-5 rounded-2xl p-6 sm:p-8 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/35 bg-purple-950/50 px-3 py-1 text-xs font-medium text-purple-200">
            Scene 02 — The Problem
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Hundreds of files.
            </h2>
            <p className="font-display text-2xl font-semibold text-violet-300 sm:text-3xl">
              Endless folders.
            </p>
            <p className="font-display text-xl font-medium text-cyan-300">
              No clear starting point.
            </p>
          </div>

          {/* Unfamiliar repo folder tree */}
          <div className="rounded-xl border border-violet-500/20 bg-[#050814]/90 p-4">
            <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-2 font-mono text-xs text-slate-300">
              <FolderTree className="h-4 w-4 text-violet-400" />
              <span>unfamiliar-enterprise-repo</span>
            </div>
            <pre className="grid grid-cols-2 gap-x-4 font-mono text-[11px] leading-relaxed text-slate-400">
              {SAMPLE_REPO_FOLDERS.map((folder) => (
                <span key={folder} className="truncate">
                  {folder}
                </span>
              ))}
            </pre>
          </div>
        </div>

        {/* Right: ARIA crossfading from focused to overwhelmed */}
        <div className="relative mx-auto w-full max-w-md lg:col-span-6">
          <div ref={typingRef} className={reducedMotion ? "hidden" : ""}>
            <CharacterStage
              pose="typing"
              glowColor="blue"
              alt="ARIA looking closely at multiplying repository tabs"
            />
          </div>
          <div
            ref={overwhelmedRef}
            className={
              reducedMotion ? "relative" : "absolute inset-0 opacity-0"
            }
          >
            <CharacterStage
              pose="overwhelmed"
              glowColor="violet"
              alt="ARIA overwhelmed with her hands on her head surrounded by code windows"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
