import type { Edge, Node } from "@xyflow/react";

export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://127.0.0.1:8002/api/v1";

export interface RepoTreeNode {
  id: string;
  name: string;
  path?: string;
  type: "folder" | "file";
  size?: number;
  children?: RepoTreeNode[];
}

export interface LanguageSlice {
  name: string;
  percent: number;
  color: string;
  bytes?: number;
}

export interface QualityCardItem {
  title: string;
  score: string;
  status: string;
  detail: string;
  method?: string;
}

export interface ContributorItem {
  login: string;
  contributions: number;
  avatar_url?: string | null;
  html_url?: string | null;
}

export interface FunctionMetric {
  name: string;
  path: string;
  line: number;
  length: number;
  branch_score: number;
}

export interface CodeAnalysisSummary {
  python_files_parsed: number;
  jsts_files_scanned: number;
  classes_found: number;
  functions_analyzed: number;
  complex_functions: FunctionMetric[];
  top_functions: FunctionMetric[];
  external_dependencies: { name: string; count: number }[];
  internal_edges: { source: string; target: string }[];
  file_imports: Record<string, string[]>;
}

export interface RepoAnalysis {
  repository: {
    owner: string;
    name: string;
    full_name: string;
    description: string;
    html_url: string;
    default_branch: string;
    primary_language: string;
    stars: number;
    forks: number;
    open_issues: number;
    updated_at: string | null;
    is_private: boolean;
    empty: boolean;
  };
  contributors: ContributorItem[];
  stats: {
    files: number;
    folders: number;
    languages: number;
    modules: number;
    large_files: number;
    test_files: number;
  };
  languages: LanguageSlice[];
  quality_cards: QualityCardItem[];
  code_analysis: CodeAnalysisSummary;
  key_files: string[];
  doc_files: string[];
  large_files: { path: string; size: number }[];
  top_directories: { name: string; files: number }[];
  file_tree: RepoTreeNode[];
  tree_truncated: boolean;
  architecture: {
    nodes: Node[];
    edges: Edge[];
  };
  flat_files: { path: string; size: number }[];
}

export interface FileContentResponse {
  path: string;
  size: number;
  content: string;
  truncated: boolean;
  binary: boolean;
  message?: string;
}

export interface AiAnswerResponse {
  answer: string;
  model: string;
  references: string[];
}

export interface IntegrationStatus {
  github_token_configured: boolean;
  ai_configured: boolean;
  ai_model: string;
}

export interface AnalysisStageEvent {
  stage: string;
  detail: string;
}

export async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
  } catch (err) {
    if (options.signal?.aborted) throw err;
    throw new Error(
      `Cannot reach RepoRadar backend at ${API_BASE}.`
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON error response
  }

  if (!response.ok) {
    const detail =
      payload &&
      typeof payload === "object" &&
      "detail" in payload &&
      typeof (payload as { detail: unknown }).detail === "string"
        ? (payload as { detail: string }).detail
        : `Request failed with HTTP ${response.status}.`;
    throw new Error(detail);
  }

  return payload as T;
}

export function fetchIntegrationStatus(
  signal?: AbortSignal
): Promise<IntegrationStatus> {
  return requestJson<IntegrationStatus>("/repos/status", { signal });
}

export function analyzeRepo(
  url: string,
  signal?: AbortSignal
): Promise<RepoAnalysis> {
  return requestJson<RepoAnalysis>("/repos/analyze", {
    method: "POST",
    body: JSON.stringify({ url }),
    signal,
  });
}

/**
 * Stream real backend analysis stage updates via Server-Sent Events.
 * Emits only actual completed/active backend stages (no fake percentages).
 */
