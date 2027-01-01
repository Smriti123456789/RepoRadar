from __future__ import annotations

import ast
import concurrent.futures
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from fastapi import HTTPException

from app.services.github_service import (
    GITHUB_API_BASE,
    _fetch_github_json,
    fetch_file_content,
    parse_github_url,
)

OSV_BATCH_URL = "https://api.osv.dev/v1/querybatch"

DEFAULT_MAX_FILES = 40
MAX_ALLOWED_FILES = 80
MAX_SINGLE_FILE_BYTES = 120_000
MAX_TOTAL_BYTES = 1_500_000
MAX_WORKERS = 4
CACHE_TTL_SECONDS = 300  # 5 minutes, sanitized results only

SUPPORTED_EXTENSIONS = (
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".mjs",
    ".cjs",
    ".sh",
    ".bash",
    ".ps1",
    ".yml",
    ".yaml",
    ".json",
    ".toml",
    ".cfg",
    ".ini",
    ".env",
    ".txt",
)

MANIFEST_NAMES = {
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "setup.py",
    "setup.cfg",
    "pipfile",
}

ENTRY_NAMES = {
    "main.py",
    "app.py",
    "server.py",
    "index.js",
    "index.ts",
    "server.js",
    "server.ts",
    "cli.py",
    "__main__.py",
}

PLACEHOLDER_TOKENS = (
    "example",
    "placeholder",
    "changeme",
    "your_",
    "your-",
    "<your",
    "dummy",
    "sample",
    "test_key",
    "fake",
    "xxxx",
    "000000",
    "os.getenv",
    "os.environ",
    "process.env",
    "settings.",
)

# Secret regex rules (raw match is ALWAYS redacted immediately and never stored)
SECRET_RULES: list[tuple[str, str, str, str, re.Pattern[str]]] = [
    (
        "SEC-GH-TOKEN",
        "critical",
        "high",
        "GitHub personal access or app token pattern detected.",
        re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b"),
    ),
    (
        "SEC-GOOGLE-KEY",
        "high",
        "high",
        "Google API key pattern detected.",
        re.compile(r"\bAIza[0-9A-Za-z\-_]{30,}\b"),
    ),
    (
        "SEC-AWS-KEY",
        "critical",
        "high",
        "AWS access key ID pattern detected.",
        re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
    ),
    (
        "SEC-PRIVATE-KEY",
        "critical",
        "high",
        "Private cryptographic key header detected.",
        re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----"),
    ),
    (
        "SEC-CONN-STR",
        "high",
        "medium",
        "Database or service connection string containing inline credentials detected.",
        re.compile(r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^:\s'\"/]+:[^@\s'\"]{4,}@[^\s'\"]+"),
    ),
    (
        "SEC-HARDCODED-SECRET",
        "medium",
        "low",
        "Possible hardcoded secret or password assignment detected.",
        re.compile(
            r"""(?i)\b(?:api_?key|secret_?key|auth_?token|access_?token|password|passwd|db_?password)\b\s*[:=]\s*['"]([^'"\r\n]{10,})['"]"""
        ),
    ),
]

DOWNLOAD_EXEC_RE = re.compile(
    r"(?i)(?:curl|wget)\s+[^\n|]{0,180}\|\s*(?:sh|bash|zsh)|invoke-expression|\biex\s*\(.*(?:downloadstring|webclient|invoke-restmethod)"
)
BASE64_EXEC_RE = re.compile(
    r"(?i)(?:base64\.b64decode|atob|frombase64string)[^\n]{0,120}(?:exec|eval|invoke-expression)"
)
REQ_PIN_RE = re.compile(r"^\s*([A-Za-z0-9_.\-]+)\s*==\s*([A-Za-z0-9_.\-+]+)")
EXACT_SEMVER_RE = re.compile(r"^[~^]?(\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.]+)?)$")

_cache_lock = threading.Lock()
_scan_cache: dict[str, tuple[float, dict[str, Any]]] = {}


