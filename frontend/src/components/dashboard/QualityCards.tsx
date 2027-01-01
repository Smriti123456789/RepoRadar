import { Activity, Layers, ShieldCheck } from "lucide-react";
import type { QualityCardItem } from "../../lib/api";

const ICONS = [Layers, ShieldCheck, Activity];

interface QualityCardsProps {
  cards: QualityCardItem[];
}

export function QualityCards({ cards }: QualityCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((card, index) => {
        const Icon = ICONS[index % ICONS.length];
        return (
          <div
            key={card.title}
            className="glass-panel flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-4 w-4 text-[#8ED6FF]" />
                <span className="rounded-full border border-[#FF2E9F]/30 bg-[#FF2E9F]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#FF62BA]">
                  {card.status}
                </span>
              </div>
              <p className="mt-3 text-xs font-medium text-slate-400">
                {card.title}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {card.score}
              </p>
              <p className="mt-2.5 break-words text-xs leading-relaxed text-slate-300">
                {card.detail}
              </p>
            </div>
            {card.method && (
              <p className="mt-3 border-t border-slate-800/80 pt-2.5 font-mono text-[10px] leading-relaxed text-slate-500">
                Basis: {card.method}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
