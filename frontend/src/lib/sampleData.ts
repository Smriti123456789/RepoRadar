import type { Edge, Node } from "@xyflow/react";

export const SAMPLE_REPO_FOLDERS = [
  "project/",
  "  backend/",
  "  frontend/",
  "  components/",
  "  services/",
  "  controllers/",
  "  middleware/",
  "  models/",
  "  utils/",
  "  config/",
  "  tests/",
  "  database/",
  "  documentation/",
];

export interface ChaosWindowItem {
  id: string;
  filename: string;
  folder: string;
  lines: string[];
  layer: "bg" | "mid" | "fg";
  initialPos: { top: string; left: string; rotate: number };
}

export const CHAOS_WINDOWS: ChaosWindowItem[] = [
  {
    id: "win-1",
    filename: "auth_middleware.py",
    folder: "backend/middleware/",
    layer: "fg",
    initialPos: { top: "14%", left: "6%" , rotate: -5 },
    lines: [
      "async def verify_session_token(req: Request):",
      "  token = req.headers.get('Authorization')",
      "  if not token: raise HTTPException(401)",
      "  return await decode_jwt_claims(token)",
    ],
  },
  {
    id: "win-2",
    filename: "RepositoryGraph.tsx",
    folder: "frontend/components/",
    layer: "fg",
    initialPos: { top: "18%", left: "62%", rotate: 4 },
    lines: [
      "export function RepositoryGraph({ edges }) {",
      "  const layout = useMemo(() => dagre(edges), [edges]);",
      "  return <ReactFlow nodes={layout.nodes} />;",
      "}",
    ],
  },
  {
    id: "win-3",
    filename: "session_service.py",
    folder: "backend/services/",
    layer: "mid",
    initialPos: { top: "48%", left: "8%", rotate: 3 },
    lines: [
      "class SessionService:",
      "  def rotate_refresh_key(self, user_id: str):",
      "    return self.repo.upsert_key(user_id)",
    ],
  },
  {
    id: "win-4",
    filename: "pool_config.py",
    folder: "database/config/",
    layer: "mid",
    initialPos: { top: "54%", left: "66%", rotate: -4 },
    lines: [
      "ENGINE_ARGS = {'pool_size': 24, 'max_overflow': 12}",
      "async_session = sessionmaker(bind=engine)",
    ],
  },
  {
    id: "win-5",
    filename: "ast_parser.py",
    folder: "backend/utils/",
    layer: "bg",
    initialPos: { top: "28%", left: "26%", rotate: -2 },
    lines: [
      "def extract_imports(tree: ast.AST) -> list[str]:",
      "  return [n.module for n in ast.walk(tree)]",
    ],
  },
  {
    id: "win-6",
    filename: "useRepoStream.ts",
    folder: "frontend/hooks/",
    layer: "bg",
    initialPos: { top: "68%", left: "34%", rotate: 5 },
    lines: [
      "const [chunks, setChunks] = useState<FileNode[]>([]);",
      "useEffect(() => subscribeRepoEvents(repoId), [repoId]);",
    ],
  },
  {
    id: "win-7",
    filename: "rate_limiter.py",
    folder: "backend/controllers/",
    layer: "mid",
    initialPos: { top: "36%", left: "72%", rotate: 6 },
    lines: [
      "WINDOW_SECONDS = 60",
      "if bucket.remaining <= 0: raise RateLimitError()",
    ],
  },
  {
    id: "win-8",
    filename: "schema_migrations.sql",
    folder: "database/",
    layer: "bg",
    initialPos: { top: "74%", left: "14%", rotate: -3 },
    lines: [
      "CREATE INDEX idx_modules_repo_id ON modules(repo_id);",
      "ALTER TABLE symbols ADD COLUMN vector_id UUID;",
    ],
  },
];

