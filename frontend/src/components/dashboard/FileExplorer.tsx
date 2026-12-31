import { useState } from "react";
import { ChevronDown, ChevronRight, FileCode2, Folder } from "lucide-react";
import { SAMPLE_FILE_TREE, type ExplorerNode } from "../../lib/sampleData";

function findFirstFile(nodes: ExplorerNode[]): ExplorerNode | null {
  for (const node of nodes) {
    if (node.type === "file") return node;
    if (node.children) {
      const found = findFirstFile(node.children);
      if (found) return found;
    }
  }
  return null;
}

export function FileExplorer() {
  const [selected, setSelected] = useState<ExplorerNode | null>(() =>
    findFirstFile(SAMPLE_FILE_TREE)
  );
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    "root-backend": true,
    "be-auth": true,
    "be-services": true,
    "root-frontend": true,
    "root-db": false,
  });

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderNode = (node: ExplorerNode, depth = 0) => {
    const isFolder = node.type === "folder";
    const isOpen = !!expanded[node.id];
    const isSelected = selected?.id === node.id;

    return (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => (isFolder ? toggle(node.id) : setSelected(node))}
          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
            isSelected
              ? "bg-violet-500/20 text-cyan-200 border border-violet-400/30"
              : "text-slate-300 hover:bg-slate-800/60"
          }`}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
        >
          {isFolder ? (
            <>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              )}
              <Folder className="h-3.5 w-3.5 text-violet-400" />
            </>
          ) : (
            <FileCode2 className="ml-4 h-3.5 w-3.5 text-cyan-400" />
          )}
          <span className="truncate">{node.name}</span>
        </button>

        {isFolder && isOpen && node.children && (
          <div>
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="glass-panel grid gap-4 rounded-2xl p-5 lg:grid-cols-12">
      <div className="space-y-1 border-b border-violet-500/15 pb-4 lg:col-span-5 lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0">
        <p className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
          Interactive File Explorer
        </p>
        {SAMPLE_FILE_TREE.map((node) => renderNode(node))}
      </div>

      <div className="flex flex-col justify-between lg:col-span-7">
        {selected ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-cyan-300">
                {selected.name}
              </span>
              <span className="rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] text-violet-200">
                Sample Preview
              </span>
            </div>
            {selected.summary && (
              <p className="text-xs leading-relaxed text-slate-300">
                {selected.summary}
              </p>
            )}
            {selected.snippet && (
              <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050610] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
                {selected.snippet}
              </pre>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Select a file to inspect its sample summary.
          </p>
        )}
      </div>
    </div>
  );
}
