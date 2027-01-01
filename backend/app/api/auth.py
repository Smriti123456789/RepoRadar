import hashlib
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from cryptography.fernet import Fernet

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field, SecretStr, field_validator

from app.core.config import settings

DB = Path(__file__).resolve().parents[2] / ".accounts" / "users.sqlite3"
COOKIE = "rr_session"
LIFETIME = 7 * 86400


def check_origin(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    if request.method != "GET" and request.headers.get("origin") not in settings.cors_origins:
        raise HTTPException(403, "Untrusted origin.")


router = APIRouter(prefix="/auth", dependencies=[Depends(check_origin)])


class Credentials(BaseModel):
    email: EmailStr
    password: SecretStr = Field(min_length=12, max_length=128)


class Registration(Credentials):
    first_name: str = Field(min_length=1, max_length=60)
    last_name: str = Field(min_length=1, max_length=60)

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def clean_name(cls, value):
        return value.strip() if isinstance(value, str) else value


def database():
    DB.parent.mkdir(mode=0o700, exist_ok=True)
    with closing(sqlite3.connect(DB, check_same_thread=False)) as db:
        db.row_factory = sqlite3.Row
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                email TEXT PRIMARY KEY, first_name TEXT, last_name TEXT, salt BLOB, digest BLOB
            );
            CREATE TABLE IF NOT EXISTS sessions (token BLOB PRIMARY KEY, email TEXT, expires INTEGER);
            CREATE TABLE IF NOT EXISTS attempts (address TEXT, created INTEGER);
            CREATE TABLE IF NOT EXISTS identities (
                provider TEXT, subject TEXT, email TEXT UNIQUE, PRIMARY KEY(provider, subject)
            );
            CREATE TABLE IF NOT EXISTS oauth (
                state TEXT PRIMARY KEY, provider TEXT, verifier TEXT, origin TEXT,
                session BLOB, expires INTEGER
            );
            CREATE TABLE IF NOT EXISTS github (
                session BLOB PRIMARY KEY, login TEXT, access BLOB, expires INTEGER
            );
            CREATE TRIGGER IF NOT EXISTS unlink AFTER DELETE ON sessions
            BEGIN DELETE FROM github WHERE session=old.token; END;
        """)
        with db:
            yield db


def password_hash(password, salt):
    return hashlib.scrypt(password.get_secret_value().encode(), salt=salt,
                          n=2**15, r=8, p=3, maxmem=64 * 1024**2)


def session_hash(request):
    return hashlib.sha256(request.cookies.get(COOKIE, "").encode()).digest()


def github_token(request: Request, db=Depends(database)):
    row = db.execute("""SELECT access FROM github JOIN sessions ON session=token
                        WHERE token=? AND min(github.expires,sessions.expires)>?""",
                     (session_hash(request), time.time())).fetchone()
    if row:
        return Fernet(request.cookies[COOKIE].encode().ljust(44, b"=")).decrypt(row["access"]).decode()


def start_session(db, request, response, email, token=None):
    token = token or secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE expires <= ? OR token = ?", (time.time(), session_hash(request)))
    db.execute("INSERT INTO sessions VALUES (?, ?, ?)",
               (hashlib.sha256(token.encode()).digest(), email, time.time() + LIFETIME))
    response.set_cookie(COOKIE, token, max_age=LIFETIME, httponly=True, samesite="lax",
                        secure=settings.app_env != "development" or request.url.scheme == "https")
    return dict(db.execute("SELECT email, first_name, last_name FROM users WHERE email=?", (email,)).fetchone())


def limit(request: Request, db=Depends(database)):
    now = time.time()
    address = request.client.host
    with db:
        db.execute("DELETE FROM attempts WHERE created < ?", (now - 60,))
        if db.execute("SELECT count(*) FROM attempts WHERE address=?", (address,)).fetchone()[0] >= 10:
            raise HTTPException(429, "Too many attempts. Try again in a minute.")
        db.execute("INSERT INTO attempts VALUES (?, ?)", (address, now))
    return db


@router.post("/signup", status_code=201)
def signup(data: Registration, request: Request, response: Response, db=Depends(limit)):
    email = data.email.casefold()
    salt = secrets.token_bytes(16)
    try:
        db.execute("INSERT INTO users VALUES (?, ?, ?, ?, ?)",
                   (email, data.first_name, data.last_name, salt, password_hash(data.password, salt)))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Email already registered. Log in instead.") from None
    return start_session(db, request, response, email)


@router.post("/login")
def login(data: Credentials, request: Request, response: Response, db=Depends(limit)):
    email = data.email.casefold()
    user = db.execute("SELECT salt, digest FROM users WHERE email=?", (email,)).fetchone()
    digest = password_hash(data.password, user["salt"] if user and user["salt"] else bytes(16))
    if not user or not user["digest"] or not secrets.compare_digest(digest, user["digest"]):
        raise HTTPException(401, "Incorrect email or password.")
    return start_session(db, request, response, email)


@router.get("/me")
def profile(request: Request, db=Depends(database)):
    row = db.execute("""SELECT email, first_name, last_name, github.login AS github
                        FROM users JOIN sessions USING(email)
                        LEFT JOIN github ON session=token AND github.expires>?
                        WHERE token=? AND sessions.expires > ?""",
                     (time.time(), session_hash(request), time.time())).fetchone()
    return dict(row) if row else None


@router.post("/logout")
def logout(request: Request, response: Response, db=Depends(database)):
    db.execute("DELETE FROM sessions WHERE token=?", (session_hash(request),))
    response.delete_cookie(COOKIE)
