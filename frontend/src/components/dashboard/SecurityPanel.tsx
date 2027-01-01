import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileCode2,
  KeyRound,
  Loader2,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import {
  scanRepoSecurity,
  type SecurityFinding,
  type SecurityScanResult,
} from "../../lib/api";

interface SecurityPanelProps {
  repoUrl: string;
  defaultBranch?: string;
  onSelectFile?: (path: string) => void;
}

// Accessible semantic severity colors preserved (Neon Rose never replaces severity)
const SEVERITY_BADGE: Record<string, string> = {
  critical: "border-red-500/45 bg-red-500/15 text-red-200",
  high: "border-orange-500/45 bg-orange-500/15 text-orange-200",
  medium: "border-amber-500/45 bg-amber-500/15 text-amber-200",
  low: "border-sky-400/45 bg-sky-500/15 text-sky-200",
  info: "border-[#A1A6B5]/35 bg-[#A1A6B5]/10 text-[#EAEBF0]",
};

const SKIP_LABELS: Record<string, string> = {
  unsupported_or_ignored_path: "Unsupported / ignored paths",
  empty_file: "Empty files",
  exceeds_file_size_limit: "Exceeds 120 KB file limit",
  max_files_limit: "Outside max_files scan cap",
  max_total_bytes_limit: "Exceeds total byte cap",
  binary_or_unreadable: "Binary / unreadable",
  github_rate_limit: "GitHub rate limit",
  fetch_error: "Fetch error",
};

