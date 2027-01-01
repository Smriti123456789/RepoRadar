import asyncio
import json
import queue
import threading
from typing import Any, Iterator

from app.api.auth import github_token
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.services.ai_service import ask_gemini
from app.services.github_service import analyze_repository, fetch_file_content

router = APIRouter(prefix="/repos", tags=["repositories"])


class AnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=3, max_length=300)


class FileContentRequest(BaseModel):
    owner: str = Field(..., min_length=1, max_length=100)
    repo: str = Field(..., min_length=1, max_length=100)
    path: str = Field(..., min_length=1, max_length=500)
    ref: str | None = None


class FilePath(BaseModel):
    path: str = Field(max_length=4096)


class Directory(BaseModel):
    name: str = Field(max_length=512)


class RepoContext(BaseModel):
    full_name: str = Field(min_length=1, max_length=300)
    description: str = Field(default="", max_length=4096)
    primary_language: str = Field(default="", max_length=128)
    top_directories: list[Directory] = Field(default_factory=list)
    key_files: list[str] = Field(default_factory=list)
    large_files: list[FilePath] = Field(default_factory=list)
    flat_files: list[FilePath] = Field(default_factory=list)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    repo_context: RepoContext
    active_file_path: str | None = Field(default=None, max_length=4096)
    active_file_excerpt: str | None = Field(default=None, max_length=4000)


@router.get("/status")
def integration_status(token=Depends(github_token)) -> dict[str, bool | str]:
    """Report which backend integrations are configured (never exposes secrets)."""
    return {
        "github_token_configured": bool(token),
        "ai_configured": bool(settings.gemini_api_key),
        "ai_model": settings.gemini_model,
    }


@router.post("/analyze")
async def analyze_repo_endpoint(body: AnalyzeRequest, token=Depends(github_token)) -> dict[str, Any]:
    """Validate a GitHub repository URL and return real repository intelligence."""
    try:
        return await asyncio.to_thread(analyze_repository, body.url, token=token)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/analyze/stream")
def analyze_repo_stream_endpoint(url: str = Query(..., min_length=3, max_length=300), token=Depends(github_token)) -> StreamingResponse:
    """Stream real analysis stage updates via Server-Sent Events (no fake percentages)."""
    event_queue: queue.Queue[dict[str, Any] | None] = queue.Queue()

    def worker() -> None:
        try:
            def on_progress(stage: str, detail: str) -> None:
                event_queue.put({"type": "stage", "stage": stage, "detail": detail})

            result = analyze_repository(url, on_progress=on_progress, token=token)
            event_queue.put({"type": "result", "data": result})
        except ValueError as exc:
            event_queue.put({"type": "error", "status": 400, "detail": str(exc)})
        except HTTPException as exc:
            event_queue.put({"type": "error", "status": exc.status_code, "detail": str(exc.detail)})
        except Exception:
            event_queue.put(
                {"type": "error", "status": 500, "detail": "Unexpected backend error during analysis."}
            )
        finally:
            event_queue.put(None)

    threading.Thread(target=worker, daemon=True).start()

    def event_generator() -> Iterator[str]:
        while True:
            item = event_queue.get()
            if item is None:
                break
            yield f"data: {json.dumps(item)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "private, no-store",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/file")
async def file_content_endpoint(body: FileContentRequest, token=Depends(github_token)) -> dict[str, Any]:
    """Fetch decoded text content of a repository file via GitHub API."""
    return await asyncio.to_thread(
        fetch_file_content, body.owner, body.repo, body.path, body.ref, token
    )


@router.post("/ask")
async def ask_ai_endpoint(body: AskRequest) -> dict[str, Any]:
    """Answer repository questions using Gemini API (returns 503 if unconfigured)."""
    return await asyncio.to_thread(
        ask_gemini,
        body.question,
        body.repo_context.model_dump(),
        body.active_file_path,
        body.active_file_excerpt,
    )
