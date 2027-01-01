import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FolderGit2,
  GitBranch,
  History,
  Loader2,
  Radar,
  RotateCcw,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import soraTyping from "../../assets/characters/sora-typing.jpg";
import { GlowButton } from "../ui/GlowButton";
import {
  analyzeRepoStream,
  fetchIntegrationStatus,
  type AnalysisStageEvent,
  type RepoAnalysis,
} from "../../lib/api";
import { FileExplorer } from "../dashboard/FileExplorer";
import { ArchitectureGraph } from "../dashboard/ArchitectureGraph";
import { AiAssistantPreview } from "../dashboard/AiAssistantPreview";
import { SecurityPanel } from "../dashboard/SecurityPanel";

import type { User } from "../ui/AccountButton";
import { GitHubPicker } from "../dashboard/GitHubPicker";

const EXAMPLE_REPOS = [
  "https://github.com/psf/requests",
  "https://github.com/pallets/flask",
  "https://github.com/fastapi/fastapi",
];

export function Scene5Dashboard({ user }: { user: User | null }) {
  const [repoUrl, setRepoUrl] = useState("");
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [stages, setStages] = useState<AnalysisStageEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [fileRequest, setFileRequest] = useState<{ path: string } | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [githubTokenConfigured, setGithubTokenConfigured] = useState<
    boolean | null
  >(null);
  const [copiedMd, setCopiedMd] = useState(false);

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
    setCopiedMd(false);
    setAnalysis(null);
    setStages([]);
    setError(null);
    setActiveFile(null);
    setFileRequest(null);
    setRepoUrl("");
  };

  const runAnalysis = async (targetUrl: string) => {
    document.getElementById("dashboard-workspace")?.scrollIntoView({ block: "start" });
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setError("Please enter a GitHub repository URL.");
      return;
    }

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setCopiedMd(false);
    setAnalysis(null);
    setError(null);
    setStages([]);
    setActiveFile(null);
    setFileRequest(null);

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
      if (!controller.signal.aborted) setAnalysis(result);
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
      void runAnalysis(url);
    };
    window.addEventListener("reporadar:analyze-url", onTrigger);
    return () => {
      requestRef.current?.abort();
      window.removeEventListener("reporadar:analyze-url", onTrigger);
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAnalysis(repoUrl);
  };

  const handleOpenFile = (path: string) => {
    setFileRequest({path});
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

  const handleCopyMarkdown = async () => {
    if (!analysis) return;
    const langLines = analysis.languages
      .map((l) => `- ${l.name}: ${l.percent}%`)
      .join("\n");
    const depNames = analysis.code_analysis.external_dependencies
      .map((d) => d.name)
      .join(", ");
    const md = [
      `# ${analysis.repository.full_name}`,
      analysis.repository.description,
      "",
      `- **Branch:** ${analysis.repository.default_branch}`,
      `- **Stars:** ${analysis.repository.stars.toLocaleString()} | **Forks:** ${analysis.repository.forks.toLocaleString()} | **Open issues:** ${analysis.repository.open_issues}`,
      `- **Files:** ${analysis.stats.files} | **Languages:** ${analysis.stats.languages} | **Modules:** ${analysis.stats.modules} | **Large files (≥15 KB):** ${analysis.stats.large_files}`,
      depNames ? `- **Detected imports (sampled):** ${depNames}` : "",
      "",
      "## Languages",
      langLines || "- None reported",
    ]
      .filter((line) => line !== "")
      .join("\n");
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      setError("Clipboard access was denied. Use Export JSON to save the report.");
    }
  };

  return (
    <section
      id="scene-5"
      className="relative py-20"
    >
      <div className="relative z-20 mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Midnight Sakura Repository Explorer Hero (matching reference screenshot) */}
        <div className="ms-analyzer-bg relative overflow-hidden rounded-[36px] border border-[#F0DFFF]/14 shadow-[0_24px_64px_rgba(10,6,18,0.55)]">
          <div className="grid items-center gap-8 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:py-20">
            <div className="relative z-10 max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[#D0BFDC] uppercase">
                <Radar className="h-3.5 w-3.5 text-[#FFACD5]" />
                <span>Repository Explorer</span>
              </div>

              <h2 className="font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[1.02] font-extrabold tracking-[-0.03em] text-[#FFF5FC]">
                Understand any
                <br />
                <span className="rr-neon-pink">GitHub repo.</span>
              </h2>

              <p className="max-w-lg text-sm leading-relaxed text-[#D0BFDC] sm:text-base">
                Explore the code, check dependencies and spot risks before you
                clone a repository.
              </p>

              {/* Pill-shaped Analyze URL bar */}
              <form onSubmit={handleSubmit} className="max-w-xl space-y-3 pt-2">
                <div className="flex items-center gap-2 rounded-full border border-[#F0DFFF]/18 bg-[#180F25]/85 p-1.5 pl-5 shadow-[0_12px_32px_rgba(10,6,18,0.45)] backdrop-blur-md focus-within:border-[#FFACD5]/60">
                  <GitBranch className="h-4 w-4 shrink-0 text-[#AFA0BB]" />
                  <input
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="Paste GitHub URL or owner/repo"
                    aria-label="GitHub repository URL"
                    className="min-w-0 w-full bg-transparent font-sans text-sm text-[#FFF5FC] placeholder:text-[#AFA0BB] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="ms-btn-primary inline-flex shrink-0 items-center gap-1.5 rounded-full px-6 py-2.5 font-sans text-sm font-semibold disabled:opacity-60 cursor-pointer"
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

                <div className="flex flex-wrap items-center gap-3 pl-2 text-xs text-[#AFA0BB]">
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
                      className="font-mono text-[11px] text-[#D0BFDC] underline decoration-[#C9ACDE]/45 underline-offset-4 transition hover:text-[#FFD2E8] disabled:opacity-50 cursor-pointer"
                    >
                      {ex.replace("https://github.com/", "")}
                    </button>
                  ))}
                </div>
              </form>
              {import.meta.env.VITE_GUEST_ONLY !== "true" && <GitHubPicker user={user} disabled={loading} onSelect={name => {
                const url = "https://github.com/" + name;
                setRepoUrl(url);
                void runAnalysis(url);
              }} />}
            </div>

            {/* Circular anime developer portrait frame */}
            <div className="flex items-center justify-center lg:justify-end">
              <div className="relative h-64 w-64 overflow-hidden rounded-full border border-[#F0DFFF]/22 bg-[#180F25] shadow-[0_24px_60px_rgba(12,6,22,0.55)] sm:h-80 sm:w-80 lg:h-[360px] lg:w-[360px]">
                <img
                  src={soraTyping}
                  alt="Anime developer typing at her keyboard wearing purple headphones"
                  className="h-full w-full object-cover object-[46%_28%]"
                />
                <div
                  className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#FFACD5]/20"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Product Dashboard */}
        <div id="dashboard-workspace" className="scroll-mt-20 space-y-6">
          {/* Live Repository URL Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-panel space-y-4 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radar className="h-4 w-4 text-[#FFACD5]" />
                <h3 className="font-display text-base font-bold text-[#FFF5FC]">
                  Analyze a GitHub Repository
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#AFA0BB]">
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
                    className="inline-flex items-center gap-1 rounded-full border border-[#F0DFFF]/18 bg-[#372545]/70 px-3 py-1 text-[11px] text-[#FFF5FC] transition hover:border-[#FFACD5]/50 hover:text-[#FFD2E8] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 items-center gap-2.5 rounded-full border border-[#F0DFFF]/18 bg-[#180F25]/90 px-5 py-3 focus-within:border-[#FFACD5]/60">
                <GitBranch className="h-4 w-4 shrink-0 text-[#BBA7ED]" />
                <input
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  aria-label="GitHub repository URL"
                  className="min-w-0 w-full bg-transparent font-mono text-xs text-[#FFF5FC] placeholder:text-[#AFA0BB] focus:outline-none sm:text-sm"
                />
              </div>
              <GlowButton
                type="submit"
                disabled={loading}
                className="shrink-0 rounded-full disabled:opacity-60"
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
              <span className="text-[#AFA0BB]">Try:</span>
              {EXAMPLE_REPOS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setRepoUrl(ex);
                    void runAnalysis(ex);
                  }}
                  className="rounded-full border border-[#F0DFFF]/15 bg-[#180F25]/70 px-3 py-1 font-mono text-[11px] text-[#D0BFDC] transition hover:border-[#FFACD5]/45 hover:text-[#FFD2E8] disabled:opacity-50 cursor-pointer"
                >
                  {ex.replace("https://github.com/", "")}
                </button>
              ))}
            </div>

            {/* Real backend stage updates (no fabricated percentages) */}
            {loading && stages.length > 0 && (
              <div className="space-y-1.5 rounded-2xl border border-[#F0DFFF]/14 bg-[#180F25]/85 p-3.5 font-mono text-[11px]">
                {stages.map((s) => (
                  <div key={s.stage} className="flex items-center gap-2 text-[#D0BFDC]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#6FB392]" />
                    <span>{s.detail}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#D97777]/40 bg-[#D97777]/12 p-3.5 text-xs text-[#FFD3EB]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97777]" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Honest Empty State before any repository is analyzed */}
          {!analysis && !loading && !error && (
            <div className="glass-panel flex flex-col items-center justify-center space-y-4 px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFACD5]/30 bg-[#372545]/80">
                <Radar className="h-6 w-6 text-[#FFACD5]" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h4 className="font-display text-xl font-bold text-[#FFF5FC]">
                  No repository analyzed yet
                </h4>
                <p className="text-sm leading-relaxed text-[#D0BFDC]">
                  Submit a GitHub URL above (or choose one of the example
                  repositories) to inspect live metadata, languages,
                  contributors, source code, dependencies, and architecture.
                </p>
              </div>
            </div>
          )}

          {/* Live Analysis Dashboard — Stacked Midnight Sakura Workspace */}
          {analysis && (
            <div className="space-y-6">
              <div className="space-y-1.5 px-1 pt-2">
                <p className="rr-eyebrow text-[#FFACD5]/85">
                  RepoRadar / Live Report
                </p>
                <h3 className="font-display text-[clamp(2.8rem,6vw,4.75rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-[#FFF5FC]">
                  Workspace
                </h3>
              </div>

              {/* 1. Separate Repository Header Pill Card */}
              <div className="glass-panel flex flex-col justify-between gap-4 px-7 py-5 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={analysis.repository.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#FFF5FC] transition hover:text-[#FFD2E8]"
                    >
                      {analysis.repository.full_name}
                      <ExternalLink className="h-3.5 w-3.5 text-[#AFA0BB]" />
                    </a>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DFFF]/16 bg-[#372545]/80 px-2.5 py-0.5 font-mono text-[10px] text-[#FFD3EB]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#DFB36A]" />
                      {analysis.repository.default_branch}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#D0BFDC]">
                    {analysis.repository.description}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DFFF]/18 bg-[#372545]/75 px-4 py-2 text-xs font-medium text-[#FFF5FC] transition hover:border-[#FFACD5]/55 hover:text-[#FFD2E8] cursor-pointer"
                  >
                    {copiedMd ? (
                      <Check className="h-3.5 w-3.5 text-[#6FB392]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#BBA7ED]" />
                    )}
                    {copiedMd ? "Copied" : "Copy MD"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DFFF]/18 bg-[#372545]/75 px-4 py-2 text-xs font-medium text-[#FFF5FC] transition hover:border-[#FFACD5]/55 hover:text-[#FFD2E8] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#BBA7ED]" />
                    JSON
                  </button>
                </div>
              </div>

              {/* 2. Separate 4-Column Stat Card with Large #FFD3EB Numbers */}
              <div className="glass-panel grid grid-cols-2 divide-y divide-[#F0DFFF]/10 overflow-hidden lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                {[
                  {
                    label: "Files",
                    value: String(analysis.stats.files),
                    hint: analysis.tree_truncated
                      ? "Tree capped by GitHub API"
                      : "Indexed blobs",
                    icon: <FileCode2 className="h-3.5 w-3.5 text-[#C9ACDE]" />,
                  },
                  {
                    label: "Languages",
                    value: String(analysis.stats.languages),
                    hint: analysis.repository.primary_language,
                    icon: <Code2 className="h-3.5 w-3.5 text-[#C9ACDE]" />,
                  },
                  {
                    label: "Modules",
                    value: String(analysis.stats.modules),
                    hint: `${analysis.stats.folders} folders`,
                    icon: <FolderGit2 className="h-3.5 w-3.5 text-[#C9ACDE]" />,
                  },
                  {
                    label: "Large files",
                    value: String(analysis.stats.large_files),
                    hint: "≥ 15 KB",
                    icon: <AlertCircle className="h-3.5 w-3.5 text-[#C9ACDE]" />,
                  },
                ].map((stat) => (
                  <div key={stat.label} className="px-7 py-7">
                    <div className="flex items-center gap-1.5 text-xs text-[#D0BFDC]">
                      {stat.icon}
                      <span>{stat.label}</span>
                    </div>
                    <p className="mt-3 font-display text-5xl font-extrabold tracking-tight text-[#FFD3EB] sm:text-6xl">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-xs text-[#AFA0BB]">
                      {stat.hint}
                    </p>
                  </div>
                ))}
              </div>

              {/* 3. Separate Rounded Dependencies Pill Bar */}
              <div className="glass-panel flex flex-wrap items-center gap-2 rounded-full px-6 py-3.5 text-xs">
                <span className="mr-1 text-[#AFA0BB]">Dependencies:</span>
                {analysis.code_analysis.external_dependencies.length === 0 ? (
                  <span className="text-[#AFA0BB]">
                    None detected in sampled files
                  </span>
                ) : (
                  analysis.code_analysis.external_dependencies
                    .slice(0, 12)
                    .map((dep) => (
                      <span
                        key={dep.name}
                        className="inline-flex items-center gap-1 rounded-md border border-[#F0DFFF]/12 bg-[#372545]/80 px-2.5 py-0.5 font-mono text-[11px] text-[#FFF5FC]"
                      >
                        {dep.name}
                        <span className="text-[#AFA0BB]">×{dep.count}</span>
                      </span>
                    ))
                )}
                <span className="ml-auto font-mono text-[10px] text-[#AFA0BB]">
                  {analysis.code_analysis.python_files_parsed} py AST ·{" "}
                  {analysis.code_analysis.jsts_files_scanned} js/ts scan
                </span>
              </div>

              {/* 4. Separate Security & Code Review | Project History Card */}
              <div className="glass-panel grid divide-y divide-[#F0DFFF]/10 overflow-hidden lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <div className="space-y-2 px-7 py-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 text-[#FFACD5]" />
                      <h4 className="font-display text-2xl font-bold tracking-tight text-[#FFF5FC]">
                        Security & code review
                      </h4>
                    </div>
                    <a
                      href="#security-panel"
                      className="font-mono text-[11px] text-[#FFACD5] transition hover:text-[#FFD2E8]"
                    >
                      Open scanner →
                    </a>
                  </div>
                  <p className="text-xs leading-relaxed text-[#D0BFDC]">
                    Run a static scan below to check scripts, Python code,
                    workflow permissions, exposed secrets, and pinned
                    dependencies via OSV.dev.
                  </p>
                </div>

                <div className="space-y-2 px-7 py-6">
                  <div className="flex items-center gap-2.5">
                    <History className="h-5 w-5 text-[#BBA7ED]" />
                    <h4 className="font-display text-2xl font-bold tracking-tight text-[#FFF5FC]">
                      Project history
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#D0BFDC]">
                    <span className="inline-flex items-center gap-1 font-mono text-[#FFD3EB]">
                      <Star className="h-3.5 w-3.5 text-[#DFB36A]" />
                      {analysis.repository.stars.toLocaleString()} stars
                    </span>
                    <span className="font-mono">
                      {analysis.repository.forks.toLocaleString()} forks
                    </span>
                    <span className="font-mono">
                      {analysis.repository.open_issues} open issues
                    </span>
                    {analysis.repository.updated_at && (
                      <span className="text-[#AFA0BB]">
                        Updated{" "}
                        {new Date(
                          analysis.repository.updated_at
                        ).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* 5. Separate Language Breakdown | Code Health Signals Card */}
              <div className="glass-panel grid divide-y divide-[#F0DFFF]/10 overflow-hidden lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <div className="space-y-5 px-7 py-6">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-2xl font-bold tracking-tight text-[#FFF5FC]">
                      Language breakdown
                    </h4>
                    <span className="font-mono text-[11px] text-[#AFA0BB]">
                      {analysis.stats.languages} detected
                    </span>
                  </div>

                  {analysis.languages.length === 0 ? (
                    <p className="text-xs text-[#AFA0BB]">
                      No language breakdown returned by GitHub API.
                    </p>
                  ) : (
                    <>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#180F25]">
                        {analysis.languages.map((lang) => (
                          <div
                            key={lang.name}
                            title={`${lang.name}: ${lang.percent}%`}
                            style={{
                              width: `${Math.max(lang.percent, 1)}%`,
                              backgroundColor: lang.color,
                            }}
                          />
                        ))}
                      </div>

                      <div className="divide-y divide-[#F0DFFF]/8">
                        {analysis.languages.map((lang) => (
                          <div
                            key={lang.name}
                            className="flex items-center justify-between py-2.5 text-sm"
                          >
                            <span className="inline-flex items-center gap-2.5 text-[#FFF5FC]">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: lang.color }}
                              />
                              {lang.name}
                            </span>
                            <span className="font-mono text-xs text-[#D0BFDC]">
                              {lang.percent}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-5 px-7 py-6">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-2xl font-bold tracking-tight text-[#FFF5FC]">
                      Code health signals
                    </h4>
                    <span className="font-mono text-[11px] text-[#AFA0BB]">
                      Static structure checks
                    </span>
                  </div>

                  <div className="divide-y divide-[#F0DFFF]/10">
                    {analysis.quality_cards.map((card) => {
                      const dotColor = card.status.toLowerCase().includes("review")
                        ? "text-[#DFB36A]"
                        : card.status.toLowerCase().includes("verified")
                          ? "text-[#BBA7ED]"
                          : "text-[#6FB392]";
                      return (
                        <div
                          key={card.title}
                          className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs font-medium text-[#D0BFDC]">
                              {card.title}
                            </p>
                            <p className="font-display text-2xl font-extrabold tracking-tight text-[#FFD3EB]">
                              {card.score}
                            </p>
                            <p className="text-[11px] leading-relaxed text-[#AFA0BB]">
                              {card.detail}
                            </p>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] ${dotColor}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {card.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 6. Contributors Pill Bar */}
              {analysis.contributors.length > 0 && (
                <div className="glass-panel flex flex-wrap items-center gap-2 rounded-full px-6 py-3.5">
                  <span className="mr-1 inline-flex items-center gap-1.5 text-xs text-[#AFA0BB]">
                    <Users className="h-3.5 w-3.5 text-[#BBA7ED]" />
                    Contributors:
                  </span>
                  {analysis.contributors.map((c) => (
                    <a
                      key={c.login}
                      href={c.html_url ?? "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#F0DFFF]/15 bg-[#372545]/75 px-2.5 py-1 text-[11px] text-[#FFF5FC] transition hover:border-[#FFACD5]/50"
                    >
                      {c.avatar_url && (
                        <img
                          src={c.avatar_url}
                          alt=""
                          className="h-4 w-4 rounded-full"
                        />
                      )}
                      <span className="font-mono">{c.login}</span>
                      <span className="text-[10px] text-[#AFA0BB]">
                        {c.contributions}
                      </span>
                    </a>
                  ))}
                </div>
              )}

              {/* Interactive File Explorer with Syntax Highlighting & Filter */}
              <div id="file-explorer-panel" className="scroll-mt-20">
                <FileExplorer
                  tree={analysis.file_tree}
                  owner={analysis.repository.owner}
                  repo={analysis.repository.name}
                  defaultBranch={analysis.repository.default_branch}
                  fileRequest={fileRequest}
                  onActiveFileChange={setActiveFile}
                />
              </div>

              {/* Interactive Architecture Graph linked to actual files */}
              <div id="architecture-panel" className="scroll-mt-20 space-y-2">
                <div className="flex flex-col gap-1 px-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <h4 className="font-display text-2xl font-bold tracking-tight text-[#FFF5FC]">
                    Architecture map
                  </h4>
                  <span className="font-mono text-[11px] text-[#AFA0BB]">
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
              <div id="security-panel" className="scroll-mt-20">
                <SecurityPanel
                  repoUrl={analysis.repository.html_url}
                  defaultBranch={analysis.repository.default_branch}
                  onSelectFile={handleOpenFile}
                />
              </div>

              {/* AI Assistant & Honest File Path Search */}
              <div id="assistant-panel" className="scroll-mt-20">
                <AiAssistantPreview
                  analysis={analysis}
                  activeFile={activeFile}
                  aiConfigured={aiConfigured}
                  onSelectFile={handleOpenFile}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
