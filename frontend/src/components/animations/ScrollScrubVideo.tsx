import { useEffect, useRef, useState, type ReactNode } from "react";
import { Film } from "lucide-react";
import { ensureGsapRegistered, ScrollTrigger } from "../../lib/gsapConfig";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface ScrollScrubVideoProps {
  /** Path under /public (e.g. "/videos/hero-story.mp4") */
  src: string;
  /** Optional fallback poster image */
  poster?: string;
  /** Human-readable slot name shown on the subtle placeholder badge */
  slotLabel: string;
  /** CSS selector or ref element whose scroll drives video.currentTime */
  triggerRef: React.RefObject<HTMLElement | null>;
  /** Fallback visual rendered whenever no real video file is loaded */
  fallback: ReactNode;
  className?: string;
  /** Show a subtle developer-facing placeholder hint when video is missing */
  showPlaceholderBadge?: boolean;
}

/**
 * ScrollScrubVideo drives a real HTMLVideoElement's currentTime directly from
 * GSAP ScrollTrigger progress (supporting forward and reverse scrolling).
 *
 * If the referenced video file is missing, fails to load, or the user prefers
 * reduced motion, it gracefully renders the provided `fallback` layer.
 */
export function ScrollScrubVideo({
  src,
  poster,
  slotLabel,
  triggerRef,
  fallback,
  className = "",
  showPlaceholderBadge = true,
}: ScrollScrubVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"checking" | "ready" | "fallback">(
    "checking"
  );
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      setStatus("fallback");
      return;
    }

    let cancelled = false;
    setStatus("checking");

    // Probe the asset cleanly so missing optional videos fall back immediately
    // without stuck loaders or console noise from failed playback attempts.
    fetch(src, { method: "HEAD" })
      .then((res) => {
        if (cancelled) return;
        const contentType = res.headers.get("content-type") ?? "";
        if (res.ok && contentType.startsWith("video/")) {
          setStatus("ready");
        } else {
          setStatus("fallback");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("fallback");
      });

    return () => {
      cancelled = true;
    };
  }, [src, reducedMotion]);

  useEffect(() => {
    if (status !== "ready" || reducedMotion) return;
    const video = videoRef.current;
    const trigger = triggerRef.current;
    if (!video || !trigger) return;

    ensureGsapRegistered();

    let st: ScrollTrigger | null = null;
    let targetTime = 0;
    let rafId = 0;
    let active = true;

    const smoothSeek = () => {
      if (!active) return;
      if (video.duration && Number.isFinite(video.duration)) {
        const diff = targetTime - video.currentTime;
        if (Math.abs(diff) > 0.015) {
          video.currentTime += diff * 0.18;
        }
      }
      rafId = requestAnimationFrame(smoothSeek);
    };

    const bindTrigger = () => {
      if (!video.duration || !Number.isFinite(video.duration)) return;
      video.pause();

      st = ScrollTrigger.create({
        trigger,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          targetTime = self.progress * video.duration;
        },
      });

      rafId = requestAnimationFrame(smoothSeek);
    };

    if (video.readyState >= 1) {
      bindTrigger();
    } else {
      video.addEventListener("loadedmetadata", bindTrigger, { once: true });
    }

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      video.removeEventListener("loadedmetadata", bindTrigger);
      st?.kill();
    };
  }, [status, triggerRef, reducedMotion]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      {status === "ready" ? (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          muted
          playsInline
          preload="auto"
          onError={() => setStatus("fallback")}
          className="h-full w-full object-cover"
          aria-label={slotLabel}
        />
      ) : (
        <>
          {fallback}
          {showPlaceholderBadge && status === "fallback" && !reducedMotion && (
            <div
              className="pointer-events-none absolute right-4 bottom-4 z-30 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-[#050814]/80 px-3 py-1 font-mono text-[10px] text-slate-300 backdrop-blur-md"
              title={`Drop a real video at frontend/public${src} to enable scroll-scrubbed playback`}
            >
              <Film className="h-3 w-3 text-cyan-300" />
              <span>
                Video slot: <code className="text-cyan-200">{src}</code>{" "}
                (fallback active)
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
