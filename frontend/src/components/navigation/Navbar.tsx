import { useState } from "react";
import { Menu, X } from "lucide-react";
import { RepoRadarLogo } from "../ui/RepoRadarLogo";

const NAV_LINKS = [
  { label: "Story", href: "#cinematic-film" },
  { label: "Dashboard", href: "#dashboard-workspace" },
  { label: "About", href: "#about" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-transparent bg-[#05040A]/80 backdrop-blur-xl shadow-[0_1px_0_rgba(56,217,245,0.28),0_4px_24px_rgba(255,46,159,0.1)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#cinematic-film" aria-label="RepoRadar Home">
          <RepoRadarLogo size={30} />
        </a>

        <nav className="hidden items-center gap-2 md:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="rounded-lg border border-transparent px-4 py-1.5 font-sans text-sm font-medium text-[#A4ADC0] transition-all hover:border-[#38D9F5]/40 hover:bg-[#38D9F5]/10 hover:text-[#7EE8FF] hover:shadow-[0_0_14px_rgba(56,217,245,0.2)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center md:flex">
          <a
            href="#dashboard-workspace"
            className="rounded-xl border border-[#FF72C6]/50 bg-gradient-to-r from-[#FF2E9F] to-[#FF62BA] px-4 py-2 font-sans text-sm font-semibold text-white shadow-[0_0_18px_rgba(255,46,159,0.42)] transition hover:shadow-[0_0_26px_rgba(255,46,159,0.68)] hover:brightness-110"
          >
            Analyze
          </a>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-[#38D9F5]/35 bg-[#0A0814]/80 p-2 text-[#7EE8FF] md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#38D9F5]/20 bg-[#07060F]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 font-sans text-sm font-medium text-[#F4F6FB] hover:bg-[#38D9F5]/10 hover:text-[#7EE8FF]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
