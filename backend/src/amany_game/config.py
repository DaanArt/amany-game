"""Runtime settings read from environment variables."""

import os
import re
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]

# The PIN screen numpad accepts up to 8 digits; 6 is the floor for a public URL.
_PIN_PATTERN = re.compile(r"\d{6,8}")
_MIN_SECRET_LENGTH = 32
_PLACEHOLDER_PREFIX = "change-me"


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
    if not _PIN_PATTERN.fullmatch(pin):
        raise RuntimeError("AMANY_PIN must be 6 to 8 digits")
    if len(secret) < _MIN_SECRET_LENGTH or secret.startswith(_PLACEHOLDER_PREFIX):
        raise RuntimeError(f"AMANY_SECRET must be a random string of at least {_MIN_SECRET_LENGTH} characters")
    return Settings(
        pin=pin,
        secret=secret,
        db_path=Path(os.environ.get("AMANY_DB_PATH", REPO_ROOT / "backend" / "data" / "amany.db")),
        cookie_secure=os.environ.get("AMANY_COOKIE_SECURE", "false").lower() == "true",
        frontend_dist=Path(os.environ.get("AMANY_FRONTEND_DIST", REPO_ROOT / "frontend" / "dist")),
    )
