from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any

from fastapi import HTTPException

from app.core.config import settings


def ask_gemini(
    question: str,
    repo_context: dict[str, Any],
    active_file_path: str | None = None,
    active_file_excerpt: str | None = None,
) -> dict[str, Any]:
    """Query Gemini API with grounded repository context. Never fabricates responses."""
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "Gemini AI is not configured on the backend. "
                "Add GEMINI_API_KEY to backend/.env and restart FastAPI to enable live AI explanations."
            ),
        )

    cleaned_q = question.strip()
    if not cleaned_q:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    context_lines = [
        f"Repository: {repo_context.get('full_name', 'unknown')}",
        f"Description: {repo_context.get('description', 'none')}",
        f"Primary language: {repo_context.get('primary_language', 'unknown')}",
        f"Top directories: {', '.join(d.get('name', '') for d in repo_context.get('top_directories', [])[:12])}",
        f"Key config files: {', '.join(repo_context.get('key_files', [])[:12])}",
        f"Large files: {', '.join(f.get('path', '') for f in repo_context.get('large_files', [])[:8])}",
        f"Sample file paths: {', '.join(f.get('path', '') for f in repo_context.get('flat_files', [])[:60])}",
    ]
    if active_file_path and active_file_excerpt:
        context_lines.append(
            f"\nCurrently open file ({active_file_path}):\n{active_file_excerpt[:4000]}"
        )

    prompt = (
        "You are RepoRadar, a concise software architecture assistant. "
        "Answer the developer's question strictly using the repository metadata and file excerpt provided below. "
        "If the provided context does not contain enough information, say so clearly instead of guessing.\n\n"
        + "\n".join(context_lines)
        + f"\n\nQuestion: {cleaned_q}"
    )

    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )
    payload = json.dumps(
        {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.25, "maxOutputTokens": 600},
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    req.add_unredirected_header("x-goog-api-key", settings.gemini_api_key)
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API returned HTTP {exc.code}. Check GEMINI_API_KEY and model access.",
        ) from exc
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail="Gemini timed out. Please retry.") from exc
    except urllib.error.URLError as exc:
        raise HTTPException(
            status_code=502, detail=f"Network error contacting Gemini API: {exc.reason}"
        ) from exc

    candidates = data.get("candidates") or []
    parts = (candidates[0].get("content", {}).get("parts") or []) if candidates else []
    answer = "".join(p.get("text", "") for p in parts).strip()

    if not answer:
        raise HTTPException(
            status_code=502,
            detail="Gemini API returned an empty response.",
        )

    return {
        "answer": answer,
        "model": settings.gemini_model,
        "references": [active_file_path] if active_file_path else repo_context.get("key_files", [])[:3],
    }