def redact_secret(value: str) -> str:
    """Return a non-recoverable masked representation without exposing raw secret characters."""
    cleaned = value.strip()
    if len(cleaned) <= 6:
        return "******"
    if len(cleaned) <= 12:
        return f"{cleaned[:2]}{'*' * (len(cleaned) - 2)}"
    return f"{cleaned[:4]}****{cleaned[-2:]}"


def _is_placeholder(line: str, matched: str) -> bool:
    lower_line = line.lower()
    lower_match = matched.lower()
    return any(tok in lower_line or tok in lower_match for tok in PLACEHOLDER_TOKENS)


def _file_priority(path: str) -> int:
    lower = path.lower()
    name = lower.split("/")[-1]
    if name in MANIFEST_NAMES or name.endswith("lock.json") or name == "poetry.lock":
        return 0
    if lower.startswith(".github/workflows/") and lower.endswith((".yml", ".yaml")):
        return 1
    if lower.endswith((".sh", ".bash", ".ps1")) or name == "setup.py":
        return 2
    if name in ENTRY_NAMES:
        return 3
    if any(seg in lower for seg in ("test/", "tests/", "docs/", "doc/", "fixtures/")):
        return 5
    return 4


def _is_scannable_file(path: str) -> bool:
    lower = path.lower()
    if any(seg in lower for seg in ("node_modules/", ".git/", "dist/", "build/", "venv/", ".min.")):
        return False
    name = lower.split("/")[-1]
    return name in MANIFEST_NAMES or lower.endswith(SUPPORTED_EXTENSIONS)


