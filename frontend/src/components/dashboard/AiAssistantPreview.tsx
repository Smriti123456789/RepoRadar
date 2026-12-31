import { useMemo, useState } from "react";
import { Bot, FileCode2, Search, Sparkles } from "lucide-react";
import { AI_QA_PRESETS, SEMANTIC_SEARCH_ITEMS } from "../../lib/sampleData";

export function AiAssistantPreview() {
  const [activePresetId, setActivePresetId] = useState(AI_QA_PRESETS[0].id);
  const [searchQuery, setSearchQuery] = useState("");

  const activeQa =
    AI_QA_PRESETS.find((item) => item.id === activePresetId) ?? AI_QA_PRESETS[0];

  const filteredSymbols = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEMANTIC_SEARCH_ITEMS;
    return SEMANTIC_SEARCH_ITEMS.filter(
      (item) =>
        item.symbol.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* AI Assistant Preview */}
      <div className="glass-panel flex flex-col justify-between rounded-2xl p-5">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-violet-300" />
              <h4 className="font-display text-sm font-semibold text-white">
                AI Code Assistant Preview
              </h4>
            </div>
            <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-medium text-cyan-300">
              Simulated Demo
            </span>
          </div>

          {/* Preset question pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            {AI_QA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActivePresetId(preset.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                  preset.id === activeQa.id
                    ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                }`}
              >
                {preset.question}
              </button>
            ))}
          </div>

          {/* Chat exchange */}
          <div className="space-y-3 rounded-xl border border-slate-800/80 bg-[#050610] p-4">
            <div className="rounded-lg border border-violet-500/20 bg-violet-950/25 px-3.5 py-2.5">
              <p className="font-mono text-[10px] text-violet-300 uppercase">
                User
              </p>
              <p className="mt-1 text-xs text-slate-100">{activeQa.question}</p>
            </div>

            <div className="rounded-lg border border-cyan-500/25 bg-cyan-950/15 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-cyan-300" />
                <p className="font-mono text-[10px] text-cyan-300 uppercase">
                  RepoRadar
                </p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {activeQa.answer}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {activeQa.references.map((ref) => (
                  <span
                    key={ref}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] text-cyan-200"
                  >
                    <FileCode2 className="h-3 w-3 text-violet-300" />
                    {ref}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Semantic Search Preview */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-cyan-300" />
            <h4 className="font-display text-sm font-semibold text-white">
              Semantic Code Search Preview
            </h4>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Sample Vector Index
          </span>
        </div>

        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter sample symbols (e.g. auth, graph, ingest)..."
            className="w-full rounded-xl border border-violet-500/25 bg-[#050610] py-2.5 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
          />
        </label>

        <div className="mt-3 space-y-2">
          {filteredSymbols.map((item) => (
            <div
              key={item.path}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-medium text-cyan-200">
                  {item.symbol}
                </p>
                <p className="truncate font-mono text-[10px] text-slate-400">
                  {item.path}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="rounded bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-200">
                  {item.tag}
                </span>
                <p className="mt-1 font-mono text-[10px] text-cyan-300/80">
                  {item.match}
                </p>
              </div>
            </div>
          ))}
          {filteredSymbols.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-500">
              No sample symbols match "{searchQuery}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
