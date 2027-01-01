import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  Folder,
  Loader2,
  Search,
} from "lucide-react";
import { fetchFileContent, type RepoTreeNode } from "../../lib/api";
import { CodeBlock } from "./CodeBlock";

function findPreferredFile(nodes: RepoTreeNode[]): RepoTreeNode | null {
  // Prefer README at root before falling back to first leaf file
  const readme = nodes.find(
    (n) => n.type === "file" && n.name.toLowerCase().startsWith("readme")
  );
  if (readme) return readme;

  for (const node of nodes) {
    if (node.type === "file") return node;
    if (node.children) {
      const found = findPreferredFile(node.children);
      if (found) return found;
    }
  }
  return null;
}

function filterTreeNodes(nodes: RepoTreeNode[], query: string): RepoTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;

  const result: RepoTreeNode[] = [];
  for (const node of nodes) {
    if (node.type === "file") {
      if ((node.path ?? node.name).toLowerCase().includes(q)) {
        result.push(node);
      }
    } else if (node.children) {
      const filteredChildren = filterTreeNodes(node.children, q);
      if (
        filteredChildren.length > 0 ||
        node.name.toLowerCase().includes(q)
      ) {
        result.push({ ...node, children: filteredChildren });
      }
    }
  }
  return result;
}

interface FileExplorerProps {
  tree: RepoTreeNode[];
  owner: string;
  repo: string;
  defaultBranch: string;
  fileRequest?: { path: string } | null;
  onActiveFileChange?: (file: { path: string; content: string } | null) => void;
}

