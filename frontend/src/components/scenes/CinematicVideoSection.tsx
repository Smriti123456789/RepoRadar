import { useEffect, useRef, useState } from "react";
import { ArrowRight, GitBranch, Loader2, Radar } from "lucide-react";
import devRoomBg from "../../assets/environments/dev-room-bg.jpg";
import { ensureGsapRegistered, gsap, ScrollTrigger } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { GlowButton } from "../ui/GlowButton";

const VIDEO_SRC = "/assets/videos/reporadar-cinematic.mp4";

const CHAOS_LABELS = [
  "Thousands of files.",
  "Complex folder structures.",
  "Unfamiliar dependencies.",
];

const TRANSFORM_FEATURES = [
  "Programming Language Detection",
  "File & Folder Explorer",
  "Code Structure Analysis",
  "Dependency Insights",
  "AI Repository Explanation",
  "Architecture Visualization",
];

export function CinematicVideoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const scanPctRef = useRef<HTMLSpanElement>(null);
  const scanFillRef = useRef<HTMLDivElement>(null);

  // Beat overlay refs
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);
  const beat4Ref = useRef<HTMLDivElement>(null);
  const beat5Ref = useRef<HTMLDivElement>(null);
  const beat6Ref = useRef<HTMLDivElement>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const onCanPlay = () => setIsLoaded(true);
    const onError = () => {
      setHasError(true);
      setIsLoaded(false);
    };

    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("error", onError);

    if (video.readyState >= 2) {
      setIsLoaded(true);
    }

    if (reducedMotion) {
      return () => {
        video.removeEventListener("canplay", onCanPlay);
        video.removeEventListener("error", onError);
      };
    }

    ensureGsapRegistered();

    let ctx: gsap.Context | null = null;
    let videoSt: ScrollTrigger | null = null;
    let rafId = 0;
    let targetTime = 0;
    let active = true;

    const smoothSeek = () => {
      if (!active) return;
      if (video.duration && Number.isFinite(video.duration)) {
        const diff = targetTime - video.currentTime;
        if (Math.abs(diff) > 0.01 && !video.seeking) {
          const next = video.currentTime + diff * 0.25;
          video.currentTime = Math.min(video.duration, Math.max(0, next));
        }
      }
      rafId = requestAnimationFrame(smoothSeek);
    };

    // Pin section & choreograph both video.currentTime and HTML overlays
    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=520%",
          pin: true,
          scrub: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = Math.min(1, Math.max(0, self.progress));

            if (video.duration && Number.isFinite(video.duration)) {
              targetTime = p * video.duration;
            }

            if (progressLineRef.current) {
              progressLineRef.current.style.width = `${(p * 100).toFixed(2)}%`;
            }

            // Drive scanning percentage during Beat 4 (0.50 -> 0.66)
            const scanP = Math.min(1, Math.max(0, (p - 0.5) / 0.16));
            if (scanPctRef.current) {
              scanPctRef.current.textContent = `${Math.round(scanP * 100)}%`;
            }
            if (scanFillRef.current) {
              scanFillRef.current.style.width = `${(scanP * 100).toFixed(1)}%`;
            }
          },
        },
      });

      videoSt = tl.scrollTrigger ?? null;

      // Normalized 0..100 timeline matching 0..1 scroll progress
      // Beat 1 (0 -> 16): Beginning — ARIA confused
      tl.fromTo(
        beat1Ref.current,
        { opacity: 1, y: 0 },
        { opacity: 1, y: 0, duration: 10 },
        0
      ).to(beat1Ref.current, { opacity: 0, y: -26, duration: 6 }, 10);

      // Beat 2 (16 -> 34): Repository chaos
      const chaosItems =
        beat2Ref.current?.querySelectorAll(".overlay-item") ?? [];
      tl.fromTo(
        beat2Ref.current,
        { opacity: 0 },
        { opacity: 1, duration: 2 },
        16
      )
        .fromTo(
          chaosItems,
          { opacity: 0, x: -24 },
          { opacity: 1, x: 0, duration: 4, stagger: 2.8 },
          17
        )
        .to(beat2Ref.current, { opacity: 0, y: -22, duration: 5 }, 30);

      // Beat 3 (34 -> 50): GitHub discovery
      tl.fromTo(
        beat3Ref.current,
        { opacity: 0, y: 26, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 5 },
        34
      ).to(beat3Ref.current, { opacity: 0, y: -20, duration: 5 }, 46);

      // Beat 4 (50 -> 66): RepoRadar activation
      tl.fromTo(
        beat4Ref.current,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 4 },
        50
      ).to(beat4Ref.current, { opacity: 0, y: -20, duration: 4 }, 62);

      // Beat 5 (66 -> 86): Repository transformation
      const featItems =
        beat5Ref.current?.querySelectorAll(".overlay-item") ?? [];
      tl.fromTo(
        beat5Ref.current,
        { opacity: 0 },
        { opacity: 1, duration: 2 },
        66
      )
        .fromTo(
          featItems,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 3, stagger: 1.8 },
          67
        )
        .to(beat5Ref.current, { opacity: 0, y: -18, duration: 4 }, 83);

      // Beat 6 (86 -> 100): Final moment
      tl.fromTo(
        beat6Ref.current,
        { opacity: 0, y: 24, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 6 },
        86
      ).to(beat6Ref.current, { opacity: 1, y: 0, duration: 8 }, 92);
    }, section);

    const onLoadedMetadata = () => {
      video.pause();
      setIsLoaded(true);
      ScrollTrigger.refresh();
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    if (video.readyState >= 1) {
      video.pause();
      setIsLoaded(true);
    }

    rafId = requestAnimationFrame(smoothSeek);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("error", onError);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      videoSt?.kill();
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      id="cinematic-film"
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden bg-[#040611]"
    >
      {/* FULL-SCREEN SCROLL-CONTROLLED VIDEO LAYER (100vw x 100vh) */}
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        poster={devRoomBg}
        muted
        playsInline
        preload="auto"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        aria-label="RepoRadar full-screen scroll-controlled cinematic film"
      />

      {/* Atmospheric midnight-navy, violet & cyan gradient veil (keeps ARIA clearly visible) */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#040611]/90 via-transparent to-[#040611]/65"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#040611]/75 via-transparent to-[#040611]/55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(4,6,17,0.55)_100%)]"
        aria-hidden="true"
      />

      {/* Subtle loading veil until metadata buffers */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#040611]/80 backdrop-blur-sm">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-300" />
          <p className="font-mono text-xs tracking-wider text-slate-300 uppercase">
            Preparing cinematic experience…
          </p>
        </div>
      )}

      {hasError && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-[#040611]/90 p-6 text-center">
          <p className="text-sm font-medium text-white">
            Video failed to load.
          </p>
          <p className="font-mono text-xs text-slate-400">
            Expected asset at <code>{VIDEO_SRC}</code>
          </p>
        </div>
      )}

      {/* =================================================================
          SYNCHRONIZED TRANSPARENT HTML/CSS STORY OVERLAYS (0% -> 100%)
          Placed thoughtfully around the edges so ARIA remains visible.
         ================================================================= */}
      <div className="pointer-events-none absolute inset-0 z-20 mx-auto max-w-7xl px-6 sm:px-10">
        {/* BEAT 1 — Beginning (ARIA confused) */}
        <div
          ref={beat1Ref}
          className="absolute bottom-20 left-6 right-6 max-w-2xl sm:left-10"
        >
          <p className="mb-3 font-mono text-[11px] font-semibold tracking-[0.26em] text-cyan-300 uppercase drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]">
            01 — The Challenge
          </p>
          <h1 className="font-display text-3xl leading-[1.08] font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl">
            UNDERSTANDING A NEW CODEBASE{" "}
            <span className="bg-gradient-to-r from-violet-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              IS HARD.
            </span>
          </h1>
          <p className="mt-4 font-mono text-[11px] tracking-[0.2em] text-slate-300/90 uppercase">
            Scroll slowly to control the story ↓
          </p>
        </div>

        {/* BEAT 2 — Repository chaos */}
        <div
          ref={beat2Ref}
          className="absolute top-1/2 left-6 -translate-y-1/2 space-y-4 opacity-0 sm:left-10"
        >
          <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-violet-300 uppercase">
            02 — Codebase Chaos
          </p>
          <div className="space-y-3">
            {CHAOS_LABELS.map((label) => (
              <div
                key={label}
                className="overlay-item flex items-center gap-3 font-display text-2xl font-bold tracking-tight text-white drop-shadow-[0_4px_22px_rgba(0,0,0,0.9)] sm:text-4xl"
              >
                <span className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_12px_#a78bfa]" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* BEAT 3 — GitHub discovery */}
        <div
          ref={beat3Ref}
          className="pointer-events-auto absolute bottom-20 left-6 right-6 max-w-xl opacity-0 sm:left-10"
        >
          <p className="mb-3 font-mono text-[11px] font-semibold tracking-[0.26em] text-cyan-300 uppercase">
            03 — GitHub Discovery
          </p>
          <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/35 bg-[#040818]/55 p-3 backdrop-blur-md sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5">
              <GitBranch className="h-4 w-4 shrink-0 text-cyan-300" />
              <input
                type="text"
                readOnly
                value="https://github.com/psf/requests"
                aria-label="GitHub repository URL preview"
                className="w-full bg-transparent font-mono text-xs text-cyan-100 focus:outline-none sm:text-sm"
              />
            </div>
            <GlowButton
              type="button"
              onClick={() => {
                document
                  .getElementById("scene-5")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="shrink-0 !py-2.5 !text-xs"
            >
              <Radar className="h-3.5 w-3.5" />
              Analyze Repository
            </GlowButton>
          </div>
        </div>

        {/* BEAT 4 — RepoRadar activation */}
        <div
          ref={beat4Ref}
          className="absolute top-1/2 left-6 right-6 max-w-xl -translate-y-1/2 space-y-4 opacity-0 sm:left-10"
        >
          <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-cyan-300 uppercase">
            04 — Activation
          </p>
          <h2 className="font-display text-3xl leading-[1.08] font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-5xl">
            LET REPO RADAR{" "}
            <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">
              DO THE THINKING.
            </span>
          </h2>
          {/* Scroll-synced scanning indicator */}
          <div className="max-w-sm space-y-1.5 pt-1">
            <div className="flex items-center justify-between font-mono text-[11px] text-cyan-200">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                Scanning repository structure…
              </span>
              <span ref={scanPctRef}>0%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                ref={scanFillRef}
                className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-blue-400"
                style={{ width: "0%" }}
              />
            </div>
          </div>
        </div>

        {/* BEAT 5 — Repository transformation (edge-aligned transparent labels) */}
        <div
          ref={beat5Ref}
          className="absolute inset-x-6 bottom-20 flex flex-col gap-5 opacity-0 sm:inset-x-10 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="space-y-2.5">
            <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-cyan-300 uppercase">
              05 — Intelligence Mapped
            </p>
            <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {TRANSFORM_FEATURES.map((feat) => (
                <div
                  key={feat}
                  className="overlay-item flex items-center gap-2.5 font-mono text-xs font-medium text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] sm:text-sm"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* BEAT 6 — Final moment */}
        <div
          ref={beat6Ref}
          className="pointer-events-auto absolute bottom-20 left-6 right-6 flex flex-col items-start gap-5 opacity-0 sm:left-10"
        >
          <p className="font-mono text-[11px] font-semibold tracking-[0.26em] text-violet-300 uppercase">
            06 — Clarity Achieved
          </p>
          <h2 className="max-w-3xl font-display text-3xl leading-[1.06] font-bold tracking-tight text-white drop-shadow-[0_4px_26px_rgba(0,0,0,0.92)] sm:text-5xl lg:text-6xl">
            FROM CODE CHAOS{" "}
            <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-400 bg-clip-text text-transparent">
              TO CLARITY.
            </span>
          </h2>
          <GlowButton
            type="button"
            onClick={() => {
              document
                .getElementById("scene-5")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Analyze Your Repository
            <ArrowRight className="h-4 w-4" />
          </GlowButton>
        </div>
      </div>

      {/* Minimal scroll progress hairline along the bottom edge (NOT a video player bar) */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-30 h-[2px] bg-white/10"
        aria-hidden="true"
      >
        <div
          ref={progressLineRef}
          className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-blue-500 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
          style={{ width: "0%" }}
        />
      </div>
    </section>
  );
}
