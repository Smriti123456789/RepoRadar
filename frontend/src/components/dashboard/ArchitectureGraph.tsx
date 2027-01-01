import { useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import { FileCode2, X } from "lucide-react";

interface RadarNodeData {
  category: string;
  title: string;
  detail: string;
  accent: "cyan" | "violet" | "blue";
  files?: string[];
  modulePath?: string;
  [key: string]: unknown;
}

function RadarNode({ data, selected }: NodeProps) {
  const nodeData = data as RadarNodeData;
  const labelColor =
    nodeData.accent === "cyan"
      ? "text-[#f5a3cc]"
      : nodeData.accent === "violet"
        ? "text-[#c4b5fd]"
        : "text-[#d8b4fe]";

  return (
    <div
      className={`min-w-[205px] cursor-pointer rounded-2xl border bg-[#231932] px-5 py-4 transition ${
        selected
          ? "border-[#f5a3cc]/70 ring-1 ring-[#f5a3cc]/40"
          : "border-[#d8b4fe]/18 hover:border-[#f5a3cc]/40"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-0 !bg-[#c4b5fd]"
      />
      <p className={`font-mono text-[10px] font-semibold tracking-[0.16em] uppercase ${labelColor}`}>
        {nodeData.category}
      </p>
      <p className="mt-1 font-display text-[15px] font-semibold text-[#f6f4fa]">
        {nodeData.title}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-[#9f96b3]">
        {nodeData.detail}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-0 !bg-[#f5a3cc]"
      />
    </div>
  );
}

interface ArchitectureGraphProps {
  heightClass?: string;
  interactive?: boolean;
  nodes: Node[];
  edges: Edge[];
  onSelectFile?: (path: string) => void;
}

export function ArchitectureGraph({
  heightClass = "h-[380px]",
  interactive = true,
  nodes,
  edges,
  onSelectFile,
}: ArchitectureGraphProps) {
  const nodeTypes = useMemo(() => ({ radarNode: RadarNode }), []);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const flow = useRef<ReactFlowInstance | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(() => {
      void flow.current?.fitView({ padding: 0.28 });
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const styledEdges = useMemo<Edge[]>(
    () =>
      edges.map((edge, idx) => ({
        ...edge,
        animated: true,
        style: {
          stroke: idx % 3 === 0 ? "#e6a682" : "#9db4e8",
          strokeWidth: 1.8,
          strokeDasharray: "6 6",
        },
      })),
    [edges]
  );

  const graphKey = useMemo(() => nodes.map((n) => n.id).join("|"), [nodes]);
  const selectedData = selectedNode?.data as RadarNodeData | undefined;

  return (
    <div className="space-y-3">
      <div
        ref={container}
        className={`w-full overflow-hidden rounded-2xl border border-[#d8b4fe]/14 bg-[#120e1b] ${
          interactive ? "" : "pointer-events-none"
        } ${heightClass}`}
      >
        <ReactFlow
          key={graphKey}
          defaultNodes={nodes}
          defaultEdges={styledEdges}
          onInit={instance => { flow.current = instance; }}
          minZoom={0.1}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.28 }}
          nodesDraggable={interactive}
          nodesConnectable={false}
          elementsSelectable={interactive}
          zoomOnScroll={false}
          preventScrolling={false}
          panOnDrag={interactive}
          onNodeClick={(_event, node) => {
            if (interactive) setSelectedNode(node);
          }}
        >
          <Background color="rgba(216, 180, 254, 0.08)" gap={24} size={1} />
          {interactive && <Controls showInteractive={false} />}
        </ReactFlow>
      </div>

      {/* Selected module inspector linking directly to real repository files */}
      {selectedData && (
        <div className="glass-panel rounded-2xl p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] tracking-wider text-[#f5a3cc] uppercase">
                {selectedData.category}
              </p>
              <h5 className="font-display text-sm font-semibold text-[#f6f4fa]">
                {selectedData.title} — {selectedData.detail}
              </h5>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              aria-label="Close module inspector"
              className="rounded-lg border border-[#d8b4fe]/20 p-1 text-[#9f96b3] hover:text-[#f6f4fa] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {selectedData.files && selectedData.files.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selectedData.files.map((filePath) => (
                <button
                  key={filePath}
                  type="button"
                  onClick={() => onSelectFile?.(filePath)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8b4fe]/18 bg-[#161022] px-2.5 py-1 font-mono text-[11px] text-[#e6dcf7] transition hover:border-[#f5a3cc]/50 hover:text-white cursor-pointer"
                >
                  <FileCode2 className="h-3 w-3 text-[#f5a3cc]" />
                  {filePath}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#9f96b3]">
              No direct files mapped to this node.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
