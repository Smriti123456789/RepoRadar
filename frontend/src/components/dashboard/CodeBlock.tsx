import { useMemo, type ReactNode } from "react";

interface CodeBlockProps {
  code: string;
  filename: string;
}

const KEYWORDS_BY_EXT: Record<string, Set<string>> = {
  py: new Set([
    "def", "class", "import", "from", "return", "if", "elif", "else", "for",
    "while", "try", "except", "finally", "with", "as", "async", "await", "pass",
    "raise", "yield", "lambda", "and", "or", "not", "in", "is", "True", "False",
    "None",
  ]),
  js: new Set([
    "import", "export", "from", "const", "let", "var", "function", "return",
    "if", "else", "for", "while", "try", "catch", "finally", "async", "await",
    "class", "extends", "new", "type", "interface", "true", "false", "null",
    "undefined", "default", "switch", "case", "break",
  ]),
};

function tokenizeLine(line: string, ext: string): ReactNode[] {
  const isPython = ext === "py";
  const isJs = ["js", "jsx", "ts", "tsx", "mjs", "cjs"].includes(ext);
  const isJson = ext === "json";
  const isMd = ext === "md";

  if (isMd) {
    if (/^\s*#{1,6}\s/.test(line)) {
      return [<span key="h" className="font-semibold text-cyan-200">{line}</span>];
    }
    return [<span key="t" className="text-slate-200">{line}</span>];
  }

  if (!isPython && !isJs && !isJson) {
    return [<span key="plain" className="text-slate-200">{line}</span>];
  }

  const trimmed = line.trimStart();
  if ((isPython && trimmed.startsWith("#")) || (isJs && trimmed.startsWith("//"))) {
    return [<span key="c" className="italic text-slate-500">{line}</span>];
  }

  const keywords = isPython ? KEYWORDS_BY_EXT.py : KEYWORDS_BY_EXT.js;
  const pattern = isPython
    ? /(#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
    : /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if ((isPython && token.startsWith("#")) || (isJs && token.startsWith("//"))) {
      nodes.push(<span key={idx++} className="italic text-slate-500">{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
      nodes.push(<span key={idx++} className="text-emerald-300/90">{token}</span>);
    } else if (/^\d/.test(token)) {
      nodes.push(<span key={idx++} className="text-amber-300/90">{token}</span>);
    } else if (!isJson && keywords.has(token)) {
      nodes.push(<span key={idx++} className="text-[#FF62BA]">{token}</span>);
    } else {
      nodes.push(token);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

/**
 * Lightweight, XSS-safe React token syntax highlighter (no dangerouslySetInnerHTML).
 */
export function CodeBlock({ code, filename }: CodeBlockProps) {
  const ext = useMemo(() => {
    const parts = filename.toLowerCase().split(".");
    return parts.length > 1 ? parts[parts.length - 1] : "";
  }, [filename]);

  const lines = useMemo(() => code.split("\n"), [code]);

  return (
    <pre className="max-h-[380px] overflow-auto rounded-xl border border-[#8ED6FF]/16 bg-[#07060C] p-3.5 font-mono text-[11px] leading-relaxed text-[#EAEBF0]">
      <code>
        {lines.map((line, i) => (
          <div key={i} className="flex">
            <span className="mr-4 inline-block w-8 shrink-0 select-none text-right text-slate-600">
              {i + 1}
            </span>
            <span className="whitespace-pre">{tokenizeLine(line, ext)}</span>
          </div>
        ))}
      </code>
    </pre>
  );
}
