import asyncio
import json
import urllib.error
import urllib.request
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter(prefix="/ezra", tags=["ezra"])


class EzraMessage(BaseModel):
    role: str = Field(..., pattern="^(user|model)$")
    text: str = Field(..., min_length=1, max_length=12000)


class EzraChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: list[EzraMessage] = Field(default_factory=list, max_length=10)


def _call_ezra_gemini(message: str, history: list[EzraMessage]) -> dict[str, Any]:
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "Ezra requires GEMINI_API_KEY in backend/.env to answer live questions. "
                "Add the key and restart FastAPI to activate Ezra."
            ),
        )

    system_prompt = (
        "You are Ezra, a friendly, sharp, concise AI assistant built into RepoRadar "
        "(a GitHub repository intelligence and security analysis platform). "
        "Help the user clearly with coding, GitHub repositories, architecture, debugging, or general questions. "
        "Never invent facts about private repositories you cannot see."
    )

    contents: list[dict[str, Any]] = []
    for item in history[-10:]:
        contents.append({"role": item.role, "parts": [{"text": item.text}]})
    contents.append({"role": "user", "parts": [{"text": message.strip()}]})

    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )
    payload = json.dumps(
        {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.4, "maxOutputTokens": 650},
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
            status_code=502,
            detail=f"Network error contacting Gemini API: {exc.reason}",
        ) from exc

    candidates = data.get("candidates") or []
    parts = (candidates[0].get("content", {}).get("parts") or []) if candidates else []
    reply = "".join(p.get("text", "") for p in parts).strip()

    if not reply:
        raise HTTPException(status_code=502, detail="Ezra received an empty response from Gemini.")

    return {"reply": reply, "model": settings.gemini_model}


@router.post("/chat")
async def ezra_chat_endpoint(body: EzraChatRequest) -> dict[str, Any]:
    """Chat with Ezra (backend-only Gemini proxy; returns 503 if unconfigured)."""
    return await asyncio.to_thread(_call_ezra_gemini, body.message, body.history)
