import { Activity, ShieldCheck, Layers } from "lucide-react";
import { CODE_QUALITY_CARDS } from "../../lib/sampleData";

const ICONS = [Layers, ShieldCheck, Activity];

export function QualityCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CODE_QUALITY_CARDS.map((card, index) => {
        const Icon = ICONS[index % ICONS.length];
        return (
          <div
            key={card.title}
            className="glass-panel flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <Icon className="h-4 w-4 text-cyan-300" />
                <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-medium text-violet-200">
                  {card.status}
                </span>
              </div>
              <p className="mt-3 text-xs font-medium text-slate-400">
                {card.title}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {card.score}
              </p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {card.detail}
            </p>
          </div>
        );
      })}
    </div>
  );
}
