from __future__ import annotations

import ast
import base64
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable

from fastapi import HTTPException


GITHUB_API_BASE = "https://api.github.com"

KEY_CONFIG_FILES = {
    "package.json",
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "requirements.txt",
    "pyproject.toml",
    "setup.py",
    "setup.cfg",
    "pipfile",
    "cargo.toml",
    "go.mod",
    "pom.xml",
    "build.gradle",
    "dockerfile",
    "docker-compose.yml",
    "docker-compose.yaml",
    "tsconfig.json",
    "vite.config.ts",
    "vite.config.js",
    ".env.example",
    "makefile",
}

DOC_FILES = {"readme", "readme.md", "readme.rst", "readme.txt", "readme.mdx", "readme.adoc",
             "contributing.md", "changelog.md"}

LANGUAGE_COLORS = [
    "bg-[#8ED6FF]",
    "bg-[#FF2E9F]",
    "bg-[#4CA8FF]",
    "bg-[#FF62BA]",
    "bg-sky-400",
    "bg-pink-400",
    "bg-slate-500",
]

MAX_TREE_RENDER_NODES = 600
MAX_FILE_BYTES = 120_000
MAX_SOURCE_SAMPLE_FILES = 10
MAX_SAMPLE_FILE_BYTES = 60_000

JS_TS_IMPORT_RE = re.compile(
    r"""(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+[\s\S]*?\s+from\s+|require\(\s*)['"]([^'"]+)['"]"""
)

ProgressCallback = Callable[[str, str], None]


def parse_github_url(raw_url: str) -> tuple[str, str]:
    """Validate a GitHub repository URL (or owner/repo shorthand) and extract (owner, repo)."""
    cleaned = raw_url.strip()
    if not cleaned:
        raise ValueError("Please enter a GitHub repository URL.")

    shorthand_match = re.fullmatch(r"([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)", cleaned)
    if shorthand_match:
        owner, repo = shorthand_match.group(1), shorthand_match.group(2)
        return owner, repo[:-4] if repo.endswith(".git") else repo

    if not cleaned.startswith(("http://", "https://")):
        cleaned = f"https://{cleaned}"

    parsed = urllib.parse.urlparse(cleaned)
    host = (parsed.hostname or "").lower()
    if host not in {"github.com", "www.github.com"}:
        raise ValueError("Only github.com repository URLs are supported.")

    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2:
        raise ValueError(
            "Invalid GitHub repository URL. Expected format: https://github.com/owner/repo"
        )

    owner, repo = parts[0], parts[1]
    if repo.endswith(".git"):
        repo = repo[:-4]

    if not re.fullmatch(r"[A-Za-z0-9_.-]+", owner) or not re.fullmatch(
        r"[A-Za-z0-9_.-]+", repo
    ):
        raise ValueError("Repository owner or name contains invalid characters.")

    return owner, repo


def _github_headers() -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RepoRadar/1.0",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    return headers


def _fetch_github_json(url: str, token=None) -> Any:
    req = urllib.request.Request(url, headers=_github_headers(), method="GET")
    if token:
        req.add_unredirected_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = ""
        try:
            body = exc.read().decode("utf-8", errors="ignore")
        except Exception:
            pass

        if exc.code == 404:
            raise HTTPException(
                status_code=404,
                detail="Repository or file not found. It may not exist or may be private (connect GitHub and grant repository access).",
            ) from exc
        if exc.code == 403 and (
            "rate limit" in body.lower()
            or exc.headers.get("X-RateLimit-Remaining") == "0"
        ):
            raise HTTPException(
                status_code=429,
                detail="GitHub API rate limit exceeded. Wait and retry or connect GitHub.",
            ) from exc
        if exc.code == 409:
            return {"_empty_repo": True}
        if exc.code == 401:
            raise HTTPException(
                status_code=401,
                detail="GitHub authentication failed. Reconnect your account.",
            ) from exc

        raise HTTPException(
            status_code=502,
            detail=f"GitHub API returned HTTP {exc.code}.",
        ) from exc
    except urllib.error.URLError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Network error contacting GitHub API: {exc.reason}",
        ) from exc
    except TimeoutError as exc:
        raise HTTPException(
            status_code=504,
            detail="Timed out waiting for GitHub API response.",
        ) from exc