export const ARCHITECTURE_NODES: Node[] = [
  {
    id: "frontend",
    position: { x: 40, y: 40 },
    data: {
      category: "FRONTEND",
      title: "React",
      detail: "UI Shell, Interactive Graph & Explorer",
      accent: "cyan",
    },
    type: "radarNode",
  },
  {
    id: "backend",
    position: { x: 320, y: 40 },
    data: {
      category: "BACKEND",
      title: "FastAPI",
      detail: "Async Ingestion & Analysis API",
      accent: "violet",
    },
    type: "radarNode",
  },
  {
    id: "database",
    position: { x: 600, y: 40 },
    data: {
      category: "DATABASE",
      title: "PostgreSQL",
      detail: "Metadata, AST Index & Graph Store",
      accent: "blue",
    },
    type: "radarNode",
  },
  {
    id: "dependencies",
    position: { x: 40, y: 200 },
    data: {
      category: "DEPENDENCIES",
      title: "Connected modules",
      detail: "Cross-file import & call graph",
      accent: "blue",
    },
    type: "radarNode",
  },
  {
    id: "architecture",
    position: { x: 320, y: 200 },
    data: {
      category: "ARCHITECTURE",
      title: "Visual relationships",
      detail: "Layered service boundaries",
      accent: "cyan",
    },
    type: "radarNode",
  },
  {
    id: "insights",
    position: { x: 600, y: 200 },
    data: {
      category: "CODE INSIGHTS",
      title: "Complexity & maintainability",
      detail: "Hotspots, coupling & test coverage",
      accent: "violet",
    },
    type: "radarNode",
  },
];

export const ARCHITECTURE_EDGES: Edge[] = [
  {
    id: "e-fe-be",
    source: "frontend",
    target: "backend",
    animated: true,
    style: { stroke: "#22d3ee", strokeWidth: 2 },
  },
  {
    id: "e-be-db",
    source: "backend",
    target: "database",
    animated: true,
    style: { stroke: "#8b5cf6", strokeWidth: 2 },
  },
  {
    id: "e-fe-dep",
    source: "frontend",
    target: "dependencies",
    animated: true,
    style: { stroke: "#38bdf8", strokeWidth: 1.75 },
  },
  {
    id: "e-be-arch",
    source: "backend",
    target: "architecture",
    animated: true,
    style: { stroke: "#a855f7", strokeWidth: 2 },
  },
  {
    id: "e-db-ins",
    source: "database",
    target: "insights",
    animated: true,
    style: { stroke: "#60a5fa", strokeWidth: 1.75 },
  },
  {
    id: "e-dep-arch",
    source: "dependencies",
    target: "architecture",
    animated: true,
    style: { stroke: "#22d3ee", strokeWidth: 2 },
  },
  {
    id: "e-arch-ins",
    source: "architecture",
    target: "insights",
    animated: true,
    style: { stroke: "#8b5cf6", strokeWidth: 2 },
  },
];

export const DASHBOARD_STATS = [
  { label: "Files", value: "847", hint: "Sample indexed files" },
  { label: "Languages", value: "12", hint: "Detected ecosystems" },
  { label: "Modules", value: "64", hint: "Logical boundaries" },
  { label: "Complex Functions", value: "37", hint: "Cyclomatic > 12" },
];

export const LANGUAGE_DISTRIBUTION = [
  { name: "Python", percent: 48, color: "bg-violet-500" },
  { name: "TypeScript", percent: 29, color: "bg-cyan-400" },
  { name: "SQL", percent: 11, color: "bg-blue-500" },
  { name: "Shell / Docker", percent: 7, color: "bg-purple-400" },
  { name: "Other (8)", percent: 5, color: "bg-slate-500" },
];

export interface ExplorerNode {
  id: string;
  name: string;
  type: "folder" | "file";
  summary?: string;
  snippet?: string;
  children?: ExplorerNode[];
}

