# RepoRadar

**Understand the code. See the bigger picture.**

RepoRadar is a full-stack GitHub repository intelligence platform built with React, TypeScript, and FastAPI. It turns unfamiliar public GitHub repositories into structured insights—combining live repository metadata, language breakdowns, contributor stats, syntax-highlighted source browsing, Python AST dependency/complexity analysis, an interactive module graph, and an optional Gemini-powered code assistant.

## Problem & Motivation

Opening an unfamiliar repository often means clicking through dozens of nested directories to figure out its stack, entry points, module boundaries, and key configuration files. RepoRadar compresses that onboarding step into a single workspace where developers can analyze a GitHub URL, browse real source files, inspect extracted imports and complexity hotspots, and explore the repository's directory structure interactively.

## Features

- **Scroll-Controlled Cinematic Intro:** Full-screen (`100vw × 100vh`) MP4 storytelling experience synchronized to scroll position via GSAP `ScrollTrigger` (optimized to 113 keyframes, GOP 4, zero B-frames for responsive bidirectional seeking).
- **Live GitHub Repository Analysis:** Validates GitHub URLs (`https://github.com/owner/repo` or `owner/repo` shorthand) and streams real backend progress stages over Server-Sent Events (SSE).
- **Repository Overview & Metrics:** Real stars, forks, open issues, default branch, last-updated date, top contributors, file/folder counts, and byte-based language distribution.
- **Interactive File Explorer & Code Viewer:** Expandable nested directory tree with in-tree path filtering, XSS-safe token syntax highlighting with line numbers, copy-to-clipboard, and binary/oversized file handling.
- **Grounded Code & Dependency Analysis:**
  - **Python:** Parses sampled `.py` files with Python's stdlib `ast` module to extract imports, classes, functions, and cyclomatic branching approximations.
  - **JavaScript / TypeScript:** Performs a best-effort static import/require scan (explicitly labeled as non-AST).
- **Interactive Architecture Graph:** React Flow graph derived from real top-level directories, configuration counts, and detected Python internal module imports. Clicking any node opens an inline inspector linking straight to real files in the explorer.
- **Repository File Search:** Fast substring filtering over indexed repository paths with one-click file opening.
- **JSON Report Export:** Downloads the complete live analysis payload as `{owner}-{repo}-reporadar.json`.
- **Optional Gemini AI Code Assistant:** Backend-only integration grounded in the analyzed repository's metadata and currently open file. Explicitly reports HTTP `503` if `GEMINI_API_KEY` is not configured (never fabricates responses).

## Screenshots

### Cinematic Landing Experience
![RepoRadar landing hero](documentation/screenshots/landing-hero.png)

### Live Dashboard & Interactive File Explorer (`psf/requests`)
![RepoRadar dashboard and file explorer](documentation/screenshots/dashboard-explorer.png)

### Interactive Architecture Graph with Node-to-File Inspector
![RepoRadar architecture graph](documentation/screenshots/architecture-graph.png)

### Scroll-Controlled Story Moments
| Activation | Clarity Achieved |
| --- | --- |
| ![Activation](documentation/screenshots/cinematic-activation.png) | ![Clarity](documentation/screenshots/cinematic-clarity.png) |

## Architecture

```text
User (Browser)
  │
  ▼
React + TypeScript + Vite Frontend (127.0.0.1:5173)
  ├── CinematicVideoSection (GSAP ScrollTrigger + optimized MP4)
  └── Analysis Dashboard (React Flow, FileExplorer, CodeBlock, Charts)
        │  HTTP / JSON & SSE
        ▼
FastAPI Backend (127.0.0.1:8000/api/v1)
  ├── /health                  Service liveness
  ├── /repos/status            Integration configuration status (no secrets)
  ├── /repos/analyze           Synchronous GitHub analysis payload
  ├── /repos/analyze/stream    SSE real-stage analysis stream
  ├── /repos/file              Decoded file content proxy
  └── /repos/ask               Backend-only Gemini API proxy
        │
        ├──► GitHub REST API (metadata, languages, git tree, contributors, file contents)
        ├──► Python stdlib ast / static JS-TS import scan
        └──► Google Gemini API (optional, requires GEMINI_API_KEY)
```

