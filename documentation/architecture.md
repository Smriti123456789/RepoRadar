# RepoRadar Architecture

This document describes the **actual implemented architecture** of RepoRadar.

## End-to-End System Flow

```text
User
  │
  ▼
React Frontend (frontend/src/)
  ├── CinematicVideoSection.tsx   GSAP ScrollTrigger + optimized MP4 (1280×720, 24fps, GOP 4, -bf 0)
  └── Scene5Dashboard.tsx         Analyzer form, SSE stage feed, Overview, Contributors, JSON Export
        ├── LanguageChart.tsx     GitHub /languages byte percentages
        ├── QualityCards.tsx      Grounded metrics with explicit calculation basis
        ├── FileExplorer.tsx      In-tree filter, race-safe /repos/file fetcher, CodeBlock highlighter
        ├── ArchitectureGraph.tsx React Flow graph with clickable node-to-file inspector
        └── AiAssistantPreview.tsx Backend-only Gemini Q&A + substring Repository File Search
  │
  ▼  (HTTP / JSON & Server-Sent Events)
FastAPI Backend (backend/app/)
  ├── main.py                     App factory, CORS (localhost:5173 & 127.0.0.1:5173)
  ├── core/config.py              pydantic-settings env loader (no secrets exposed)
  ├── api/health.py               GET /api/v1/health
  ├── api/repos.py                /status, /analyze, /analyze/stream, /file, /ask
  └── services/
        ├── github_service.py     GitHub REST API, URL validation, tree builder, Python AST & JS/TS scan
        └── ai_service.py         Gemini generateContent proxy (returns 503 if unconfigured)
  │
  ├──► GitHub REST API (metadata, languages, recursive git tree, contributors, file contents)
  └──► Google Gemini API (optional, backend-only)
```

## Key Implementation Details

### 1. Repository Analysis Pipeline (`github_service.py`)
1. **URL Validation (`parse_github_url`)**: Accepts `https://github.com/owner/repo` (with optional `.git`/trailing `/`) or `owner/repo` shorthand. Rejects non-GitHub hosts and malformed paths with HTTP `400`.
2. **Metadata & Languages**: Fetches `/repos/{owner}/{repo}` and `/languages`, computing exact byte-ratio percentages.
3. **Directory Tree**: Fetches `/git/trees/{default_branch}?recursive=1`. Empty repositories (`409`) return empty lists cleanly; truncated responses are flagged via `tree_truncated`.
4. **Contributors**: Fetches `/contributors?per_page=8` (non-fatal if restricted).
5. **Streaming Progress (`/repos/analyze/stream`)**: Runs `analyze_repository` on a background thread and pushes real stage completion events via Server-Sent Events (`validating`, `metadata`, `languages`, `tree`, `contributors`, `dependencies`, `complete`).

### 2. Source Code & Dependency Analysis
- **Python (`.py`)**: Parsed with stdlib `ast.parse` on up to 10 sampled non-test files (≤ 60 KB). Extracts imports (classified as internal top-level module edges vs. external dependencies), class counts, function lengths, and cyclomatic branch approximation (`1 + if/for/while/except/with/comprehension/boolop nodes`).
- **JavaScript / TypeScript (`.js`, `.jsx`, `.ts`, `.tsx`)**: Scanned using a static import/require pattern (`JS_TS_IMPORT_RE`). Explicitly labeled **best-effort static scan (non-AST)**—it does not perform full syntax tree resolution or alias tracing.

### 3. Architecture Graph Generation
- Root node represents `owner/repo`.
- Up to 6 top-level directories become module nodes (`INTERFACE`, `CORE MODULE`, `TESTS`, `DOCUMENTATION`, or `DIRECTORY`) storing their actual file paths (`data.files`).
- Internal Python AST imports between top-level directories render as animated `imports` edges.
- Clicking a node displays its real files, allowing one-click navigation directly into `FileExplorer`.

### 4. File Content Fetching & Race-Condition Safety
- `FileExplorer.tsx` guards every `POST /api/v1/repos/file` call with both an `AbortController` and a monotonic `reqSeqRef` ID verified against the active `owner/repo@branch` key so stale responses from previous files or repos are ignored.
- Backend base64-decodes text files up to `120 KB`, flags truncated/binary files cleanly, and never executes file content.
- `CodeBlock.tsx` renders syntax highlighting using pure React elements (no `dangerouslySetInnerHTML`).

### 5. Gemini AI Integration (`ai_service.py`)
- Backend-only REST call using `settings.gemini_api_key` and `settings.gemini_model`.
- If `GEMINI_API_KEY` is unset, returns HTTP `503` with an explicit configuration notice rather than fabricating answers.

### 6. Cinematic Scroll Video Synchronization
- `reporadar-cinematic.mp4` is optimized for bidirectional seeking (`1280×720`, `24 fps`, `113` keyframes, GOP `4`, `-bf 0`, `-movflags +faststart`).
- GSAP `ScrollTrigger` (`scrub: 0.6`, `pin: true`) drives a unified `playhead` proxy synchronized with all 6 overlays and a demand-driven `requestAnimationFrame` seek scheduler guarded by native `video.seeking` and a recovery watchdog.
