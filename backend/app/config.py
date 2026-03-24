import os
import secrets
import logging
from pathlib import Path
from dotenv import load_dotenv

# Load .env from the backend directory (parent of this file's directory)
_backend_dir = Path(__file__).resolve().parent.parent
load_dotenv(_backend_dir / ".env")

logger = logging.getLogger(__name__)


def _get_secret_key() -> str:
    key = os.getenv("SECRET_KEY", "")
    if not key or key == "change-me-in-production-use-openssl-rand-hex-32":
        key = secrets.token_hex(32)
        logger.warning(
            "SECRET_KEY not set or using default — generated a random key. "
            "Sessions will not persist across restarts. Set SECRET_KEY in .env."
        )
    return key


class Settings:
    PROJECT_NAME: str = "VELA — AI Life OS"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = "Production-grade AI-powered life management system"

    # Database — resolve relative SQLite paths against the backend directory
    _raw_db_url: str = os.getenv("DATABASE_URL", "sqlite:///./de_habit.db")

    @staticmethod
    def _resolve_db_url(url: str) -> str:
        if url.startswith("sqlite:///./") or url.startswith("sqlite:///de_"):
            db_file = url.replace("sqlite:///./", "").replace("sqlite:///", "")
            abs_path = (_backend_dir / db_file).resolve()
            return f"sqlite:///{abs_path}"
        return url

    DATABASE_URL: str = _resolve_db_url(_raw_db_url)

    # JWT
    SECRET_KEY: str = _get_secret_key()
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    FRONTEND_URLS: list[str] = []
    for _raw_url in os.getenv("FRONTEND_URLS", "").split(","):
        _url = _raw_url.strip().rstrip("/")
        if _url:
            FRONTEND_URLS.append(_url)
    CORS_LOCAL_ORIGIN_REGEX: str = (
        r"^https?://(localhost|127\.0\.0\.1)"
        r"(?::\d+)?$"
    )

    # OpenAI
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    # Google OAuth
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")

    # SMTP (for OTP emails)
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM: str = os.getenv("SMTP_FROM", "")

    # OTP
    OTP_EXPIRE_MINUTES: int = int(os.getenv("OTP_EXPIRE_MINUTES", "10"))


settings = Settings()
