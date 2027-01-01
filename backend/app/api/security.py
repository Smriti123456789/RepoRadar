import asyncio
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.security_service import DEFAULT_MAX_FILES, scan_repository_security

router = APIRouter(prefix="/security", tags=["security"])


class SecurityScanRequest(BaseModel):
    url: str = Field(..., min_length=3, max_length=300)
    max_files: int = Field(default=DEFAULT_MAX_FILES, ge=1, le=80)
    ref: str | None = None


@router.post("/scan")
async def security_scan_endpoint(body: SecurityScanRequest) -> dict[str, Any]:
    """Run static security analysis via GitHub REST API and OSV.dev (no clone, no execution)."""
    try:
        return await asyncio.to_thread(
            scan_repository_security, body.url, body.max_files, body.ref
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