export async function analyzeRepoStream(
  url: string,
  onStage: (event: AnalysisStageEvent) => void,
  signal?: AbortSignal
): Promise<RepoAnalysis> {
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE}/repos/analyze/stream?url=${encodeURIComponent(url)}`,
      { method: "GET", signal, credentials: "include" }
    );
  } catch (err) {
    if ((err as { name?: string }).name === "AbortError") throw err;
    throw new Error(
      `Cannot reach RepoRadar backend at ${API_BASE}.`
    );
  }

  if (!response.ok || !response.body) {
    throw new Error(`Analysis stream failed with HTTP ${response.status}.`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let finalResult: RepoAnalysis | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      const jsonText = line.slice(5).trim();
      if (!jsonText) continue;

      let event: {
        type: string;
        stage?: string;
        detail?: string;
        data?: RepoAnalysis;
      };
      try {
        event = JSON.parse(jsonText);
      } catch {
        continue;
      }

      if (event.type === "stage" && event.stage && event.detail) {
        onStage({ stage: event.stage, detail: event.detail });
      } else if (event.type === "error") {
        throw new Error(event.detail || "Repository analysis failed.");
      } else if (event.type === "result" && event.data) {
        finalResult = event.data;
      }
    }
  }

  if (!finalResult) {
    throw new Error("Analysis stream ended without returning repository data.");
  }
  return finalResult;
}

export function fetchFileContent(
  owner: string,
  repo: string,
  path: string,
  ref?: string,
  signal?: AbortSignal
): Promise<FileContentResponse> {
  return requestJson<FileContentResponse>("/repos/file", {
    method: "POST",
    body: JSON.stringify({ owner, repo, path, ref }),
    signal,
  });
}

export function askRepoAi(
  question: string,
  analysis: RepoAnalysis,
  activeFile?: { path: string; content: string } | null,
  signal?: AbortSignal
): Promise<AiAnswerResponse> {
  return requestJson<AiAnswerResponse>("/repos/ask", {
    method: "POST",
    body: JSON.stringify({
      question,
      repo_context: {
        full_name: analysis.repository.full_name,
        description: analysis.repository.description,
        primary_language: analysis.repository.primary_language,
        top_directories: analysis.top_directories.slice(0, 12),
        key_files: analysis.key_files.slice(0, 12),
        large_files: analysis.large_files.slice(0, 8),
        flat_files: analysis.flat_files.slice(0, 60),
      },
      active_file_path: activeFile?.path ?? null,
      active_file_excerpt: activeFile?.content.slice(0, 4000) ?? null,
    }),
    signal,
  });
}

export interface SecurityFinding {
  rule_id: string;
  category: "secret" | "suspicious_code" | "suspicious_script";
  severity: "critical" | "high" | "medium" | "low" | "info";
  confidence: "high" | "medium" | "low";
  file_path: string;
  line_number: number | null;
  redacted_evidence: string;
  explanation: string;
  recommended_action: string;
  detection_method: string;
}

export interface DependencyAdvisory {
  id: string;
  package_name: string;
  ecosystem: string;
  declared_version: string;
  file_path: string;
  summary: string;
  severity: string;
  recommended_upgrade: string | null;
}

export interface SecurityScanResult {
  repository: {
    owner: string;
    name: string;
    full_name: string;
    default_branch: string;
    html_url: string;
  };
  disclaimer: string;
  coverage: {
    total_files_discovered: number;
    files_inspected: number;
    files_skipped: number;
    coverage_percent: number;
    bytes_inspected: number;
    scan_complete: boolean;
    tree_truncated: boolean;
    rate_limited: boolean;
    skip_reasons: Record<string, number>;
  };
  severity_counts: Record<"critical" | "high" | "medium" | "low" | "info", number>;
  findings: SecurityFinding[];
  dependency_advisories: DependencyAdvisory[];
  dependencies_checked: number;
  osv_status: "checked" | "unavailable" | "no_pinned_deps";
}

export function scanRepoSecurity(
  url: string,
  maxFiles = 40,
  ref?: string,
  signal?: AbortSignal
): Promise<SecurityScanResult> {
  return requestJson<SecurityScanResult>("/security/scan", {
    method: "POST",
    body: JSON.stringify({ url, max_files: maxFiles, ref }),
    signal,
  });
}

export interface EzraHistoryMessage {
  role: "user" | "model";
  text: string;
}

export function askEzra(
  message: string,
  history: EzraHistoryMessage[],
  signal?: AbortSignal
): Promise<{ reply: string; model: string }> {
  return requestJson<{ reply: string; model: string }>("/ezra/chat", {
    method: "POST",
    body: JSON.stringify({ message, history: history.slice(-10) }),
    signal,
  });
}
