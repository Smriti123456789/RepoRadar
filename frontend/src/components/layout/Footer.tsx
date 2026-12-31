import { RepoRadarLogo } from "../ui/RepoRadarLogo";

export function Footer() {
  return (
    <footer
      id="about"
      className="relative z-20 border-t border-violet-500/15 bg-[#040409] py-12"
    >
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div className="space-y-3">
          <RepoRadarLogo size={30} />
          <p className="max-w-md text-xs leading-relaxed text-slate-400">
            RepoRadar is an AI-powered GitHub Repository Intelligence Platform.
            Phase 2 showcases the scroll-driven cinematic story and interactive
            dashboard preview using sample demonstration data.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-slate-400">
          <a href="#cinematic-film" className="hover:text-cyan-300">
            Story
          </a>
          <a href="#scene-5" className="hover:text-cyan-300">
            Dashboard
          </a>
          <a href="#about" className="hover:text-cyan-300">
            About
          </a>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-slate-900 px-4 pt-6 text-[11px] text-slate-500 sm:px-6 lg:px-8">
        RepoRadar — Phase 2 Cinematic Experience &amp; Landing Page
      </div>
    </footer>
  );
}
