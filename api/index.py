import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
os.environ.setdefault("APP_ENV", "production")
os.environ.setdefault("API_ORIGIN", "https://reporadar-pied.vercel.app")
os.environ.setdefault("CORS_ORIGINS", '["https://reporadar-pied.vercel.app"]')

from app.main import app
