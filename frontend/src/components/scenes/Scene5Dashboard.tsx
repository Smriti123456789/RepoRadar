import { ArrowRight, CheckCircle2, GitBranch } from "lucide-react";
import { CharacterStage } from "../animations/CharacterStage";
import { GlowButton } from "../ui/GlowButton";
import { DASHBOARD_STATS } from "../../lib/sampleData";
import { LanguageChart } from "../dashboard/LanguageChart";
import { QualityCards } from "../dashboard/QualityCards";
import { FileExplorer } from "../dashboard/FileExplorer";
import { ArchitectureGraph } from "../dashboard/ArchitectureGraph";
import { AiAssistantPreview } from "../dashboard/AiAssistantPreview";

export function Scene5Dashboard() {
  return (
    <section
      id="scene-5"
      className="relative bg-gradient-to-b from-[#05050a] via-[#070815] to-[#05050a] py-24"
    >
      <div className="relative z-20 mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Hero transition: Relieved Sora + Final Headline & CTAs */}
        <div className="glass-panel grid items-center gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Scene 05 — The Real RepoRadar Product
              </span>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-200">
                Sample Demonstration Data (Phase 2)
              </span>
            </div>

            <h2 className="font-display text-3xl leading-tight font-bold text-white sm:text-4xl lg:text-5xl">
              Understand any codebase.{" "}
              <span className="bg-gradient-to-r from-violet-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
                In minutes, not hours.
              </span>
            </h2>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Explore your repository with AI-powered intelligence. Navigate
              modules, inspect language breakdowns, trace dependencies, and ask
              architectural questions in one unified workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <GlowButton
                type="button"
                onClick={() => {
                  document
                    .getElementById("dashboard-workspace")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Explore RepoRadar
                <ArrowRight className="h-4 w-4" />
              </GlowButton>

              <GlowButton
                type="button"
                variant="secondary"
                onClick={() => {
                  document
                    .getElementById("scene-3")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                How It Works
              </GlowButton>
            </div>
          </div>

          <div className="mx-auto w-full max-w-xs sm:max-w-sm lg:col-span-5">
            <CharacterStage
              pose="relieved"
              glowColor="violet"
              alt="ARIA smiling with relief and confidence after understanding the codebase with RepoRadar"
            />
          </div>
        </div>

        {/* Interactive Product Dashboard Preview */}
        <div id="dashboard-workspace" className="space-y-6">
          {/* Repository Overview Header */}
          <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-lg font-bold text-white">
                  psf/requests — Repository Overview
                </h3>
                <span className="rounded border border-violet-400/30 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-200">
                  Sample Snapshot
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Interactive demonstration dashboard built with React components.
                Live GitHub &amp; Gemini AI analysis will connect in Phase 3.
              </p>
            </div>
          </div>

          {/* 4 Statistics Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {DASHBOARD_STATS.map((stat) => (
              <div
                key={stat.label}
                className="glass-panel rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
              >
                <p className="font-mono text-[11px] tracking-wider text-violet-300 uppercase">
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-white">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{stat.hint}</p>
              </div>
            ))}
          </div>

          {/* Language Distribution & Code Quality */}
          <LanguageChart />
          <QualityCards />

          {/* Interactive File Explorer */}
          <FileExplorer />

          {/* Interactive Architecture Visualization */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h4 className="font-display text-sm font-semibold text-white">
                Interactive Architecture Map
              </h4>
              <span className="font-mono text-[11px] text-slate-400">
                Drag nodes or use controls
              </span>
            </div>
            <ArchitectureGraph heightClass="h-[360px]" interactive />
          </div>

          {/* AI Assistant & Semantic Search Previews */}
          <AiAssistantPreview />
        </div>
      </div>
    </section>
  );
}
