import { FileCode2 } from "lucide-react";
import type { ChaosWindowItem } from "../../lib/sampleData";

interface FloatingCodeWindowProps {
  item: ChaosWindowItem;
  className?: string;
}

export function FloatingCodeWindow({
  item,
  className = "",
}: FloatingCodeWindowProps) {
  const depthStyle =
    item.layer === "fg"
      ? "z-30 border-cyan-400/35 shadow-[0_18px_48px_rgba(4,6,20,0.85)]"
      : item.layer === "mid"
        ? "z-20 border-violet-400/25 opacity-90"
        : "z-10 border-slate-700/40 opacity-70 blur-[0.4px]";

  return (
    <div
      className={`glass-panel w-64 sm:w-72 rounded-xl border p-3 text-left ${depthStyle} ${className}`}
      style={{
        top: item.initialPos.top,
        left: item.initialPos.left,
        transform: `rotate(${item.initialPos.rotate}deg)`,
      }}
    >
      <div className="mb-2 flex items-center justify-between border-b border-violet-500/15 pb-1.5">
        <div className="flex items-center gap-1.5 truncate">
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          <span className="truncate font-mono text-[11px] font-medium text-slate-200">
            {item.filename}
          </span>
        </div>
        <span className="font-mono text-[10px] text-violet-300/80">
          {item.folder}
        </span>
      </div>
      <pre className="overflow-hidden font-mono text-[10px] leading-relaxed text-slate-400">
        {item.lines.join("\n")}
      </pre>
    </div>
  );
}