def _build_file_tree(entries: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], bool]:
    """Build a nested explorer tree from GitHub's flat git tree response."""
    root: dict[str, Any] = {"children": {}}
    truncated_for_ui = False
    added = 0

    for entry in entries:
        if added >= MAX_TREE_RENDER_NODES:
            truncated_for_ui = True
            break
        path: str = entry.get("path", "")
        entry_type: str = entry.get("type", "blob")
        size: int = int(entry.get("size") or 0)
        if not path:
            continue

        parts = path.split("/")
        cursor = root
        for idx, part in enumerate(parts):
            is_last = idx == len(parts) - 1
            if is_last and entry_type == "blob":
                cursor["children"].setdefault(
                    part,
                    {
                        "id": path,
                        "name": part,
                        "path": path,
                        "type": "file",
                        "size": size,
                    },
                )
                added += 1
            else:
                folder_path = "/".join(parts[: idx + 1])
                node = cursor["children"].setdefault(
                    part,
                    {
                        "id": folder_path,
                        "name": f"{part}/",
                        "path": folder_path,
                        "type": "folder",
                        "children": {},
                    },
                )
                cursor = node

    def finalize(children_map: dict[str, Any]) -> list[dict[str, Any]]:
        folders = []
        files = []
        for item in children_map.values():
            if item["type"] == "folder":
                folders.append(
                    {
                        "id": item["id"],
                        "name": item["name"],
                        "path": item["path"],
                        "type": "folder",
                        "children": finalize(item["children"]),
                    }
                )
            else:
                files.append(item)
        folders.sort(key=lambda x: x["name"].lower())
        files.sort(key=lambda x: x["name"].lower())
        return folders + files

    return finalize(root["children"]), truncated_for_ui


def _python_node_complexity(func_node: ast.FunctionDef | ast.AsyncFunctionDef) -> int:
    """Compute cyclomatic decision count via Python stdlib ast (1 + branching nodes)."""
    score = 1
    for node in ast.walk(func_node):
        if isinstance(
            node,
            (
                ast.If,
                ast.For,
                ast.AsyncFor,
                ast.While,
                ast.ExceptHandler,
                ast.With,
                ast.AsyncWith,
                ast.IfExp,
                ast.comprehension,
            ),
        ):
            score += 1
        elif isinstance(node, ast.BoolOp):
            score += max(0, len(node.values) - 1)
    return score


def analyze_python_source(path: str, source: str) -> dict[str, Any]:
    """Parse Python source with stdlib ast to extract real imports and function metrics."""
    try:
        tree = ast.parse(source, filename=path)
    except SyntaxError:
        return {"parsed": False, "path": path, "imports": [], "functions": [], "classes": 0}

    imports: set[str] = set()
    functions: list[dict[str, Any]] = []
    class_count = 0

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.add(alias.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom):
            if node.level > 0:
                imports.add(f".{node.module or ''}")
            elif node.module:
                imports.add(node.module.split(".")[0])
        elif isinstance(node, ast.ClassDef):
            class_count += 1
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            end_line = getattr(node, "end_lineno", node.lineno)
            functions.append(
                {
                    "name": node.name,
                    "path": path,
                    "line": node.lineno,
                    "length": max(1, (end_line or node.lineno) - node.lineno + 1),
                    "branch_score": _python_node_complexity(node),
                }
            )

    return {
        "parsed": True,
        "path": path,
        "imports": sorted(imports),
        "functions": functions,
        "classes": class_count,
    }


def extract_jsts_imports(path: str, source: str) -> dict[str, Any]:
    """Best-effort static scan for JS/TS import/require specifiers (non-AST)."""
    imports: set[str] = set()
    for match in JS_TS_IMPORT_RE.finditer(source):
        spec = match.group(1).strip()
        if spec:
            if spec.startswith("."):
                imports.add(spec)
            else:
                parts = spec.split("/")
                imports.add("/".join(parts[:2]) if spec.startswith("@") else parts[0])
    return {"parsed": True, "path": path, "imports": sorted(imports)}


