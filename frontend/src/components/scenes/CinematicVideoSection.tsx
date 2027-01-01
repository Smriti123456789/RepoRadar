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

    const SEEK_EPSILON = 0.025; // ~1.5 frames at 60fps; prevents redundant micro-seeks
    let active = true;
    let rafId = 0;
    let watchdogId = 0;
    let targetTime = 0;
    let isBuffered = video.readyState >= 2;
    let hasMetadata = video.readyState >= 1 && Number.isFinite(video.duration);

    const markReady = () => {
      if (video.readyState >= 2) {
        isBuffered = true;
        setIsLoaded(true);
      }
      if (video.readyState >= 1 && Number.isFinite(video.duration)) {
        hasMetadata = true;
      }
    };

    const onError = () => {
      setHasError(true);
      setIsLoaded(false);
    };

    video.addEventListener("canplay", markReady);
    video.addEventListener("canplaythrough", markReady);
    video.addEventListener("error", onError);

    if (video.readyState >= 2) {
      setIsLoaded(true);
    }

    if (reducedMotion) {
      return () => {
        video.removeEventListener("canplay", markReady);
        video.removeEventListener("canplaythrough", markReady);
        video.removeEventListener("error", onError);
      };
    }

    ensureGsapRegistered();

    // Demand-driven bidirectional seek scheduler:
    // - Never overlaps seek requests (checks native video.seeking)
    // - Zero trailing exponential micro-seeks (jumps straight to GSAP-scrubbed targetTime)
    // - Self-heals via seeked event + short watchdog timer so reversals never stall
    const clearWatchdog = () => {
      if (watchdogId) {
        window.clearTimeout(watchdogId);
        watchdogId = 0;
      }
    };

    const commitSeek = () => {
      rafId = 0;
      if (!active || !hasMetadata || !isBuffered) return;

      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;

      const clamped = Math.min(duration, Math.max(0, targetTime));
      if (Math.abs(clamped - video.currentTime) <= SEEK_EPSILON) {
        return;
      }

      if (video.seeking) {
        // Decoder is busy; wait for seeked event with a short safety watchdog
        if (!watchdogId) {
          watchdogId = window.setTimeout(() => {
            watchdogId = 0;
            if (active && !rafId) {
              rafId = requestAnimationFrame(commitSeek);
            }
          }, 95);
        }
        return;
      }

      clearWatchdog();
      video.currentTime = clamped;
    };

    const scheduleSeek = (progress: number) => {
      if (!hasMetadata || !Number.isFinite(video.duration) || video.duration <= 0) {
        return;
      }
      targetTime = Math.min(video.duration, Math.max(0, progress * video.duration));
      if (!rafId) {
        rafId = requestAnimationFrame(commitSeek);
      }
      // Guarantee exact final settle seek when scrolling stops or reverses rapidly
      clearWatchdog();
      watchdogId = window.setTimeout(() => {
        watchdogId = 0;
        if (active && !rafId) {
          rafId = requestAnimationFrame(commitSeek);
        }
      }, 120);
    };

    const onSeeked = () => {
      clearWatchdog();
      if (!active || !hasMetadata || !Number.isFinite(video.duration)) return;
      if (Math.abs(targetTime - video.currentTime) > SEEK_EPSILON && !rafId) {
        rafId = requestAnimationFrame(commitSeek);
      }
    };

    const updateHud = (p: number) => {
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
    };

    video.addEventListener("seeked", onSeeked);

    // Unified playhead proxy shares the EXACT same GSAP scrub curve as the overlays
    const playhead = { progress: 0 };
    let ctx: gsap.Context | null = null;
    let videoSt: ScrollTrigger | null = null;

    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=520%",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: (self) => {
            const p = Math.min(1, Math.max(0, self.progress));
            updateHud(p);
            scheduleSeek(p);
          },
        },
      });

      videoSt = tl.scrollTrigger ?? null;

      // Single linear master tween (0 -> 100) keeps video.currentTime 1:1 with overlays
      tl.fromTo(
        playhead,
        { progress: 0 },
        {
          progress: 1,
          duration: 100,
          ease: "none",
          onUpdate: () => {
            const p = Math.min(1, Math.max(0, playhead.progress));
            updateHud(p);
            scheduleSeek(p);
          },
        },
        0
      );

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
      markReady();
      ScrollTrigger.refresh();
      if (videoSt) {
        const p = Math.min(1, Math.max(0, videoSt.progress));
        playhead.progress = p;
        updateHud(p);
        scheduleSeek(p);
      }
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    if (video.readyState >= 1) {
      onLoadedMetadata();
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) ScrollTrigger.refresh();
      });
    }

    return () => {
      active = false;
      clearWatchdog();
      if (rafId) cancelAnimationFrame(rafId);
      video.removeEventListener("canplay", markReady);
      video.removeEventListener("canplaythrough", markReady);
      video.removeEventListener("error", onError);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("seeked", onSeeked);
      videoSt?.kill();
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      id="cinematic-film"
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden bg-[#07060C]"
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
      {/* Subtle cyan (left) & neon-pink (right) ambient lighting wash over the animation */}
      <div
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen bg-[radial-gradient(ellipse_48%_60%_at_6%_45%,rgba(56,217,245,0.22),transparent_70%),radial-gradient(ellipse_48%_60%_at_94%_45%,rgba(255,46,159,0.22),transparent_70%)]"
        aria-hidden="true"
      />

      {/* Delicate feminine neon corner blooms, brackets & twinkling sparkles */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        {/* Soft corner glow blooms */}
        <div className="absolute -top-16 -left-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,46,159,0.32),transparent_68%)] blur-2xl" />
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(56,217,245,0.28),transparent_68%)] blur-2xl" />
        <div className="absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-[radial-gradient(circle,rgba(56,217,245,0.24),transparent_68%)] blur-2xl" />
        <div className="absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,98,186,0.34),transparent_68%)] blur-2xl" />

        {/* Delicate glowing corner arcs / hairlines */}
        <span className="absolute top-20 left-5 h-10 w-10 rounded-tl-xl border-t border-l border-[#FF62BA]/55 shadow-[-4px_-4px_14px_rgba(255,46,159,0.35)] sm:left-8" />
        <span className="absolute top-20 right-5 h-10 w-10 rounded-tr-xl border-t border-r border-[#38D9F5]/55 shadow-[4px_-4px_14px_rgba(56,217,245,0.35)] sm:right-8" />
        <span className="absolute bottom-6 left-5 h-10 w-10 rounded-bl-xl border-b border-l border-[#38D9F5]/50 shadow-[-4px_4px_14px_rgba(56,217,245,0.3)] sm:left-8" />
        <span className="absolute bottom-6 right-5 h-10 w-10 rounded-br-xl border-b border-r border-[#FF62BA]/55 shadow-[4px_4px_14px_rgba(255,46,159,0.35)] sm:right-8" />

        {/* Twinkling corner sparkles */}
        <span className="animate-sparkle absolute top-[5.6rem] left-[4.1rem] text-sm text-[#FF72C6] drop-shadow-[0_0_8px_#FF2E9F] sm:left-[4.9rem]">✦</span>
        <span className="animate-sparkle-delay absolute top-[7.5rem] left-[2.2rem] text-[10px] text-[#7EE8FF] drop-shadow-[0_0_8px_#38D9F5] sm:left-[3rem]">✧</span>
        <span className="animate-sparkle-delay absolute top-[5.8rem] right-[4.2rem] text-sm text-[#7EE8FF] drop-shadow-[0_0_8px_#38D9F5] sm:right-[5rem]">✦</span>
        <span className="animate-sparkle absolute bottom-[2.2rem] right-[4.3rem] text-sm text-[#FF72C6] drop-shadow-[0_0_8px_#FF2E9F] sm:right-[5.1rem]">✦</span>
        <span className="animate-sparkle-delay absolute bottom-[4.1rem] right-[2.2rem] text-[10px] text-[#FF62BA] drop-shadow-[0_0_8px_#FF2E9F] sm:right-[3rem]">✧</span>
        <span className="animate-sparkle absolute bottom-[2.4rem] left-[4.1rem] text-xs text-[#7EE8FF] drop-shadow-[0_0_8px_#38D9F5] sm:left-[4.9rem]">✦</span>
      </div>
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#05040A]/90 via-transparent to-[#05040A]/65"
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
          <p className="rr-eyebrow mb-3 text-[#8ED6FF]">
            01 · The challenge
          </p>
          <h1 className="rr-hero-title">
            <span className="rr-neon-cyan">Understand the code.</span>
            <br />
            <span className="rr-neon-pink">See the bigger picture.</span>
          </h1>
          <p className="rr-lead mt-4 max-w-lg text-[#EAEBF0]/85 drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
            Turn unfamiliar GitHub repositories into clear structure,
            dependencies, and readable source insights.
          </p>
          <p className="mt-5 font-mono text-xs text-[#A1A6B5]">
            Scroll to move through the story ↓
          </p>
        </div>

        {/* BEAT 2 — Repository chaos */}
        <div
          ref={beat2Ref}
          className="absolute top-1/2 left-6 -translate-y-1/2 space-y-4 opacity-0 sm:left-10"
        >
          <p className="rr-eyebrow text-[#FF62BA]">02 · Codebase chaos</p>
          <div className="space-y-3">
            {CHAOS_LABELS.map((label) => (
              <div
                key={label}
                className="overlay-item flex items-center gap-3 font-display text-[clamp(1.35rem,2.9vw,2.25rem)] font-medium tracking-[-0.02em] text-[#EAEBF0] drop-shadow-[0_4px_22px_rgba(0,0,0,0.88)]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF2E9F]" />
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
                window.dispatchEvent(
                  new CustomEvent("reporadar:analyze-url", {
                    detail: { url: "https://github.com/psf/requests" },
                  })
                );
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
          <p className="rr-eyebrow text-cyan-300/90">04 · Activation</p>
          <h2 className="rr-scene-title rr-neon-cyan">
            Let RepoRadar map the structure for you.
          </h2>
          {/* Scroll-synced scanning indicator */}
          <div className="max-w-sm space-y-1.5 pt-1">
            <div className="flex items-center justify-between font-mono text-xs text-slate-200">
              <span>Scanning repository structure…</span>
              <span ref={scanPctRef} className="text-cyan-300">0%</span>
            </div>
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-slate-700/80">
              <div
                ref={scanFillRef}
                className="h-full bg-gradient-to-r from-[#8ED6FF] to-[#FF2E9F]"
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
          <div className="space-y-3">
            <p className="rr-eyebrow text-slate-200">05 · Intelligence mapped</p>
            <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {TRANSFORM_FEATURES.map((feat) => (
                <div
                  key={feat}
                  className="overlay-item flex items-center gap-2.5 font-sans text-sm font-medium text-[#f4f6fb] drop-shadow-[0_2px_14px_rgba(0,0,0,0.92)]"
                >
                  <span className="h-1 w-1 shrink-0 rounded-full bg-cyan-300" />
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
          <p className="rr-eyebrow text-slate-300">06 · Clarity achieved</p>
          <h2 className="rr-scene-title max-w-2xl rr-neon-pink">
            From code chaos to clear architecture.
          </h2>
          <GlowButton
            type="button"
            onClick={() => {
              document
                .getElementById("dashboard-workspace")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Analyze your repository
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
          className="h-full bg-gradient-to-r from-[#4CA8FF] via-[#8ED6FF] to-[#FF2E9F] shadow-[0_0_10px_rgba(142, 214, 255,0.75)]"
          style={{ width: "0%" }}
        />
      </div>
    </section>
  );
}
