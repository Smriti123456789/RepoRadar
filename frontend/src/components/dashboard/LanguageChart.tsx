import { LANGUAGE_DISTRIBUTION } from "../../lib/sampleData";

export function LanguageChart() {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-display text-sm font-semibold text-white">
          Language Distribution
        </h4>
        <span className="font-mono text-[11px] text-slate-400">
          12 languages (sample)
        </span>
      </div>

      {/* Stacked bar */}
      <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-900">
        {LANGUAGE_DISTRIBUTION.map((lang) => (
          <div
            key={lang.name}
            className={`${lang.color} transition-all`}
            style={{ width: `${lang.percent}%` }}
            title={`${lang.name}: ${lang.percent}%`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {LANGUAGE_DISTRIBUTION.map((lang) => (
          <div
            key={lang.name}
            className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
          >
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${lang.color}`} />
              <span className="text-slate-200">{lang.name}</span>
            </div>
            <span className="font-mono text-slate-400">{lang.percent}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