def _select_sample_sources(blobs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Select a small, representative set of non-test Python/JS/TS files for inspection."""
    candidates: list[dict[str, Any]] = []
    for blob in blobs:
        path: str = blob.get("path", "")
        size = int(blob.get("size") or 0)
        if not path or size == 0 or size > MAX_SAMPLE_FILE_BYTES:
            continue
        lower = path.lower()
        if not lower.endswith((".py", ".ts", ".tsx", ".js", ".jsx")):
            continue
        if any(seg in lower for seg in ("node_modules/", "dist/", "build/", "venv/", ".min.")):
            continue
        priority = 1 if ("test" in lower or "spec" in lower or "docs/" in lower) else 0
        candidates.append({"path": path, "size": size, "priority": priority})

    candidates.sort(key=lambda item: (item["priority"], -item["size"]))
    return candidates[:MAX_SOURCE_SAMPLE_FILES]


def _inspect_dependencies_and_code(
    owner: str,
    repo: str,
    default_branch: str,
    blobs: list[dict[str, Any]],
    token=None,
) -> dict[str, Any]:
    """Fetch a bounded sample of source files for real AST (Python) and static (JS/TS) analysis."""
    sample_files = _select_sample_sources(blobs)
    external_deps: dict[str, int] = {}
    internal_edges: set[tuple[str, str]] = set()
    all_functions: list[dict[str, Any]] = []
    analyzed_py = 0
    analyzed_jsts = 0
    class_total = 0

    top_dir_names = {
        b.get("path", "").split("/")[0]
        for b in blobs
        if "/" in b.get("path", "")
    }
    file_modules: dict[str, list[str]] = {}

    for item in sample_files:
        path = item["path"]
        try:
            content_resp = fetch_file_content(owner, repo, path, default_branch, token)
        except HTTPException:
            # Stop early on rate limit or auth errors so analysis still returns cleanly
            break
        if content_resp.get("binary") or not content_resp.get("content"):
            continue

        source = content_resp["content"]
        src_dir = path.split("/")[0] if "/" in path else "root"

        if path.lower().endswith(".py"):
            res = analyze_python_source(path, source)
            if not res["parsed"]:
                continue
            analyzed_py += 1
            class_total += res["classes"]
            all_functions.extend(res["functions"])
            file_modules[path] = res["imports"]
            for imp in res["imports"]:
                if imp.startswith("."):
                    continue
                if imp in top_dir_names and imp != src_dir:
                    internal_edges.add((src_dir, imp))
                else:
                    external_deps[imp] = external_deps.get(imp, 0) + 1
        else:
            res = extract_jsts_imports(path, source)
            analyzed_jsts += 1
            file_modules[path] = res["imports"]
            for imp in res["imports"]:
                if imp.startswith("."):
                    # Resolve relative parent jump heuristically only within top dirs
                    continue
                external_deps[imp] = external_deps.get(imp, 0) + 1

    all_functions.sort(key=lambda fn: (fn["branch_score"], fn["length"]), reverse=True)
    top_deps = sorted(external_deps.items(), key=lambda x: x[1], reverse=True)[:15]

    return {
        "python_files_parsed": analyzed_py,
        "jsts_files_scanned": analyzed_jsts,
        "classes_found": class_total,
        "functions_analyzed": len(all_functions),
        "complex_functions": [fn for fn in all_functions if fn["branch_score"] >= 8][:8],
        "top_functions": all_functions[:10],
        "external_dependencies": [{"name": k, "count": v} for k, v in top_deps],
        "internal_edges": [{"source": s, "target": t} for s, t in sorted(internal_edges)],
        "file_imports": file_modules,
    }


def _build_architecture_graph(
    owner: str,
    repo: str,
    top_dirs: list[tuple[str, int]],
    dir_files: dict[str, list[str]],
    primary_language: str | None,
    has_docs: bool,
    config_count: int,
    internal_edges: list[dict[str, str]],
) -> dict[str, list[dict[str, Any]]]:
    """Generate React Flow nodes linked to real file lists and detected module edges."""
    nodes: list[dict[str, Any]] = [
        {
            "id": "repo-root",
            "position": {"x": 300, "y": 20},
            "data": {
                "category": "REPOSITORY",
                "title": f"{owner}/{repo}",
                "detail": f"Primary: {primary_language or 'Mixed'} • {config_count} config file(s)",
                "accent": "cyan",
                "files": dir_files.get("root", [])[:12],
                "modulePath": "",
            },
            "type": "radarNode",
        }
    ]
    edges: list[dict[str, Any]] = []
    dir_to_node_id: dict[str, str] = {}

    selected_dirs = top_dirs[:6]
    start_x = 30
    gap_x = 260
    for idx, (dir_name, file_count) in enumerate(selected_dirs):
        col = idx % 3
        row = idx // 3
        node_id = f"dir-{idx}"
        dir_to_node_id[dir_name] = node_id
        accent = "violet" if row == 0 else "blue"
        if "test" in dir_name.lower():
            category = "TESTS"
        elif "doc" in dir_name.lower():
            category = "DOCUMENTATION"
        elif any(k in dir_name.lower() for k in ("front", "web", "ui", "client", "app")):
            category = "INTERFACE"
            accent = "cyan"
        elif any(k in dir_name.lower() for k in ("back", "api", "server", "src", "lib")):
            category = "CORE MODULE"
            accent = "violet"
        else:
            category = "DIRECTORY"

        nodes.append(
            {
                "id": node_id,
                "position": {"x": start_x + col * gap_x, "y": 155 + row * 145},
                "data": {
                    "category": category,
                    "title": f"{dir_name}/",
                    "detail": f"{file_count} indexed file(s)",
                    "accent": accent,
                    "files": dir_files.get(dir_name, [])[:20],
                    "modulePath": dir_name,
                },
                "type": "radarNode",
            }
        )
        edges.append(
            {
                "id": f"e-root-{node_id}",
                "source": "repo-root",
                "target": node_id,
                "animated": False,
                "style": {
                    "stroke": "#8ED6FF" if accent == "cyan" else "#FF2E9F",
                    "strokeWidth": 1.6,
                },
            }
        )

    # Overlay real internal Python AST edges between modules where found
    for edge in internal_edges:
        src_id = dir_to_node_id.get(edge["source"])
        tgt_id = dir_to_node_id.get(edge["target"])
        if src_id and tgt_id:
            edges.append(
                {
                    "id": f"e-dep-{src_id}-{tgt_id}",
                    "source": src_id,
                    "target": tgt_id,
                    "animated": True,
                    "label": "imports",
                    "style": {"stroke": "#22d3ee", "strokeWidth": 2},
                }
            )

    if has_docs and len(nodes) < 8 and "docs" not in dir_to_node_id:
        doc_id = "docs-summary"
        doc_paths = [
            f for f in dir_files.get("root", []) if f.lower() in DOC_FILES
        ]
        nodes.append(
            {
                "id": doc_id,
                "position": {"x": 300, "y": 300 + (145 if len(selected_dirs) > 3 else 0)},
                "data": {
                    "category": "DOCS",
                    "title": "Documentation",
                    "detail": "README / docs detected",
                    "accent": "cyan",
                    "files": doc_paths,
                    "modulePath": "",
                },
                "type": "radarNode",
            }
        )
        edges.append(
            {
                "id": f"e-root-{doc_id}",
                "source": "repo-root",
                "target": doc_id,
                "animated": False,
                "style": {"stroke": "#38bdf8", "strokeWidth": 1.4},
            }
        )

    return {"nodes": nodes, "edges": edges}


def analyze_repository(
    raw_url: str, on_progress: ProgressCallback | None = None, token=None
) -> dict[str, Any]:
    """Fetch real GitHub repo metadata, contributors, languages, tree, and grounded code insights."""
    emit = on_progress or (lambda _stage, _detail: None)

    emit("validating", "Validating GitHub repository URL")
    owner, repo = parse_github_url(raw_url)
    quoted_owner = urllib.parse.quote(owner, safe="")
    quoted_repo = urllib.parse.quote(repo, safe="")

    emit("metadata", f"Fetching metadata for {owner}/{repo}")
    repo_data = _fetch_github_json(f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}", token)
    default_branch = repo_data.get("default_branch") or "main"

    emit("languages", "Fetching language byte breakdown")
    languages_raw = _fetch_github_json(
        f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}/languages", token
    )
    if not isinstance(languages_raw, dict):
        languages_raw = {}

    total_bytes = sum(v for v in languages_raw.values() if isinstance(v, (int, float)))
    languages: list[dict[str, Any]] = []
    if total_bytes > 0:
        sorted_langs = sorted(languages_raw.items(), key=lambda x: x[1], reverse=True)
        for idx, (lang_name, byte_count) in enumerate(sorted_langs[:6]):
            pct = round((byte_count / total_bytes) * 100, 1)
            languages.append(
                {
                    "name": lang_name,
                    "bytes": byte_count,
                    "percent": pct,
                    "color": LANGUAGE_COLORS[idx % len(LANGUAGE_COLORS)],
                }
            )
        if len(sorted_langs) > 6:
            rest_bytes = sum(v for _, v in sorted_langs[6:])
            rest_pct = round((rest_bytes / total_bytes) * 100, 1)
            if rest_pct > 0:
                languages.append(
                    {
                        "name": f"Other ({len(sorted_langs) - 6})",
                        "bytes": rest_bytes,
                        "percent": rest_pct,
                        "color": "bg-slate-500",
                    }
                )

    emit("tree", f"Fetching directory tree ({default_branch})")
    tree_resp = _fetch_github_json(
        f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}/git/trees/{urllib.parse.quote(default_branch, safe='')}?recursive=1", token
    )
    if tree_resp.get("_empty_repo"):
        tree_entries: list[dict[str, Any]] = []
        tree_truncated = False
    else:
        tree_entries = tree_resp.get("tree", []) or []
        tree_truncated = bool(tree_resp.get("truncated", False))

    emit("contributors", "Fetching top contributors")
    contributors: list[dict[str, Any]] = []
    if tree_entries:
        try:
            contrib_raw = _fetch_github_json(
                f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}/contributors?per_page=8", token
            )
            if isinstance(contrib_raw, list):
                for c in contrib_raw[:8]:
                    if isinstance(c, dict) and c.get("login"):
                        contributors.append(
                            {
                                "login": c["login"],
                                "contributions": int(c.get("contributions") or 0),
                                "avatar_url": c.get("avatar_url"),
                                "html_url": c.get("html_url"),
                            }
                        )
        except HTTPException:
            # Non-fatal: continue analysis even if contributors endpoint is restricted
            contributors = []

    blobs = [e for e in tree_entries if e.get("type") == "blob"]
    folders = [e for e in tree_entries if e.get("type") == "tree"]

    dir_counts: dict[str, int] = {}
    dir_files: dict[str, list[str]] = {"root": []}
    config_files: list[str] = []
    doc_files: list[str] = []
    test_file_count = 0
    large_files: list[dict[str, Any]] = []

    for blob in blobs:
        path = blob.get("path", "")
        if not path:
            continue
        size = int(blob.get("size") or 0)
        parts = path.split("/")
        base = parts[-1].lower()

        if len(parts) > 1:
            top = parts[0]
            dir_counts[top] = dir_counts.get(top, 0) + 1
            dir_files.setdefault(top, []).append(path)
        else:
            dir_files["root"].append(path)

        if base in KEY_CONFIG_FILES or base.startswith("requirements"):
            config_files.append(path)
        if base in DOC_FILES:
            doc_files.append(path)
        if "test" in path.lower():
            test_file_count += 1
        if size >= 15_000:
            large_files.append({"path": path, "size": size})

    large_files.sort(key=lambda x: x["size"], reverse=True)
    top_dirs = sorted(dir_counts.items(), key=lambda x: x[1], reverse=True)

    emit("dependencies", "Inspecting source files for imports & Python AST metrics")
    code_analysis = (
        _inspect_dependencies_and_code(owner, repo, default_branch, blobs, token)
        if blobs
        else {
            "python_files_parsed": 0,
            "jsts_files_scanned": 0,
            "classes_found": 0,
            "functions_analyzed": 0,
            "complex_functions": [],
            "top_functions": [],
            "external_dependencies": [],
            "internal_edges": [],
            "file_imports": {},
        }
    )

    file_tree, ui_tree_truncated = _build_file_tree(tree_entries)
    architecture = _build_architecture_graph(
        owner=owner,
        repo=repo,
        top_dirs=top_dirs,
        dir_files=dir_files,
        primary_language=repo_data.get("language"),
        has_docs=bool(doc_files),
        config_count=len(config_files),
        internal_edges=code_analysis["internal_edges"],
    )

    quality_cards = [
        {
            "title": "Documentation",
            "score": "Present" if doc_files else "Missing",
            "status": f"{len(doc_files)} doc file(s)" if doc_files else "Needs README",
            "detail": (
                f"Detected from git tree: {', '.join(doc_files[:3])}"
                if doc_files
                else "No standard README or contributing guide found in the repository tree."
            ),
            "method": "Direct filename check in GitHub git tree.",
        },
        {
            "title": "Dependencies & Config",
            "score": f"{len(code_analysis['external_dependencies'])} Import(s)",
            "status": f"{len(config_files)} config file(s)",
            "detail": (
                f"Sampled {code_analysis['python_files_parsed']} Python (AST) & {code_analysis['jsts_files_scanned']} JS/TS (static scan) files."
                if (code_analysis["python_files_parsed"] + code_analysis["jsts_files_scanned"]) > 0
                else (
                    f"Config manifests found: {', '.join(config_files[:3])}"
                    if config_files
                    else "No Python/JS/TS source files sampled."
                )
            ),
            "method": "Python stdlib ast.parse for .py; best-effort import scan for .js/.ts.",
        },
        {
            "title": "Large Files & Complexity",
            "score": (
                f"{len(code_analysis['complex_functions'])} Complex Fn"
                if code_analysis["python_files_parsed"] > 0
                else f"{len(large_files)} File(s) ≥15 KB"
            ),
            "status": (
                "Branch score ≥ 8"
                if code_analysis["python_files_parsed"] > 0
                else "Size heuristic"
            ),
            "detail": (
                f"Top hotspot: {code_analysis['complex_functions'][0]['name']} ({code_analysis['complex_functions'][0]['path']}:{code_analysis['complex_functions'][0]['line']}, score {code_analysis['complex_functions'][0]['branch_score']})"
                if code_analysis["complex_functions"]
                else (
                    f"Largest file: {large_files[0]['path']} ({round(large_files[0]['size'] / 1024, 1)} KB)"
                    if large_files
                    else "No files ≥ 15 KB or high-branch functions in the sampled files."
                )
            ),
            "method": "Cyclomatic approximation (1 + branching AST nodes) on sampled .py files; byte size from git tree.",
        },
    ]

    emit("complete", "Analysis complete")

    return {
        "repository": {
            "owner": owner,
            "name": repo,
            "full_name": repo_data.get("full_name", f"{owner}/{repo}"),
            "description": repo_data.get("description") or "No description provided.",
            "html_url": repo_data.get("html_url", f"https://github.com/{owner}/{repo}"),
            "default_branch": default_branch,
            "primary_language": repo_data.get("language") or "Unknown",
            "stars": repo_data.get("stargazers_count", 0),
            "forks": repo_data.get("forks_count", 0),
            "open_issues": repo_data.get("open_issues_count", 0),
            "updated_at": repo_data.get("updated_at"),
            "is_private": bool(repo_data.get("private", False)),
            "empty": len(blobs) == 0,
        },
        "contributors": contributors,
        "stats": {
            "files": len(blobs),
            "folders": len(folders),
            "languages": len(languages_raw),
            "modules": len(dir_counts),
            "large_files": len(large_files),
            "test_files": test_file_count,
        },
        "languages": languages,
        "quality_cards": quality_cards,
        "code_analysis": code_analysis,
        "key_files": config_files[:15],
        "doc_files": doc_files[:10],
        "large_files": large_files[:10],
        "top_directories": [{"name": k, "files": v} for k, v in top_dirs[:12]],
        "file_tree": file_tree,
        "tree_truncated": tree_truncated or ui_tree_truncated,
        "architecture": architecture,
        "flat_files": [
            {"path": b.get("path", ""), "size": int(b.get("size") or 0)}
            for b in blobs[:1500]
            if b.get("path")
        ],
    }


def fetch_file_content(
    owner: str, repo: str, path: str, ref: str | None = None, token=None
) -> dict[str, Any]:
    """Fetch decoded text content for a single file from the GitHub REST API."""
    clean_path = path.lstrip("/")
    if not clean_path or ".." in clean_path.split("/"):
        raise HTTPException(status_code=400, detail="Invalid file path.")

    quoted_owner = urllib.parse.quote(owner, safe="")
    quoted_repo = urllib.parse.quote(repo, safe="")
    quoted_path = urllib.parse.quote(clean_path, safe="/")
    url = f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}/contents/{quoted_path}"
    if ref:
        url += f"?ref={urllib.parse.quote(ref, safe='')}"

    data = _fetch_github_json(url, token)
    if not isinstance(data, dict) or data.get("type") != "file":
        raise HTTPException(
            status_code=400,
            detail="Requested path is not a readable text file.",
        )

    size = int(data.get("size") or 0)
    encoding = data.get("encoding")
    raw_content = data.get("content")

    if encoding != "base64" or not raw_content:
        return {
            "path": clean_path,
            "size": size,
            "content": "",
            "truncated": size > MAX_FILE_BYTES,
            "binary": True,
            "message": "File is too large for inline preview or not base64-encoded by GitHub API.",
        }

    try:
        decoded_bytes = base64.b64decode(raw_content)
    except Exception as exc:
        raise HTTPException(
            status_code=502, detail="Unable to decode file content from GitHub."
        ) from exc

    if b"\x00" in decoded_bytes[:2048]:
        return {
            "path": clean_path,
            "size": size,
            "content": "",
            "truncated": False,
            "binary": True,
            "message": "Binary file preview is not supported.",
        }

    truncated = len(decoded_bytes) > MAX_FILE_BYTES
    text = decoded_bytes[:MAX_FILE_BYTES].decode("utf-8", errors="replace")

    return {
        "path": clean_path,
        "size": size,
        "content": text,
        "truncated": truncated,
        "binary": False,
    }