def _scan_secrets(path: str, content: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    seen: set[tuple[str, int]] = set()
    lines = content.splitlines()

    for line_no, line in enumerate(lines, start=1):
        if len(line) > 2000:
            continue
        for rule_id, severity, confidence, explanation, pattern in SECRET_RULES:
            match = pattern.search(line)
            if not match:
                continue
            raw_token = match.group(1) if match.lastindex else match.group(0)
            if rule_id == "SEC-HARDCODED-SECRET" and _is_placeholder(line, raw_token):
                continue
            if rule_id == "SEC-CONN-STR" and _is_placeholder(line, raw_token):
                continue
            key = (rule_id, line_no)
            if key in seen:
                continue
            seen.add(key)

            findings.append(
                {
                    "rule_id": rule_id,
                    "category": "secret",
                    "severity": severity,
                    "confidence": confidence,
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": redact_secret(raw_token),
                    "explanation": explanation,
                    "recommended_action": (
                        "Verify whether this is a real credential. If real, revoke/rotate it immediately "
                        "and load it from environment variables or a secret manager."
                    ),
                    "detection_method": "Static pattern matching (raw value redacted immediately)",
                }
            )
    return findings


def _scan_python_ast(path: str, content: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    try:
        tree = ast.parse(content, filename=path)
    except SyntaxError:
        return findings

    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        func = node.func
        line_no = getattr(node, "lineno", None)

        name = ""
        if isinstance(func, ast.Name):
            name = func.id
        elif isinstance(func, ast.Attribute) and isinstance(func.value, ast.Name):
            name = f"{func.value.id}.{func.attr}"
        elif isinstance(func, ast.Attribute):
            name = func.attr

        if name in {"eval", "exec"}:
            findings.append(
                {
                    "rule_id": f"PY-{name.upper()}",
                    "category": "suspicious_code",
                    "severity": "high",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": f"{name}(...)",
                    "explanation": (
                        f"Dynamic execution via `{name}()` can execute arbitrary code if fed untrusted input. "
                        "Legitimate uses include controlled REPLs or code-generation utilities."
                    ),
                    "recommended_action": "Review whether input is strictly trusted; prefer safe parsers such as `ast.literal_eval`.",
                    "detection_method": "Python stdlib ast.parse",
                }
            )
        elif name == "os.system":
            findings.append(
                {
                    "rule_id": "PY-OS-SYSTEM",
                    "category": "suspicious_code",
                    "severity": "medium",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": "os.system(...)",
                    "explanation": (
                        "Invokes a shell command directly. If arguments come from external input, this may allow command injection. "
                        "Legitimate uses exist in CLI and build scripts."
                    ),
                    "recommended_action": "Use `subprocess.run([...], shell=False)` with explicit argument lists.",
                    "detection_method": "Python stdlib ast.parse",
                }
            )
        elif name.startswith("subprocess.") or name in {"Popen", "run", "call", "check_output"}:
            has_shell_true = any(
                kw.arg == "shell"
                and isinstance(kw.value, ast.Constant)
                and kw.value.value is True
                for kw in node.keywords
            )
            if has_shell_true:
                findings.append(
                    {
                        "rule_id": "PY-SUBPROCESS-SHELL",
                        "category": "suspicious_code",
                        "severity": "high",
                        "confidence": "high",
                        "file_path": path,
                        "line_number": line_no,
                        "redacted_evidence": f"{name}(..., shell=True)",
                        "explanation": (
                            "`shell=True` executes commands through the system shell, increasing injection risk "
                            "when arguments are dynamic. May be legitimate for trusted developer scripts."
                        ),
                        "recommended_action": "Avoid `shell=True`; pass a list of arguments instead.",
                        "detection_method": "Python stdlib ast.parse",
                    }
                )
        elif name in {"pickle.loads", "pickle.load"}:
            findings.append(
                {
                    "rule_id": "PY-UNSAFE-PICKLE",
                    "category": "suspicious_code",
                    "severity": "high",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": f"{name}(...)",
                    "explanation": (
                        "Deserializing untrusted pickle data can execute arbitrary Python code. "
                        "Legitimate when reading strictly trusted local cache files."
                    ),
                    "recommended_action": "Use JSON or another data-only serialization format for untrusted data.",
                    "detection_method": "Python stdlib ast.parse",
                }
            )
        elif name == "__import__":
            findings.append(
                {
                    "rule_id": "PY-DYNAMIC-IMPORT",
                    "category": "suspicious_code",
                    "severity": "low",
                    "confidence": "low",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": "__import__(...)",
                    "explanation": "Dynamic module import detected. Often legitimate for plugin systems, but occasionally used to obfuscate imports.",
                    "recommended_action": "Verify the module name cannot be controlled by untrusted input.",
                    "detection_method": "Python stdlib ast.parse",
                }
            )
    return findings


def _scan_generic_patterns(path: str, content: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    for line_no, line in enumerate(content.splitlines(), start=1):
        if DOWNLOAD_EXEC_RE.search(line):
            findings.append(
                {
                    "rule_id": "SCRIPT-DOWNLOAD-EXEC",
                    "category": "suspicious_script",
                    "severity": "high",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": line.strip()[:110],
                    "explanation": (
                        "Downloads remote content and pipes or passes it directly to a shell/interpreter. "
                        "Some official installers do this, but it bypasses integrity review."
                    ),
                    "recommended_action": "Review the source URL and verify checksums before executing remote scripts.",
                    "detection_method": "Static text pattern match",
                }
            )
        if BASE64_EXEC_RE.search(line):
            findings.append(
                {
                    "rule_id": "CODE-B64-EXEC",
                    "category": "suspicious_code",
                    "severity": "high",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": "base64 decode paired with execution",
                    "explanation": "Decodes Base64 data alongside an execution primitive, a pattern sometimes used to hide payload behavior.",
                    "recommended_action": "Manually inspect what is being decoded and why runtime execution is required.",
                    "detection_method": "Static text pattern match",
                }
            )
    return findings


def _scan_package_json(path: str, content: str) -> tuple[list[dict[str, Any]], list[dict[str, str]]]:
    findings: list[dict[str, Any]] = []
    deps: list[dict[str, str]] = []
    try:
        data = json.loads(content)
    except json.JSONDecodeError:
        return findings, deps

    if not isinstance(data, dict):
        return findings, deps

    scripts = data.get("scripts") or {}
    if isinstance(scripts, dict):
        for hook in ("preinstall", "install", "postinstall", "prepare"):
            cmd = scripts.get(hook)
            if not isinstance(cmd, str):
                continue
            if DOWNLOAD_EXEC_RE.search(cmd) or re.search(r"(?i)\b(?:curl|wget|powershell|bash\s+-c|node\s+-e)\b", cmd):
                findings.append(
                    {
                        "rule_id": "NPM-SUSPICIOUS-SCRIPT",
                        "category": "suspicious_script",
                        "severity": "high",
                        "confidence": "medium",
                        "file_path": path,
                        "line_number": None,
                        "redacted_evidence": f"{hook}: {cmd[:100]}",
                        "explanation": (
                            f"`package.json` `{hook}` lifecycle script runs automatically during package installation "
                            "and performs a download or dynamic shell/inline execution."
                        ),
                        "recommended_action": "Audit the script before installing dependencies in any environment.",
                        "detection_method": "JSON manifest inspection",
                    }
                )

    for section in ("dependencies", "devDependencies"):
        block = data.get(section) or {}
        if isinstance(block, dict):
            for pkg, ver in block.items():
                if isinstance(ver, str):
                    m = EXACT_SEMVER_RE.match(ver.strip())
                    if m:
                        deps.append({"ecosystem": "npm", "name": pkg, "version": m.group(1), "file_path": path})

    return findings, deps


def _parse_requirements_txt(path: str, content: str) -> list[dict[str, str]]:
    deps: list[dict[str, str]] = []
    for line in content.splitlines():
        clean = line.split("#", 1)[0].strip()
        if not clean or clean.startswith("-"):
            continue
        m = REQ_PIN_RE.match(clean)
        if m:
            deps.append({"ecosystem": "PyPI", "name": m.group(1), "version": m.group(2), "file_path": path})
    return deps


def _scan_workflow_yaml(path: str, content: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    for line_no, line in enumerate(content.splitlines(), start=1):
        stripped = line.strip().lower()
        if stripped == "permissions: write-all":
            findings.append(
                {
                    "rule_id": "GHA-WRITE-ALL",
                    "category": "suspicious_script",
                    "severity": "medium",
                    "confidence": "high",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": "permissions: write-all",
                    "explanation": "GitHub Actions workflow grants broad `write-all` token permissions.",
                    "recommended_action": "Restrict `permissions` to the minimum required scopes (e.g., `contents: read`).",
                    "detection_method": "Workflow YAML inspection",
                }
            )
        if "pull_request_target" in stripped:
            findings.append(
                {
                    "rule_id": "GHA-PR-TARGET",
                    "category": "suspicious_script",
                    "severity": "medium",
                    "confidence": "medium",
                    "file_path": path,
                    "line_number": line_no,
                    "redacted_evidence": "on: pull_request_target",
                    "explanation": (
                        "`pull_request_target` runs in the base repository context with access to secrets. "
                        "If paired with checking out fork code, it can expose repository secrets."
                    ),
                    "recommended_action": "Ensure untrusted pull request code is never checked out and executed with secrets.",
                    "detection_method": "Workflow YAML inspection",
                }
            )
    return findings


def query_osv_vulnerabilities(deps: list[dict[str, str]]) -> tuple[list[dict[str, Any]], str]:
    """Query OSV.dev batch endpoint (read-only). Returns (advisories, status)."""
    if not deps:
        return [], "no_pinned_deps"

    limited = deps[:60]
    queries = [
        {"package": {"name": d["name"], "ecosystem": d["ecosystem"]}, "version": d["version"]}
        for d in limited
    ]
    payload = json.dumps({"queries": queries}).encode("utf-8")
    req = urllib.request.Request(
        OSV_BATCH_URL,
        data=payload,
        headers={"Content-Type": "application/json", "User-Agent": "RepoRadar/1.0"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError):
        return [], "unavailable"

    advisories: list[dict[str, Any]] = []
    results = data.get("results") or []
    for dep, res in zip(limited, results):
        vulns = res.get("vulns") or []
        for vuln in vulns:
            advisories.append(
                {
                    "id": vuln.get("id", "UNKNOWN"),
                    "package_name": dep["name"],
                    "ecosystem": dep["ecosystem"],
                    "declared_version": dep["version"],
                    "file_path": dep["file_path"],
                    "summary": vuln.get("summary") or "Known vulnerability advisory reported by OSV.dev.",
                    "severity": _extract_osv_severity(vuln),
                    "recommended_upgrade": _extract_fixed_version(vuln),
                }
            )
    return advisories, "checked"


def _extract_osv_severity(vuln: dict[str, Any]) -> str:
    db_specific = vuln.get("database_specific") or {}
    sev = db_specific.get("severity")
    if isinstance(sev, str) and sev.strip():
        return sev.strip().lower()
    return "medium"


def _extract_fixed_version(vuln: dict[str, Any]) -> str | None:
    for affected in vuln.get("affected") or []:
        for rng in affected.get("ranges") or []:
            for event in rng.get("events") or []:
                fixed = event.get("fixed")
                if isinstance(fixed, str) and fixed:
                    return fixed
    return None


def scan_repository_security(
    raw_url: str,
    max_files: int = DEFAULT_MAX_FILES,
    ref: str | None = None,
    token=None,
) -> dict[str, Any]:
    """Perform safe static security inspection via GitHub REST API and OSV.dev (never clones or executes)."""
    owner, repo = parse_github_url(raw_url)
    capped_files = max(1, min(max_files, MAX_ALLOWED_FILES))
    cache_key = f"{owner}/{repo}@{ref or 'default'}:{capped_files}"

    now = time.time()
    with _cache_lock:
        cached = None if token else _scan_cache.get(cache_key)
        if cached and now - cached[0] < CACHE_TTL_SECONDS:
            return cached[1]

    quoted_owner = urllib.parse.quote(owner, safe="")
    quoted_repo = urllib.parse.quote(repo, safe="")
    repo_data = _fetch_github_json(f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}", token)
    default_branch = ref or repo_data.get("default_branch") or "main"

    tree_resp = _fetch_github_json(
        f"{GITHUB_API_BASE}/repos/{quoted_owner}/{quoted_repo}/git/trees/"
        f"{urllib.parse.quote(default_branch, safe='')}?recursive=1", token
    )
    entries = [] if tree_resp.get("_empty_repo") else (tree_resp.get("tree", []) or [])
    tree_truncated = bool(tree_resp.get("truncated", False))

    blobs = [e for e in entries if e.get("type") == "blob" and e.get("path")]
    total_discovered = len(blobs)

    candidates: list[dict[str, Any]] = []
    skip_reasons: dict[str, int] = {}

    for blob in blobs:
        path = blob["path"]
        size = int(blob.get("size") or 0)
        if not _is_scannable_file(path):
            skip_reasons["unsupported_or_ignored_path"] = (
                skip_reasons.get("unsupported_or_ignored_path", 0) + 1
            )
            continue
        if size == 0:
            skip_reasons["empty_file"] = skip_reasons.get("empty_file", 0) + 1
            continue
        if size > MAX_SINGLE_FILE_BYTES:
            skip_reasons["exceeds_file_size_limit"] = (
                skip_reasons.get("exceeds_file_size_limit", 0) + 1
            )
            continue
        candidates.append({"path": path, "size": size, "priority": _file_priority(path)})

    candidates.sort(key=lambda item: (item["priority"], item["size"]))

    selected: list[dict[str, Any]] = []
    total_bytes = 0
    for item in candidates:
        if len(selected) >= capped_files:
            skip_reasons["max_files_limit"] = skip_reasons.get("max_files_limit", 0) + 1
            continue
        if total_bytes + item["size"] > MAX_TOTAL_BYTES:
            skip_reasons["max_total_bytes_limit"] = (
                skip_reasons.get("max_total_bytes_limit", 0) + 1
            )
            continue
        selected.append(item)
        total_bytes += item["size"]

    findings: list[dict[str, Any]] = []
    deps: list[dict[str, str]] = []
    inspected_count = 0
    rate_limited = False

    def _inspect_one(item: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, str]], bool]:
        path = item["path"]
        resp = fetch_file_content(owner, repo, path, default_branch, token)
        if resp.get("binary") or not resp.get("content"):
            return [], [], False
        content = resp["content"]
        local_findings: list[dict[str, Any]] = []
        local_deps: list[dict[str, str]] = []
        lower = path.lower()
        name = lower.split("/")[-1]

        local_findings.extend(_scan_secrets(path, content))
        local_findings.extend(_scan_generic_patterns(path, content))

        if lower.endswith(".py"):
            local_findings.extend(_scan_python_ast(path, content))
        elif name == "package.json":
            pf, pd = _scan_package_json(path, content)
            local_findings.extend(pf)
            local_deps.extend(pd)
        elif name == "requirements.txt" or (name.startswith("requirements") and name.endswith(".txt")):
            local_deps.extend(_parse_requirements_txt(path, content))
        elif lower.startswith(".github/workflows/") and lower.endswith((".yml", ".yaml")):
            local_findings.extend(_scan_workflow_yaml(path, content))

        return local_findings, local_deps, True

    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        future_map = {pool.submit(_inspect_one, item): item for item in selected}
        for future in concurrent.futures.as_completed(future_map):
            try:
                f_list, d_list, counted = future.result()
                if counted:
                    inspected_count += 1
                else:
                    skip_reasons["binary_or_unreadable"] = (
                        skip_reasons.get("binary_or_unreadable", 0) + 1
                    )
                findings.extend(f_list)
                deps.extend(d_list)
            except HTTPException as exc:
                if exc.status_code == 429:
                    rate_limited = True
                    skip_reasons["github_rate_limit"] = (
                        skip_reasons.get("github_rate_limit", 0) + 1
                    )
                else:
                    skip_reasons["fetch_error"] = skip_reasons.get("fetch_error", 0) + 1

    advisories, osv_status = query_osv_vulnerabilities(deps)

    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    findings.sort(key=lambda f: (severity_order.get(f["severity"], 5), f["file_path"]))

    summary_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0}
    for f in findings:
        if f["severity"] in summary_counts:
            summary_counts[f["severity"]] += 1

    skipped_count = max(0, total_discovered - inspected_count)
    coverage_pct = (
        round((inspected_count / total_discovered) * 100, 1) if total_discovered > 0 else 0.0
    )
    scan_complete = (not tree_truncated) and (not rate_limited) and (skipped_count == 0)

    result = {
        "repository": {
            "owner": owner,
            "name": repo,
            "full_name": repo_data.get("full_name", f"{owner}/{repo}"),
            "default_branch": default_branch,
            "html_url": repo_data.get("html_url", f"https://github.com/{owner}/{repo}"),
        },
        "disclaimer": (
            "Static repository inspection only. Findings are indicators for human review. "
            "This scan cannot guarantee that a repository is malware-free."
        ),
        "coverage": {
            "total_files_discovered": total_discovered,
            "files_inspected": inspected_count,
            "files_skipped": skipped_count,
            "coverage_percent": coverage_pct,
            "bytes_inspected": total_bytes,
            "scan_complete": scan_complete,
            "tree_truncated": tree_truncated,
            "rate_limited": rate_limited,
            "skip_reasons": skip_reasons,
        },
        "severity_counts": summary_counts,
        "findings": findings,
        "dependency_advisories": advisories,
        "dependencies_checked": len(deps),
        "osv_status": osv_status,
    }

    if not token:
        with _cache_lock:
            _scan_cache[cache_key] = (now, result)

    return result
