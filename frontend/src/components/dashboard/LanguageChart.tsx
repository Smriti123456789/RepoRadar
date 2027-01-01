import type { LanguageSlice } from "../../lib/api";

interface LanguageChartProps {
  languages: LanguageSlice[];
  totalLanguages: number;
}

export function LanguageChart({
  languages,
  totalLanguages,
}: LanguageChartProps) {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-display text-sm font-semibold text-white">
          Language Distribution
        </h4>
        <span className="font-mono text-[11px] text-slate-400">
          {totalLanguages} language(s) detected by GitHub byte count
        </span>
      </div>

      {languages.length === 0 ? (
        <p className="py-4 text-xs text-slate-400">
          No language byte metrics reported for this repository.
        </p>
      ) : (
        <>
          <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-900">
            {languages.map((lang) => (
              <div
                key={lang.name}
                className={`${lang.color} transition-all`}
                style={{ width: `${Math.max(lang.percent, 0.5)}%` }}
                title={`${lang.name}: ${lang.percent}%`}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {languages.map((lang) => (
              <div
                key={lang.name}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${lang.color}`}
                  />
                  <span className="truncate text-slate-200">{lang.name}</span>
                </div>
                <span className="font-mono text-slate-400">{lang.percent}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
