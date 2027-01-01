import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  GitBranch,
  Loader2,
  Package,
  Radar,
  RotateCcw,
  Star,
  Users,
} from "lucide-react";
import repoExplorerHero from "../../assets/environments/repo-explorer-hero.jpg";
import { GlowButton } from "../ui/GlowButton";
import {
  analyzeRepoStream,
  fetchIntegrationStatus,
  type AnalysisStageEvent,
  type RepoAnalysis,
} from "../../lib/api";
import { LanguageChart } from "../dashboard/LanguageChart";
import { QualityCards } from "../dashboard/QualityCards";
import { FileExplorer } from "../dashboard/FileExplorer";
import { ArchitectureGraph } from "../dashboard/ArchitectureGraph";
import { AiAssistantPreview } from "../dashboard/AiAssistantPreview";
import { SecurityPanel } from "../dashboard/SecurityPanel";

const EXAMPLE_REPOS = [
  "https://github.com/psf/requests",
  "https://github.com/pallets/flask",
  "https://github.com/fastapi/fastapi",
];

export function Scene5Dashboard() {
  const [repoUrl, setRepoUrl] = useState("");
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [stages, setStages] = useState<AnalysisStageEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [requestedFilePath, setRequestedFilePath] = useState<string | null>(
    null
  );
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [githubTokenConfigured, setGithubTokenConfigured] = useState<
    boolean | null
  >(null);

  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchIntegrationStatus(controller.signal)
      .then((status) => {
        setAiConfigured(status.ai_configured);
        setGithubTokenConfigured(status.github_token_configured);
      })
      .catch(() => {
        setAiConfigured(false);
        setGithubTokenConfigured(false);
      });
    return () => controller.abort();
  }, []);

  const handleReset = () => {
    requestRef.current?.abort();
    setLoading(false);
    setAnalysis(null);
    setStages([]);
    setError(null);
    setActiveFile(null);
    setRequestedFilePath(null);
    setRepoUrl("");
  };

  const runAnalysis = async (targetUrl: string) => {
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setError("Please enter a GitHub repository URL.");
      return;
    }

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setError(null);
    setStages([]);
    setActiveFile(null);
    setRequestedFilePath(null);

    try {
      const result = await analyzeRepoStream(
        trimmed,
        (event) => {
          setStages((prev) =>
            prev.some((s) => s.stage === event.stage) ? prev : [...prev, event]
          );
        },
        controller.signal
      );
      setAnalysis(result);
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "AbortError") return;
      setError(
        err instanceof Error
          ? err.message
          : "Failed to analyze repository. Please try again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  // Allow Beat 3 CTA in the cinematic film to trigger analysis directly
  useEffect(() => {
    const onTrigger = (event: Event) => {
      const custom = event as CustomEvent<{ url?: string }>;
      const url = custom.detail?.url ?? "https://github.com/psf/requests";
      setRepoUrl(url);
      document
        .getElementById("dashboard-workspace")
        ?.scrollIntoView({ behavior: "smooth" });
      void runAnalysis(url);
    };
    window.addEventListener("reporadar:analyze-url", onTrigger);
    return () => window.removeEventListener("reporadar:analyze-url", onTrigger);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAnalysis(repoUrl);
  };

  const handleOpenFile = (path: string) => {
    setRequestedFilePath(path);
    document
      .getElementById("file-explorer-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleExportJson = () => {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.repository.owner}-${analysis.repository.name}-reporadar.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="scene-5"
      className="relative bg-gradient-to-b from-[#07060C] via-[#0D0B16] to-[#07060C] py-24"
    >
      <div className="relative z-20 mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Full-bleed Repository Explorer Hero (matching reference artwork) */}
        <div className="relative overflow-hidden rounded-3xl border border-[#d8b4fe]/18 bg-[#221428] shadow-[0_24px_64px_rgba(6,4,14,0.6)]">
          {/* Seamless full-bleed artwork aligned right */}
          <img
            src={repoExplorerHero}
            alt="ARIA working at her futuristic dual-monitor setup"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-90"
          />
          {/* Left-to-right plum vignette so text and input stay razor-sharp */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#281529] via-[#1c1126]/85 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0b16]/75 via-transparent to-[#0e0b16]/30"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-2xl space-y-5 px-6 py-12 sm:px-12 sm:py-16 lg:py-20">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[#e5dce9] uppercase">
              <Radar className="h-3.5 w-3.5 text-[#f5a3cc]" />
              <span>Repository Explorer</span>
            </div>

            <h2 className="font-display text-[clamp(2.25rem,4.4vw,3.65rem)] leading-[1.04] font-bold tracking-[-0.03em] text-[#f6f4fa]">
              Understand any
              <br />
              <span className="bg-gradient-to-r from-[#f7b2d9] to-[#d8b4fe] bg-clip-text text-transparent">
                GitHub repo.
              </span>
            </h2>

            <p className="max-w-lg text-sm leading-relaxed text-[#cfc4df] sm:text-base">
              Explore the code, check dependencies and spot risks before you
              clone a public repository.
            </p>

            {/* Inline reference-style Analyze URL bar */}
            <form onSubmit={handleSubmit} className="max-w-xl space-y-3 pt-2">
              <div className="flex items-center gap-2 rounded-2xl border border-[#d8b4fe]/25 bg-[#1a1326]/90 p-1.5 pl-4 shadow-[0_12px_32px_rgba(6,4,14,0.5)] backdrop-blur-md focus-within:border-[#f5a3cc]/60">
                <GitBranch className="h-4 w-4 shrink-0 text-[#9f96b3]" />
                <input
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="Paste GitHub URL or owner/repo"
                  aria-label="GitHub repository URL"
                  className="w-full bg-transparent font-sans text-sm text-[#f6f4fa] placeholder:text-[#9c92b0] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f7b2d9] to-[#d8b4fe] px-5 py-2.5 font-sans text-sm font-semibold text-[#160f24] transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Analyze
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#b9aec9]">
                <span>Try</span>
                {EXAMPLE_REPOS.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setRepoUrl(ex);
                      void runAnalysis(ex);
                    }}
                    className="font-mono text-[11px] text-[#e6dcf7] underline decoration-[#d8b4fe]/45 underline-offset-4 transition hover:text-[#f5a3cc] disabled:opacity-50 cursor-pointer"
                  >
                    {ex.replace("https://github.com/", "")}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </div>

        {/* Interactive Product Dashboard */}
        <div id="dashboard-workspace" className="space-y-6">
          {/* Live Repository URL Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-panel space-y-4 rounded-2xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radar className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-base font-semibold text-white">
                  Analyze a GitHub Repository
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
                <span>
                  GitHub:{" "}
                  {githubTokenConfigured === true
                    ? "Token active"
                    : githubTokenConfigured === false
                      ? "Public (60 req/hr)"
                      : "Checking"}
                </span>
                {(analysis || loading || error) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-[#8ED6FF]/25 bg-[#07060C] px-4 py-3 focus-within:border-[#8ED6FF]">
                <GitBranch className="h-4 w-4 shrink-0 text-[#8ED6FF]" />
                <input
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  aria-label="GitHub repository URL"
                  className="w-full bg-transparent font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none sm:text-sm"
                />
              </div>
              <GlowButton
                type="submit"
                disabled={loading}
                className="shrink-0 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <Radar className="h-4 w-4" />
                    Analyze Repository
                  </>
                )}
              </GlowButton>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Try:</span>
              {EXAMPLE_REPOS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setRepoUrl(ex);
                    void runAnalysis(ex);
                  }}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] text-cyan-200 transition hover:border-cyan-400/50 disabled:opacity-50 cursor-pointer"
                >
                  {ex.replace("https://github.com/", "")}
                </button>
              ))}
            </div>

            {/* Real backend stage updates (no fabricated percentages) */}
            {loading && stages.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-cyan-500/20 bg-[#050610] p-3.5 font-mono text-[11px]">
                {stages.map((s) => (
                  <div key={s.stage} className="flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    <span>{s.detail}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Honest Empty State before any repository is analyzed */}
          {!analysis && !loading && (
            <div className="glass-panel flex flex-col items-center justify-center space-y-4 rounded-2xl px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10">
                <Radar className="h-6 w-6 text-cyan-300" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h4 className="font-display text-lg font-semibold text-white">
                  No repository analyzed yet
                </h4>
                <p className="text-xs leading-relaxed text-slate-400">
                  Submit a public GitHub URL above (or choose one of the example
                  repositories) to inspect live metadata, languages,
                  contributors, source code, dependencies, and architecture.
                </p>
              </div>
            </div>
          )}

          {/* Live Analysis Dashboard */}
          {analysis && (
            <div className="space-y-6">
              {/* Repository Overview Header */}
              <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <GitBranch className="h-4 w-4 text-cyan-300" />
                    <h3 className="font-display text-lg font-bold text-white">
                      {analysis.repository.full_name}
                    </h3>
                    <span className="rounded border border-[#FF2E9F]/30 bg-[#FF2E9F]/10 px-2 py-0.5 font-mono text-[10px] text-[#FF62BA]">
                      {analysis.repository.default_branch}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {analysis.repository.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-300" />
                      {analysis.repository.stars.toLocaleString()} stars
                    </span>
                    <span>
                      {analysis.repository.forks.toLocaleString()} forks
                    </span>
                    <span>{analysis.repository.open_issues} open issues</span>
                    {analysis.repository.updated_at && (
                      <span className="text-slate-400">
                        Updated{" "}
                        {new Date(
                          analysis.repository.updated_at
                        ).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF2E9F]/40 bg-[#FF2E9F]/12 px-3.5 py-2 text-xs font-medium text-[#FF62BA] transition hover:bg-[#FF2E9F]/20 hover:text-[#EAEBF0] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                  <a
                    href={analysis.repository.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    GitHub
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Hairline-divided Metric Strip (replaces repetitive boxed cards) */}
              <div className="grid grid-cols-2 divide-y divide-[#8ED6FF]/12 overflow-hidden rounded-xl border border-[#8ED6FF]/18 bg-[#090C12]/90 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                {[
                  {
                    label: "Files",
                    value: String(analysis.stats.files),
                    hint: analysis.tree_truncated
                      ? "Tree capped by GitHub API"
                      : "Indexed files",
                  },
                  {
                    label: "Languages",
                    value: String(analysis.stats.languages),
                    hint: analysis.repository.primary_language,
                  },
                  {
                    label: "Modules",
                    value: String(analysis.stats.modules),
                    hint: `${analysis.stats.folders} folders`,
                  },
                  {
                    label: "Large files",
                    value: String(analysis.stats.large_files),
                    hint: "≥ 15 KB",
                  },
                ].map((stat) => (
                  <div key={stat.label} className="px-5 py-4">
                    <p className="font-mono text-[11px] text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-[#f4f6fb] sm:text-3xl">
                      {stat.value}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{stat.hint}</p>
                  </div>
                ))}
              </div>

              {/* Language Distribution & Grounded Insights */}
              <LanguageChart
                languages={analysis.languages}
                totalLanguages={analysis.stats.languages}
              />
              <QualityCards cards={analysis.quality_cards} />

              {/* Contributors & Extracted Dependencies */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="glass-panel rounded-2xl p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Users className="h-4 w-4 text-cyan-300" />
                    <h4 className="font-display text-sm font-semibold text-white">
                      Top Contributors
                    </h4>
                  </div>
                  {analysis.contributors.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Contributor data unavailable for this repository.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analysis.contributors.map((c) => (
                        <a
                          key={c.login}
                          href={c.html_url ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400/40"
                        >
                          {c.avatar_url && (
                            <img
                              src={c.avatar_url}
                              alt=""
                              className="h-5 w-5 rounded-full"
                            />
                          )}
                          <span className="font-mono">{c.login}</span>
                          <span className="text-[10px] text-slate-400">
                            {c.contributions}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="glass-panel rounded-2xl p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#FF62BA]" />
                      <h4 className="font-display text-sm font-semibold text-white">
                        Detected Imports (Sampled Files)
                      </h4>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {analysis.code_analysis.python_files_parsed} py AST ·{" "}
                      {analysis.code_analysis.jsts_files_scanned} js/ts scan
                    </span>
                  </div>
                  {analysis.code_analysis.external_dependencies.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No external imports detected in the sampled source files.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analysis.code_analysis.external_dependencies.map((dep) => (
                        <span
                          key={dep.name}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                        >
                          {dep.name}
                          <span className="text-slate-500">×{dep.count}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive File Explorer with Syntax Highlighting & Filter */}
              <div id="file-explorer-panel">
                <FileExplorer
                  tree={analysis.file_tree}
                  owner={analysis.repository.owner}
                  repo={analysis.repository.name}
                  defaultBranch={analysis.repository.default_branch}
                  requestedFilePath={requestedFilePath}
                  onActiveFileChange={setActiveFile}
                />
              </div>

              {/* Interactive Architecture Graph linked to actual files */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h4 className="font-display text-sm font-semibold text-[#f6f4fa]">
                    Architecture map
                  </h4>
                  <span className="font-mono text-[11px] text-[#9f96b3]">
                    Click a layer to inspect its files · drag nodes to rearrange
                  </span>
                </div>
                <ArchitectureGraph
                  heightClass="h-[380px]"
                  interactive
                  nodes={analysis.architecture.nodes}
                  edges={analysis.architecture.edges}
                  onSelectFile={handleOpenFile}
                />
              </div>

              {/* Repository Security Scanner */}
              <SecurityPanel
                repoUrl={analysis.repository.html_url}
                defaultBranch={analysis.repository.default_branch}
                onSelectFile={handleOpenFile}
              />

              {/* AI Assistant & Honest File Path Search */}
              <AiAssistantPreview
                analysis={analysis}
                activeFile={activeFile}
                aiConfigured={aiConfigured}
                onSelectFile={handleOpenFile}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
