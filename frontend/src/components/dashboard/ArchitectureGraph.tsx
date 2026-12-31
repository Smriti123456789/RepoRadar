import { useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type NodeProps,
} from "@xyflow/react";
import { ARCHITECTURE_EDGES, ARCHITECTURE_NODES } from "../../lib/sampleData";

interface RadarNodeData {
  category: string;
  title: string;
  detail: string;
  accent: "cyan" | "violet" | "blue";
  [key: string]: unknown;
}

function RadarNode({ data }: NodeProps) {
  const nodeData = data as RadarNodeData;
  const accentStyles =
    nodeData.accent === "cyan"
      ? "border-cyan-400/50 shadow-[0_0_26px_rgba(34,211,238,0.22)] text-cyan-300"
      : nodeData.accent === "violet"
        ? "border-violet-400/50 shadow-[0_0_26px_rgba(139,92,246,0.24)] text-violet-300"
        : "border-blue-400/50 shadow-[0_0_26px_rgba(59,130,246,0.22)] text-blue-300";

  return (
    <div
      className={`min-w-[195px] rounded-xl border bg-[#090b1a]/95 px-4 py-3 backdrop-blur-md ${accentStyles}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-0 !bg-cyan-400"
      />
      <p className="font-mono text-[10px] font-semibold tracking-[0.18em] uppercase">
        {nodeData.category}
      </p>
      <p className="mt-0.5 font-display text-sm font-bold text-white">
        {nodeData.title}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-slate-400">
        {nodeData.detail}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-0 !bg-violet-400"
      />
    </div>
  );
}

interface ArchitectureGraphProps {
  heightClass?: string;
  interactive?: boolean;
}

export function ArchitectureGraph({
  heightClass = "h-[360px]",
  interactive = true,
}: ArchitectureGraphProps) {
  const nodeTypes = useMemo(() => ({ radarNode: RadarNode }), []);

  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-violet-500/25 bg-[#060713]/90 ${
        interactive ? "" : "pointer-events-none"
      } ${heightClass}`}
    >
      <ReactFlow
        nodes={ARCHITECTURE_NODES}
        edges={ARCHITECTURE_EDGES}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        nodesDraggable={interactive}
        nodesConnectable={false}
        elementsSelectable={interactive}
        zoomOnScroll={false}
        preventScrolling={false}
        panOnDrag={interactive}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(139, 92, 246, 0.14)" gap={24} size={1} />
        {interactive && <Controls showInteractive={false} />}
      </ReactFlow>
    </div>
  );
}