For full implementation details and data flow, see [documentation/architecture.md](documentation/architecture.md).

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, GSAP (`ScrollTrigger`), Three.js, React Flow (`@xyflow/react`), Lucide Icons.
- **Typography:** Sora (headings), DM Sans (body/UI), IBM Plex Mono (code/metadata).
- **Backend:** Python 3.12+, FastAPI, Uvicorn, Pydantic Settings, stdlib `urllib` & `ast`.
- **External APIs:** GitHub REST API, Google Gemini REST API (optional).

## Local Setup

### Prerequisites
- Node.js 20+
- Python 3.11+

### 1. Clone the repository

```bash
git clone https://github.com/Smriti123456789/RepoRadar.git
cd RepoRadar
```

### 2. Backend setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Optional environment variables in `backend/.env`:
- `GITHUB_TOKEN`: Increases GitHub API limit from 60 to 5,000 req/hr and enables private repo access.
- `GEMINI_API_KEY`: Enables the backend-only AI Code Assistant (`POST /api/v1/repos/ask`).
- `GEMINI_MODEL`: Defaults to `gemini-2.5-flash`.

### 3. Frontend setup

```powershell
cd frontend
npm.cmd install
copy .env.example .env
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173` in your browser and try analyzing `https://github.com/psf/requests` or `https://github.com/pmndrs/zustand`.

## Running Tests & Production Build

```powershell
# Backend unit tests
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

# Frontend TypeScript check + production build
cd frontend
npm.cmd run build
```

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service liveness check |
| `GET` | `/api/v1/repos/status` | Reports whether `GITHUB_TOKEN` and `GEMINI_API_KEY` are configured (booleans only) |
| `POST` | `/api/v1/repos/analyze` | Analyzes a GitHub repo URL (`{ "url": "https://github.com/owner/repo" }`) |
| `GET` | `/api/v1/repos/analyze/stream?url=...` | Streams real analysis stages via SSE followed by the full payload |
| `POST` | `/api/v1/repos/file` | Fetches decoded text content for a file (`owner`, `repo`, `path`, optional `ref`) |
| `POST` | `/api/v1/repos/ask` | Queries Gemini with repo context (`503` if `GEMINI_API_KEY` is unset) |

## Demo Walkthrough

1. Open the landing page and scroll smoothly through the 6 synchronized story moments (`01 · The challenge` → `06 · Clarity achieved`).
2. Scroll upward to verify bidirectional video scrubbing (re-encoded with GOP 4 and 0 B-frames).
3. Enter `https://github.com/psf/requests` in **Analyze a GitHub Repository** (or click the quick-pick button) and watch real backend SSE stages complete.
4. Explore the hairline-divided metric strip, language breakdown, contributors, extracted imports, and methodology-backed quality cards.
5. Expand folders in the **Interactive File Explorer**, filter by path (`Filter tree...`), inspect syntax-highlighted source code, and copy content.
6. Click the `src/` node in **Repository Architecture Map** to inspect and open real files in the explorer, then export the full report via **Export JSON**.

## Known Limitations

- **Unauthenticated GitHub rate limit:** Without `GITHUB_TOKEN`, GitHub limits requests to 60/hour per IP.
- **JS/TS import analysis:** Uses a best-effort static import scan (non-AST). Only Python files are parsed with `ast.parse`.
- **Sampling cap:** To stay within GitHub API limits and keep responses snappy, source-level dependency/complexity analysis samples up to 10 non-test files (≤ 60 KB each).
- **Large repositories:** GitHub's recursive tree endpoint may truncate very large repos; the UI flags `tree_truncated` honestly. The explorer renders up to 600 file entries.
- **Search type:** Repository File Search is a substring path filter, not vector/embedding semantic search.
- **AI Assistant:** Requires `GEMINI_API_KEY` in `backend/.env`.

## Future Improvements

- Full AST parsing for JavaScript/TypeScript via Tree-sitter or Babel.
- Caching analyzed repositories in SQLite/PostgreSQL to reduce GitHub API usage.
- Optional embedding-based semantic code search.
- Code-splitting the frontend bundle (`Three.js`, `GSAP`, `React Flow`) for faster initial load.

## License

No license file is currently included. Recommended for portfolio sharing: **MIT License** (add once approved).