export const SAMPLE_FILE_TREE: ExplorerNode[] = [
  {
    id: "root-backend",
    name: "backend/",
    type: "folder",
    children: [
      {
        id: "be-auth",
        name: "auth/",
        type: "folder",
        children: [
          {
            id: "jwt-handler",
            name: "jwt_handler.py",
            type: "file",
            summary: "Issues & validates signed JWT access tokens and refresh rotations.",
            snippet: `def verify_access_token(token: str) -> TokenPayload:\n    claims = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])\n    return TokenPayload(**claims)`,
          },
          {
            id: "oauth-flow",
            name: "github_oauth.py",
            type: "file",
            summary: "Handles OAuth callback exchange and scoped GitHub session binding.",
            snippet: `async def exchange_code(code: str) -> OAuthToken:\n    return await oauth_client.fetch_token(code=code)`,
          },
        ],
      },
      {
        id: "be-services",
        name: "services/",
        type: "folder",
        children: [
          {
            id: "repo-indexer",
            name: "repo_indexer.py",
            type: "file",
            summary: "Builds module dependency DAG and AST symbol table.",
            snippet: `async def index_repository(repo_url: str) -> RepoGraph:\n    tree = await github.fetch_tree(repo_url)\n    return build_module_graph(tree)`,
          },
        ],
      },
    ],
  },
  {
    id: "root-frontend",
    name: "frontend/",
    type: "folder",
    children: [
      {
        id: "fe-graph",
        name: "components/ArchitectureGraph.tsx",
        type: "file",
        summary: "Interactive React Flow canvas rendering module edges & hotspots.",
        snippet: `export function ArchitectureGraph() {\n  return <ReactFlow nodes={nodes} edges={edges} fitView />;\n}`,
      },
    ],
  },
  {
    id: "root-db",
    name: "database/",
    type: "folder",
    children: [
      {
        id: "db-schema",
        name: "schema.sql",
        type: "file",
        summary: "PostgreSQL tables for repositories, modules, and indexed symbols.",
        snippet: `CREATE TABLE modules (\n  id UUID PRIMARY KEY,\n  name TEXT NOT NULL,\n  complexity_score INT DEFAULT 0\n);`,
      },
    ],
  },
];

export const CODE_QUALITY_CARDS = [
  {
    title: "Modularity Index",
    score: "91 / 100",
    status: "Healthy",
    detail: "Clear separation between API routers, services, and persistence.",
  },
  {
    title: "Auth & Security Surface",
    score: "Low Risk",
    status: "Verified Pattern",
    detail: "Token validation centralized in backend/auth/jwt_handler.py.",
  },
  {
    title: "Complexity Hotspots",
    score: "37 Functions",
    status: "Needs Review",
    detail: "Concentrated in legacy parser & retry orchestration helpers.",
  },
];

export interface AiQaPreset {
  id: string;
  question: string;
  answer: string;
  references: string[];
}

export const AI_QA_PRESETS: AiQaPreset[] = [
  {
    id: "auth",
    question: "Where is authentication handled?",
    answer:
      "Authentication logic is located in the backend authentication module.",
    references: [
      "backend/auth/jwt_handler.py",
      "backend/auth/github_oauth.py",
      "backend/middleware/auth_middleware.py",
    ],
  },
  {
    id: "entry",
    question: "How does repository ingestion start?",
    answer:
      "Ingestion begins in the FastAPI repository router, which delegates tree fetching and AST parsing to the repo indexer service.",
    references: [
      "backend/services/repo_indexer.py",
      "backend/utils/ast_parser.py",
    ],
  },
  {
    id: "graph",
    question: "Where are module dependencies visualized?",
    answer:
      "The frontend renders the computed module graph using the React Flow ArchitectureGraph component.",
    references: [
      "frontend/components/ArchitectureGraph.tsx",
      "database/schema.sql",
    ],
  },
];

export const SEMANTIC_SEARCH_ITEMS = [
  {
    symbol: "verify_access_token()",
    path: "backend/auth/jwt_handler.py:14",
    match: "98% semantic match",
    tag: "Auth",
  },
  {
    symbol: "index_repository()",
    path: "backend/services/repo_indexer.py:42",
    match: "94% semantic match",
    tag: "Ingestion",
  },
  {
    symbol: "ArchitectureGraph",
    path: "frontend/components/ArchitectureGraph.tsx:8",
    match: "91% semantic match",
    tag: "UI Graph",
  },
  {
    symbol: "extract_imports()",
    path: "backend/utils/ast_parser.py:27",
    match: "88% semantic match",
    tag: "AST",
  },
];