export function FileExplorer({
  tree,
  owner,
  repo,
  defaultBranch,
  fileRequest,
  onActiveFileChange,
}: FileExplorerProps) {
  const repoKey = `${owner}/${repo}@${defaultBranch}`;
  const [selectedPath, setSelectedPath] = useState<string | null>(() => {
    const first = findPreferredFile(tree);
    return first ? (first.path ?? first.name) : null;
  });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [filterQuery, setFilterQuery] = useState("");

  const [fileText, setFileText] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const reqSeqRef = useRef(0);
  const activeRepoRef = useRef(repoKey);

  // Reset cleanly whenever the analyzed repository changes
  useEffect(() => {
    activeRepoRef.current = repoKey;
    const preferred = findPreferredFile(tree);
    const nextPath = preferred ? (preferred.path ?? preferred.name) : null;
    setSelectedPath(nextPath);
    setFilterQuery("");
    setFileError(null);
    setFileNote(null);
    setFileText("");

    const initExpanded: Record<string, boolean> = {};
    tree.slice(0, 2).forEach((n) => {
      if (n.type === "folder") initExpanded[n.id] = true;
    });
    setExpanded(initExpanded);
    onActiveFileChange?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoKey, tree]);

  // Honor external selection requests (e.g. clicking a file inside ArchitectureGraph)
  useEffect(() => {
    if (!fileRequest) return;
    const requestedFilePath = fileRequest.path;
    setFilterQuery("");
    setSelectedPath(requestedFilePath);
    // Expand parent folders along the requested path
    const parts = requestedFilePath.split("/");
    if (parts.length > 1) {
      setExpanded((prev) => {
        const next = { ...prev };
        for (let i = 1; i < parts.length; i++) {
          next[parts.slice(0, i).join("/")] = true;
        }
        return next;
      });
    }
  }, [fileRequest]);

  // Race-condition-free file content fetch:
  // guarded by BOTH AbortController and monotonic request sequence ID.
  useEffect(() => {
    if (!selectedPath || !owner || !repo) return;

    const seq = ++reqSeqRef.current;
    const expectedRepo = repoKey;
    const controller = new AbortController();

    setLoadingFile(true);
    setCopied(false);
    setFileText("");
    onActiveFileChange?.(null);
    setFileError(null);
    setFileNote(null);

    fetchFileContent(owner, repo, selectedPath, defaultBranch, controller.signal)
      .then((res) => {
        if (
          controller.signal.aborted ||
          seq !== reqSeqRef.current ||
          activeRepoRef.current !== expectedRepo
        ) {
          return;
        }
        if (res.binary) {
          setFileText("");
          setFileNote(res.message ?? "Binary file preview is not supported.");
          onActiveFileChange?.(null);
        } else {
          setFileText(res.content);
          setFileNote(res.truncated ? "Showing first 120 KB of file." : null);
          onActiveFileChange?.({ path: res.path, content: res.content });
        }
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          seq !== reqSeqRef.current ||
          (err as { name?: string }).name === "AbortError"
        ) {
          return;
        }
        setFileText("");
        setFileError(
          err instanceof Error ? err.message : "Failed to load file content."
        );
        onActiveFileChange?.(null);
      })
      .finally(() => {
        if (!controller.signal.aborted && seq === reqSeqRef.current) {
          setLoadingFile(false);
        }
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPath, repoKey, owner, repo, defaultBranch]);

  const visibleTree = useMemo(
    () => filterTreeNodes(tree, filterQuery),
    [tree, filterQuery]
  );

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleCopy = async () => {
    if (!fileText) return;
    try {
      await navigator.clipboard.writeText(fileText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setFileNote("Clipboard access was denied. Select the code to copy it manually.");
    }
  };

  const renderNode = (node: RepoTreeNode, depth = 0) => {
    const isFolder = node.type === "folder";
    const isOpen = filterQuery.trim().length > 0 ? true : !!expanded[node.id];
    const nodePath = node.path ?? node.name;
    const isSelected = !isFolder && selectedPath === nodePath;

    return (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => (isFolder ? toggle(node.id) : setSelectedPath(nodePath))}
          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-mono text-xs transition-colors cursor-pointer ${
            isSelected
              ? "border border-[#8ED6FF]/40 bg-[#4CA8FF]/20 text-[#EAEBF0]"
              : "border border-transparent text-[#C7D0DC] hover:bg-[#141122] hover:text-[#EAEBF0]"
          }`}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
        >
          {isFolder ? (
            <>
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#A1A6B5]" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A1A6B5]" />
              )}
              <Folder className="h-3.5 w-3.5 shrink-0 text-[#FF62BA]" />
            </>
          ) : (
            <FileCode2 className="ml-4 h-3.5 w-3.5 shrink-0 text-[#8ED6FF]" />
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
      <div className="flex flex-col border-b border-[#8ED6FF]/15 pb-4 lg:col-span-5 lg:border-r lg:border-b-0 lg:pr-4 lg:pb-0">
        <p className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-[#8ED6FF] uppercase">
          Interactive File Explorer
        </p>

        <label className="relative mb-3 block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A6B5]" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter tree..."
            aria-label="Filter files in tree"
            className="w-full rounded-lg border border-[#A1A6B5]/25 bg-[#07060C] py-1.5 pr-2.5 pl-8 font-mono text-xs text-[#EAEBF0] placeholder:text-[#A1A6B5]/65 focus:border-[#8ED6FF] focus:outline-none"
          />
        </label>

        <div className="max-h-[380px] space-y-0.5 overflow-y-auto">
          {visibleTree.length === 0 ? (
            <p className="py-4 text-xs text-slate-400">
              {filterQuery
                ? `No files match "${filterQuery}".`
                : "This repository appears to be empty."}
            </p>
          ) : (
            visibleTree.map((node) => renderNode(node))
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col lg:col-span-7">
        {selectedPath ? (
          <div className="flex h-full flex-col space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="truncate font-mono text-xs font-semibold text-cyan-300">
                {selectedPath}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] text-cyan-200">
                  GitHub Live
                </span>
                {fileText && (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-cyan-300" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {loadingFile && (
              <div className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#8ED6FF]/16 bg-[#07060C] py-12 font-mono text-xs text-[#A1A6B5]">
                <Loader2 className="h-4 w-4 animate-spin text-[#8ED6FF]" />
                Loading file from GitHub…
              </div>
            )}

            {!loadingFile && fileError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-4 text-xs text-rose-200">
                {fileError}
              </div>
            )}

            {!loadingFile && !fileError && fileNote && (
              <p className="font-mono text-[11px] text-amber-200">{fileNote}</p>
            )}

            {!loadingFile && !fileError && fileText && (
              <CodeBlock code={fileText} filename={selectedPath} />
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Select a file from the explorer to inspect its source code.
          </p>
        )}
      </div>
    </div>
  );
}