function FindingRow({
  finding,
  onSelectFile,
}: {
  finding: SecurityFinding;
  onSelectFile?: (path: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-[#8ED6FF]/16 bg-[#090C12]/90 p-4 transition hover:border-[#FF2E9F]/35">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
              SEVERITY_BADGE[finding.severity] ?? SEVERITY_BADGE.info
            }`}
          >
            {finding.severity}
          </span>
          <span className="font-mono text-xs font-medium text-[#EAEBF0]">
            {finding.rule_id}
          </span>
          <span className="font-mono text-[10px] text-[#A1A6B5]">
            confidence: {finding.confidence}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectFile?.(finding.file_path)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#8ED6FF]/25 bg-[#141122] px-2.5 py-1 font-mono text-[11px] text-[#8ED6FF] transition hover:border-[#FF2E9F]/60 hover:text-[#EAEBF0] cursor-pointer"
        >
          <FileCode2 className="h-3 w-3 text-[#FF62BA]" />
          {finding.file_path}
          {finding.line_number ? `:${finding.line_number}` : ""}
        </button>
      </div>

      <p className="font-mono text-[11px] text-[#8ED6FF]">
        Evidence (redacted): {finding.redacted_evidence}
      </p>
      <p className="text-xs leading-relaxed text-[#E3E8EF]">
        {finding.explanation}
      </p>
      <p className="text-[11px] text-[#A1A6B5]">
        <span className="font-medium text-[#FF62BA]">Action:</span>{" "}
        {finding.recommended_action}
      </p>
    </div>
  );
}

export function SecurityPanel({
  repoUrl,
  defaultBranch,
  onSelectFile,
}: SecurityPanelProps) {
  const [result, setResult] = useState<SecurityScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setResult(null);
    setError(null);
    setLoading(false);
  }, [repoUrl, defaultBranch]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleScan = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await scanRepoSecurity(
        repoUrl,
        40,
        defaultBranch,
        controller.signal
      );
      setResult(data);
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "AbortError") return;
      setError(
        err instanceof Error ? err.message : "Security scan failed."
      );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const secretFindings =
    result?.findings.filter((f) => f.category === "secret") ?? [];
  const codeFindings =
    result?.findings.filter((f) => f.category === "suspicious_code") ?? [];
  const scriptFindings =
    result?.findings.filter((f) => f.category === "suspicious_script") ?? [];

  return (
    <div className="glass-panel space-y-6 rounded-2xl border-[#8ED6FF]/20 bg-[radial-gradient(ellipse_at_top_right,rgba(255, 46, 159,0.08),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(76, 168, 255,0.12),transparent_52%),linear-gradient(165deg,rgba(17,23,32,0.92),rgba(9,12,18,0.96))] p-5 sm:p-6">
      {/* Header & Scan Trigger */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#8ED6FF]/15 pb-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#FF2E9F]" />
            <h4 className="font-display text-base font-semibold text-[#EAEBF0]">
              Repository Security Scanner
            </h4>
          </div>
          <p className="text-xs text-[#A1A6B5]">
            Static GitHub REST API &amp; OSV.dev inspection — never clones,
            installs, or executes repository code.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FF72C6]/55 bg-gradient-to-r from-[#FF2E9F] to-[#FF62BA] px-5 py-2.5 font-sans text-sm font-semibold text-white shadow-[0_0_20px_rgba(255,46,159,0.42)] transition hover:shadow-[0_0_30px_rgba(255,46,159,0.68)] hover:brightness-110 disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              Scanning repository…
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 text-white" />
              {result ? "Re-run security scan" : "Run security scan"}
            </>
          )}
        </button>
      </div>

      {/* Honest Disclaimer */}
      <div className="rounded-xl border border-[#FF2E9F]/20 bg-[#090C12]/80 px-4 py-2.5 text-[11px] leading-relaxed text-[#B9C2CF]">
        Static repository inspection only. Findings are indicators for human
        review. This scan cannot guarantee that a repository is malware-free.
      </div>

      {/* Indeterminate Shimmer While Scanning (no fake percentage) */}
      {loading && (
        <div className="space-y-3 py-4">
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#141122]">
            <div className="animate-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-[#8ED6FF] to-[#FF2E9F]" />
          </div>
          <p className="text-center font-mono text-xs text-[#A1A6B5]">
            Inspecting manifests, workflows, scripts, source files &amp; OSV.dev
            advisories…
          </p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-950/25 p-4 text-xs text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {!result && !loading && !error && (
        <div className="flex flex-col items-center justify-center space-y-2 py-8 text-center">
          <ShieldCheck className="h-8 w-8 text-[#8ED6FF]/75" />
          <p className="font-display text-sm font-medium text-[#EAEBF0]">
            Ready to inspect this repository
          </p>
          <p className="max-w-md text-xs text-[#A1A6B5]">
            Checks exposed secret patterns (redacted), suspicious code &amp;
            scripts, GitHub Actions permissions, and known CVEs via OSV.dev.
          </p>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="space-y-6">
          {/* Severity Counts Strip */}
          <div className="grid grid-cols-2 divide-y divide-[#8ED6FF]/12 overflow-hidden rounded-xl border border-[#8ED6FF]/20 bg-[#090C12]/90 sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {(["critical", "high", "medium", "low", "info"] as const).map(
              (sev) => (
                <div key={sev} className="px-4 py-3 text-center">
                  <p className="font-mono text-[10px] uppercase text-[#A1A6B5]">
                    {sev}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-medium text-[#EAEBF0]">
                    {result.severity_counts[sev]}
                  </p>
                </div>
              )
            )}
          </div>

          {/* Scan Coverage & Limitations */}
          <div className="rounded-xl border border-[#8ED6FF]/15 bg-[#090C12]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-[#EAEBF0]">
                Coverage:{" "}
                <span className="text-[#8ED6FF]">
                  {result.coverage.files_inspected} /{" "}
                  {result.coverage.total_files_discovered}
                </span>{" "}
                files ({result.coverage.coverage_percent}%)
              </p>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                  result.coverage.scan_complete
                    ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-400/35 bg-amber-500/10 text-amber-200"
                }`}
              >
                {result.coverage.scan_complete ? "Complete scan" : "Partial scan"}
              </span>
            </div>
            {Object.keys(result.coverage.skip_reasons).length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {Object.entries(result.coverage.skip_reasons).map(
                  ([key, count]) => (
                    <span
                      key={key}
                      className="rounded border border-[#A1A6B5]/18 bg-[#141122] px-2 py-0.5 font-mono text-[10px] text-[#A1A6B5]"
                    >
                      {SKIP_LABELS[key] ?? key}: {count}
                    </span>
                  )
                )}
              </div>
            )}
          </div>

          {/* Section 1: Exposed Secrets */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#FF2E9F]" />
              <h5 className="font-display text-sm font-medium text-[#EAEBF0]">
                Exposed secret warnings ({secretFindings.length})
              </h5>
            </div>
            {secretFindings.length === 0 ? (
              <p className="text-xs text-[#A1A6B5]">
                No exposed secret patterns matched in the inspected files.
              </p>
            ) : (
              secretFindings.map((f, i) => (
                <FindingRow
                  key={`${f.rule_id}-${f.file_path}-${i}`}
                  finding={f}
                  onSelectFile={onSelectFile}
                />
              ))
            )}
          </div>

          {/* Section 2: Suspicious Code & Scripts */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <TerminalSquare className="h-4 w-4 text-[#8ED6FF]" />
              <h5 className="font-display text-sm font-medium text-[#EAEBF0]">
                Suspicious code &amp; project scripts (
                {codeFindings.length + scriptFindings.length})
              </h5>
            </div>
            {codeFindings.length + scriptFindings.length === 0 ? (
              <p className="text-xs text-[#A1A6B5]">
                No risky code calls or suspicious lifecycle/workflow scripts
                matched in the inspected files.
              </p>
            ) : (
              [...scriptFindings, ...codeFindings].map((f, i) => (
                <FindingRow
                  key={`${f.rule_id}-${f.file_path}-${i}`}
                  finding={f}
                  onSelectFile={onSelectFile}
                />
              ))
            )}
          </div>

          {/* Section 3: Vulnerable Dependencies (OSV.dev) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-[#8ED6FF]" />
                <h5 className="font-display text-sm font-medium text-[#EAEBF0]">
                  Dependency advisories ({result.dependency_advisories.length})
                </h5>
              </div>
              <span className="font-mono text-[10px] text-[#A1A6B5]">
                {result.dependencies_checked} pinned dep(s) · OSV:{" "}
                {result.osv_status}
              </span>
            </div>

            {result.osv_status === "unavailable" && (
              <p className="rounded-lg border border-amber-400/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
                OSV.dev vulnerability service could not be reached. Source and
                script findings are still shown above.
              </p>
            )}

            {result.osv_status === "no_pinned_deps" && (
              <p className="text-xs text-[#A1A6B5]">
                No exact pinned Python (`==`) or npm versions found in the
                inspected manifests.
              </p>
            )}

            {result.osv_status === "checked" &&
              result.dependency_advisories.length === 0 && (
                <p className="text-xs text-[#A1A6B5]">
                  No known advisories reported by OSV.dev for the{" "}
                  {result.dependencies_checked} checked package version(s).
                </p>
              )}

            {result.dependency_advisories.map((adv) => (
              <div
                key={`${adv.id}-${adv.package_name}`}
                className="space-y-1.5 rounded-xl border border-[#8ED6FF]/16 bg-[#090C12]/90 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        SEVERITY_BADGE[adv.severity] ?? SEVERITY_BADGE.medium
                      }`}
                    >
                      {adv.severity}
                    </span>
                    <span className="font-mono text-xs font-medium text-[#EAEBF0]">
                      {adv.package_name}@{adv.declared_version} ({adv.ecosystem})
                    </span>
                    <span className="font-mono text-[10px] text-[#8ED6FF]">
                      {adv.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectFile?.(adv.file_path)}
                    className="font-mono text-[11px] text-[#FF62BA] hover:text-[#EAEBF0] cursor-pointer"
                  >
                    {adv.file_path}
                  </button>
                </div>
                <p className="text-xs text-[#E3E8EF]">{adv.summary}</p>
                {adv.recommended_upgrade && (
                  <p className="font-mono text-[11px] text-emerald-300/90">
                    Fixed version reported: {adv.recommended_upgrade} (advisory
                    indicator; confirm exploitability before upgrading)
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
