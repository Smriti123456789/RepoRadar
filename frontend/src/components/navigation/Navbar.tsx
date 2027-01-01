import { useEffect, useRef, useState } from "react";
import { Menu, Play, X } from "lucide-react";
import { RepoRadarLogo } from "../ui/RepoRadarLogo";
import { AccountButton, type AccountProps } from "../ui/AccountButton";

const NAV_LINKS = [
  { label: "Story", href: "#cinematic-film" },
  { label: "Analyze", href: "#scene-5" },
  { label: "Workspace", href: "#dashboard-workspace" },
  { label: "Review", href: "#security-panel" },
  { label: "Files", href: "#file-explorer-panel" },
  { label: "Architecture", href: "#architecture-panel" },
  { label: "Assistant", href: "#assistant-panel" },
];

const FULL_FILM_SRC = "/assets/videos/reporadar-cinematic.mp4";

export function Navbar(account: AccountProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setVideoOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [videoOpen]);

  return (
    <>
      <header className="pointer-events-none fixed top-4 left-0 right-0 z-50 flex flex-col items-center px-4">
        <div className="pointer-events-auto flex items-center gap-4 rounded-full border border-[#F0DFFF]/18 bg-[#251A34]/78 px-4 py-2 shadow-[0_14px_40px_rgba(12,6,22,0.5)] backdrop-blur-[20px]">
          <a href="#cinematic-film" aria-label="RepoRadar Home" className="shrink-0 pr-2 max-[385px]:[&_span]:hidden">
            <RepoRadarLogo size={26} />
          </a>

          <div className="flex items-center gap-2">
            <a
              href="#scene-5"
              className="hidden rounded-full px-3.5 py-1.5 font-sans text-[13.5px] font-semibold text-[#FFF5FC] transition hover:bg-[#372545]/80 sm:inline-flex"
            >
              Analyze
            </a>
            <AccountButton {...account} onOpen={() => setMenuOpen(false)} />

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F0DFFF]/20 bg-[#291E39]/70 text-[#FFF5FC] transition hover:border-[#FFACD5]/55 hover:text-[#FFD2E8] cursor-pointer"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setVideoOpen(true);
              }}
              aria-label="Watch full RepoRadar film"
              title="Watch full film"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF5FC] text-[#170F21] shadow-sm transition hover:scale-105 hover:bg-[#FFD2E8] cursor-pointer"
            >
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            aria-label="Primary"
            className="pointer-events-auto mt-3 flex w-full max-w-xs flex-col gap-1 rounded-[24px] border border-[#F0DFFF]/18 bg-[#251A34]/92 p-3 shadow-[0_20px_50px_rgba(12,6,22,0.65)] backdrop-blur-[20px]"
          >
            {NAV_LINKS.filter(item => document.querySelector(item.href)).map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-2 font-sans text-sm font-medium text-[#D0BFDC] transition hover:bg-[#372545] hover:text-[#FFD2E8]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* Full-film theater modal — plays the complete merged video unobstructed */}
      {videoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="RepoRadar Full Film"
          onClick={() => setVideoOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0712]/92 p-4 backdrop-blur-xl sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-6xl flex-col gap-3 rounded-[28px] border border-[#F0DFFF]/20 bg-[#170F21]/95 p-4 shadow-[0_28px_80px_rgba(6,2,14,0.85)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-4 px-1">
              <div>
                <p className="rr-eyebrow text-[#FFACD5]">
                  RepoRadar · Full Cinematic Film
                </p>
                <p className="text-xs text-[#D0BFDC]">
                  Watch the complete scroll story straight through (press Esc to close)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                aria-label="Close video player"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F0DFFF]/20 bg-[#251A34] text-[#FFF5FC] transition hover:border-[#FFACD5]/60 hover:text-[#FFD2E8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-[20px] border border-[#F0DFFF]/14 bg-black">
              <video
                ref={videoRef}
                src={FULL_FILM_SRC}
                controls
                autoPlay
                playsInline
                preload="auto"
                className="aspect-video max-h-[75vh] w-full bg-black object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
