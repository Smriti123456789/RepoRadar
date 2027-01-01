import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Bot,
  Loader2,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { askRepoAi, type RepoAnalysis } from "../../lib/api";

interface AiAssistantPreviewProps {
  analysis: RepoAnalysis;
  activeFile: { path: string; content: string } | null;
  aiConfigured: boolean | null;
  onSelectFile?: (path: string) => void;
}

export function AiAssistantPreview({
  analysis,
  activeFile,
  aiConfigured,
  onSelectFile,
}: AiAssistantPreviewProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Live AI state
  const [question, setQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [liveAnswer, setLiveAnswer] = useState<{
    question: string;
    answer: string;
    model: string;
    references: string[];
  } | null>(null);

  // Honest substring path filter (never labeled semantic search)
  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const files = analysis.flat_files;
    const matches = q
      ? files.filter((f) => f.path.toLowerCase().includes(q))
      : files;
    return matches.slice(0, 12);
  }, [analysis.flat_files, searchQuery]);

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 2) {
      setAiError("Please enter a question.");
      return;
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const res = await askRepoAi(trimmed, analysis, activeFile);
      setLiveAnswer({
        question: trimmed,
        answer: res.answer,
        model: res.model,
        references: res.references,
      });
      setQuestion("");
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : "Unable to reach AI backend."
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Grounded AI Code Assistant (backend-only Gemini) */}
      <div className="glass-panel flex flex-col justify-between rounded-2xl p-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#8ED6FF]" />
              <h4 className="font-display text-sm font-semibold text-[#EAEBF0]">
                AI Code Assistant
              </h4>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                aiConfigured
                  ? "border-[#8ED6FF]/35 bg-[#4CA8FF]/15 text-[#8ED6FF]"
                  : "border-[#FF2E9F]/35 bg-[#FF2E9F]/10 text-[#FF62BA]"
              }`}
            >
              {aiConfigured === true
                ? "Gemini Connected"
                : aiConfigured === false
                  ? "API Key Required"
                  : "Checking Backend"}
            </span>
          </div>

          <form onSubmit={handleAsk} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ask about ${analysis.repository.full_name}...`}
                aria-label="Ask AI about this repository"
                className="flex-1 rounded-xl border border-[#8ED6FF]/25 bg-[#07060C] px-3.5 py-2.5 text-xs text-[#EAEBF0] placeholder:text-[#A1A6B5]/70 focus:border-[#8ED6FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8ED6FF]/45 bg-[#4CA8FF]/25 px-4 py-2 text-xs font-medium text-[#EAEBF0] transition hover:border-[#FF2E9F]/60 hover:bg-[#4CA8FF]/40 disabled:opacity-50 cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Ask
              </button>
            </div>

            {aiError && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-950/25 p-3 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {liveAnswer && (
              <div className="space-y-3 rounded-xl border border-[#8ED6FF]/16 bg-[#07060C] p-4">
                <div className="rounded-lg border border-[#FF2E9F]/25 bg-[#FF2E9F]/10 px-3.5 py-2.5">
                  <p className="font-mono text-[10px] text-[#FF62BA] uppercase">
                    You
                  </p>
                  <p className="mt-1 text-xs text-[#EAEBF0]">
                    {liveAnswer.question}
                  </p>
                </div>
                <div className="rounded-lg border border-[#8ED6FF]/25 bg-[#4CA8FF]/15 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#8ED6FF] uppercase">
                      <Sparkles className="h-3 w-3" />
                      RepoRadar AI
                    </span>
                    <span className="font-mono text-[10px] text-[#A1A6B5]">
                      {liveAnswer.model}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                    {liveAnswer.answer}
                  </p>
                </div>
              </div>
            )}

            {!liveAnswer && !aiError && (
              <p className="text-xs leading-relaxed text-slate-400">
                Questions are sent strictly to the FastAPI backend and grounded
                in{" "}
                <span className="font-mono text-slate-200">
                  {analysis.repository.full_name}
                </span>
                {activeFile ? (
                  <>
                    {" "}
                    and currently open{" "}
                    <span className="font-mono text-cyan-300">
                      {activeFile.path}
                    </span>
                  </>
                ) : null}
                . If `GEMINI_API_KEY` is missing in `backend/.env`, an explicit
                setup error is shown instead of fabricated text.
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Honest Repository File Path Search */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-cyan-300" />
            <h4 className="font-display text-sm font-semibold text-white">
              Repository File Search
            </h4>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Path substring filter ({analysis.flat_files.length} indexed)
          </span>
        </div>

        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter file paths (e.g. README, api, test)..."
            aria-label="Filter repository file paths"
            className="w-full rounded-xl border border-[#8ED6FF]/25 bg-[#07060C] py-2.5 pr-3 pl-9 text-xs text-[#EAEBF0] placeholder:text-[#A1A6B5]/70 focus:border-[#8ED6FF] focus:outline-none"
          />
        </label>

        <div className="mt-3 max-h-[280px] space-y-1.5 overflow-y-auto">
          {filteredFiles.map((file) => {
            const filename = file.path.split("/").pop() ?? file.path;
            const kb = Math.max(0.1, file.size / 1024).toFixed(1);
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => onSelectFile?.(file.path)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2 text-left transition hover:border-cyan-400/40 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-medium text-cyan-200">
                    {filename}
                  </p>
                  <p className="truncate font-mono text-[10px] text-slate-400">
                    {file.path}
                  </p>
                </div>
                <span className="shrink-0 rounded bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {kb} KB
                </span>
              </button>
            );
          })}
          {filteredFiles.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-500">
              No file paths match &ldquo;{searchQuery}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
