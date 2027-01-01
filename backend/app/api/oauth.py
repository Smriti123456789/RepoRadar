import base64
import hashlib
import secrets
import sqlite3
import time
from urllib.parse import urlencode

import httpx
from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse, JSONResponse
from pydantic import EmailStr, TypeAdapter

from app.api.auth import (COOKIE, database, github_token, limit, profile, check_origin,
                          session_hash, start_session)
from app.core.config import settings

router = APIRouter(prefix="/auth", dependencies=[Depends(check_origin)])
GH = "https://api.github.com"
LOGIN = "https://github.com/login/oauth"


def callback():
    return f"{settings.api_origin.rstrip('/')}{settings.api_v1_prefix}/auth/oauth/github/callback"


@router.post("/oauth/github")
def begin(request: Request, connect: bool = False, db=Depends(limit)):
    client_id = settings.github_client_id
    if not client_id or not settings.github_client_secret:
        raise HTTPException(503, "GitHub sign-in is not configured on this server.")
    if connect and not profile(request, db):
        raise HTTPException(401, "Sign in before connecting GitHub.")
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(48)
    db.execute("DELETE FROM oauth WHERE expires<=?", (time.time(),))
    db.execute("INSERT INTO oauth VALUES (?,?,?,?,?,?)",
               (state, "github", verifier, request.headers["origin"],
                session_hash(request) if connect else None, time.time()+600))
    params = dict(client_id=client_id, redirect_uri=callback(), state=state,
                  response_type="code", code_challenge_method="S256",
                  code_challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("="))
    result = JSONResponse({"url": LOGIN + "/authorize?" + urlencode(params)},
                          headers={"Cache-Control": "no-store"})
    result.set_cookie("rr_oauth", state, httponly=True, samesite="lax", max_age=600,
                      secure=settings.api_origin.startswith("https://"))
    return result


def get_json(client, url):
    result = client.get(url)
    result.raise_for_status()
    return result.json()


def exchange(code, verifier, connect):
    with httpx.Client(headers={"Accept": "application/json"}, timeout=15) as client:
        response = client.post(LOGIN + "/access_token", data={
            "client_id": settings.github_client_id,
            "client_secret": settings.github_client_secret,
            "code": code, "code_verifier": verifier, "redirect_uri": callback(),
            "grant_type": "authorization_code",
        })
        response.raise_for_status()
        token = response.json()
        client.headers["Authorization"] = "Bearer " + token["access_token"]
        info = get_json(client, GH + "/user")
        if not connect:
            emails = get_json(client, GH + "/user/emails")
            info["email"] = next((x["email"] for x in emails if x["primary"] and x["verified"]), None)
        return info, token


@router.get("/oauth/github/callback")
def finish(request: Request, state: str = "", code: str = "", db=Depends(database)):
    if not state or state != request.cookies.get("rr_oauth"):
        raise HTTPException(400, "Invalid sign-in request. Please start again.")
    with db:
        flow = db.execute("DELETE FROM oauth WHERE state=? AND provider=? AND expires>? RETURNING *",
                          (state, "github", time.time())).fetchone()
    if not flow:
        raise HTTPException(400, "Expired sign-in request. Please start again.")
    origin = flow["origin"]
    connect = flow["session"] is not None
    def redirect(status):
        result = RedirectResponse(origin + "/?account=" + status + ("#scene-5" if connect else ""), 303,
                                  headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})
        result.delete_cookie("rr_oauth")
        return result

    if not code:
        return redirect("cancelled")
    if connect and (session_hash(request) != flow["session"] or not profile(request, db)):
        return redirect("expired")
    try:
        info, token = exchange(code, flow["verifier"], connect)
        result = redirect("connected")
        with db:
            if connect:
                raw = request.cookies[COOKIE]
            else:
                identity = db.execute("SELECT email FROM identities WHERE provider=? AND subject=?",
                                      ("github", str(info["id"]))).fetchone()
                if identity:
                    email = identity["email"]
                else:
                    email = TypeAdapter(EmailStr).validate_python(info.get("email")).casefold()
                    # Local email ownership is unverified. Never merge accounts by address.
                    parts = (info.get("name") or info.get("login") or email.split("@")[0]).split(maxsplit=1)
                    db.execute("INSERT INTO users VALUES (?,?,?,NULL,NULL)",
                               (email, parts[0][:60], parts[1][:60] if len(parts)>1 else ""))
                    db.execute("INSERT INTO identities VALUES (?,?,?)", ("github", str(info["id"]), email))
                raw = secrets.token_urlsafe(32)
                start_session(db, request, result, email, raw)
            expires = time.time() + min(int(token.get("expires_in", 28800)), 28800)
            encrypted = Fernet(raw.encode().ljust(44, b"=")).encrypt(token["access_token"].encode())
            db.execute("INSERT OR REPLACE INTO github VALUES (?,?,?,?)",
                       (hashlib.sha256(raw.encode()).digest(), info["login"], encrypted, expires))
        return result
    except sqlite3.IntegrityError:
        return redirect("existing")
    except (httpx.HTTPError, KeyError, ValueError, TypeError, IndexError):
        return redirect("failed")


@router.post("/github/disconnect")
def disconnect(request: Request, db=Depends(database)):
    db.execute("DELETE FROM github WHERE session=?", (session_hash(request),))


@router.get("/github/repos")
def repositories(page: int = Query(1, ge=1), token=Depends(github_token)):
    if not token:
        raise HTTPException(401, "Connect GitHub to browse repositories.")
    try:
        with httpx.Client(headers={"Authorization": "Bearer "+token}, timeout=15) as client:
            response = client.get(GH+"/user/repos", params={
                "visibility":"all", "sort":"updated", "per_page":100, "page":page,
                "affiliation":"owner,collaborator,organization_member",
            })
            response.raise_for_status()
            return {"repos": [{"name": r["full_name"], "private": r["private"]} for r in response.json()],
                    "more": "next" in response.links, "app": settings.github_app_slug}
    except httpx.HTTPError:
        raise HTTPException(502, "Could not load repositories. Check GitHub access or reconnect.") from None
