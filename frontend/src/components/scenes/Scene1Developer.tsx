import { useEffect, useRef } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import devRoomBg from "../../assets/environments/dev-room-bg.jpg";
import { CharacterStage } from "../animations/CharacterStage";
import { ScrollScrubVideo } from "../animations/ScrollScrubVideo";
import { ensureGsapRegistered, gsap } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export function Scene1Developer() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const charRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLHeadingElement>(null);
  const line2Ref = useRef<HTMLParagraphElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
      const ctx = gsap.context(() => {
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
          bgRef.current,
          { scale: 1, y: 0 },
          { scale: 1.14, y: -18, ease: "none" },
          0
        )
          .fromTo(
            charRef.current,
            { scale: 0.96, y: 16 },
            { scale: 1.04, y: -8, ease: "none" },
            0
          )
          .fromTo(
            line1Ref.current,
            { opacity: 1, y: 0 },
            { opacity: 0.25, y: -18, ease: "none" },
            0.35
          )
          .fromTo(
            line2Ref.current,
            { opacity: 0, y: 24 },
            { opacity: 1, y: 0, ease: "none" },
            0.4
          );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  return (
    <section
      id="scene-1"
      ref={sectionRef}
      className="relative flex min-h-screen items-center overflow-hidden bg-[#05050a] pt-20 pb-16"
    >
      {/* Background: real scroll-scrubbed video when present, else layered anime studio */}
      <div
        ref={bgRef}
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      >
        <ScrollScrubVideo
          src="/videos/hero-story.mp4"
          poster={devRoomBg}
          slotLabel="ARIA hero scroll video"
          triggerRef={sectionRef}
          fallback={
            <img
              src={devRoomBg}
              alt=""
              className="h-full w-full object-cover opacity-60"
            />
          }
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040611] via-[#040611]/72 to-[#040611]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040611] via-transparent to-[#040611]/70" />
      </div>

      {/* Animated volumetric light beam & monitor code activity overlay */}
      <div
        className="animate-ambient-beam pointer-events-none absolute -top-24 left-1/4 z-10 h-[140%] w-72 bg-gradient-to-b from-violet-500/20 via-cyan-400/12 to-transparent blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-[6%] bottom-10 z-10 hidden h-36 w-64 overflow-hidden rounded-xl border border-cyan-400/20 bg-[#040919]/65 p-3 font-mono text-[10px] leading-relaxed text-cyan-200/55 backdrop-blur-sm lg:block"
        aria-hidden="true"
      >
        <div className="animate-code-scroll space-y-1">
          {[
            "import { RepoGraph } from '@radar/core'",
            "const tree = await github.fetchTree(url)",
            "export function analyzeAst(node) {",
            "  const imports = walkImports(node)",
            "  return buildEdges(imports)",
            "}",
            "// Mapping 847 files across 12 langs...",
            "pipeline.on('scan', emitNodeUpdate)",
            "import { RepoGraph } from '@radar/core'",
            "const tree = await github.fetchTree(url)",
            "export function analyzeAst(node) {",
            "  const imports = walkImports(node)",
            "  return buildEdges(imports)",
            "}",
            "// Mapping 847 files across 12 langs...",
            "pipeline.on('scan', emitNodeUpdate)",
          ].map((line, i) => (
            <div key={i} className="truncate">
              {line}
            </div>
          ))}
        </div>
      </div>

      {/* Foreground content */}
      <div className="relative z-20 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-[#070b1c]/75 px-3.5 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            Scene 01 — Meet ARIA
          </div>

          <h1
            ref={line1Ref}
            className="font-display text-4xl leading-tight font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Every great project{" "}
            <span className="bg-gradient-to-r from-violet-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              starts with code.
            </span>
          </h1>

          <p
            ref={line2Ref}
            className="font-display text-xl font-medium text-cyan-200/95 sm:text-2xl"
          >
            But understanding someone else&apos;s code?
          </p>

          <p className="max-w-lg text-sm leading-relaxed text-slate-300">
            Meet ARIA. Late at night, she opens a massive, unfamiliar GitHub
            repository to trace a critical feature. Scroll to control the story
            frame by frame.
          </p>

          <div className="flex items-center gap-3 pt-2 text-xs font-medium tracking-wider text-slate-400 uppercase">
            <ChevronDown className="h-4 w-4 animate-bounce text-cyan-300" />
            <span>Scroll to advance the story</span>
          </div>
        </div>

        <div ref={charRef} className="lg:col-span-6">
          <CharacterStage
            pose="typing"
            glowColor="cyan"
            alt="ARIA character reference sitting at her desk typing on a backlit keyboard in a midnight navy developer room"
            className="mx-auto max-w-md lg:max-w-lg"
          />
        </div>
      </div>
    </section>
  );
}
