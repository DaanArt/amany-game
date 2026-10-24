"""Runtime settings read from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]


@dataclass
class Settings:
    pin: str
    secret: str
    db_path: Path
    cookie_secure: bool
    frontend_dist: Path


def load_settings() -> Settings:
    try:
        pin = os.environ["AMANY_PIN"]
        secret = os.environ["AMANY_SECRET"]
    except KeyError as missing:
        raise RuntimeError(f"Environment variable {missing} is required") from None
    return Settings(
        pin=pin,
        secret=secret,
        db_path=Path(os.environ.get("AMANY_DB_PATH", REPO_ROOT / "backend" / "data" / "amany.db")),
        cookie_secure=os.environ.get("AMANY_COOKIE_SECURE", "false").lower() == "true",
        frontend_dist=Path(os.environ.get("AMANY_FRONTEND_DIST", REPO_ROOT / "frontend" / "dist")),
    )
