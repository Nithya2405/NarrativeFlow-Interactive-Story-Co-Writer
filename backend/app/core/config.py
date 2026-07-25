"""
Application configuration – reads from environment variables.
Never commit secrets. Use .env in development, proper secrets management in prod.
"""
from pydantic_settings import BaseSettings
from typing import List
import secrets


class Settings(BaseSettings):
    # ── App ───────────────────────────────────────────────────────────────────
    APP_NAME: str = "NarrativeFlow"
    DEBUG: bool = False
    SECRET_KEY: str = secrets.token_urlsafe(64)

    # ── Database ──────────────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://narrativeflow:password@localhost:5432/narrativeflow"

    # ── JWT ───────────────────────────────────────────────────────────────────
    JWT_SECRET_KEY: str = secrets.token_urlsafe(64)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24        # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── Ollama ────────────────────────────────────────────────────────────────
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_DEFAULT_MODEL: str = "llama3.2"
    OLLAMA_TIMEOUT: int = 120
    OLLAMA_MAX_TOKENS: int = 1024

    # ── Generation ────────────────────────────────────────────────────────────
    GENERATION_TEMPERATURE: float = 0.88
    GENERATION_TOP_P: float = 0.92
    GENERATION_REPEAT_PENALTY: float = 1.1

    # ── Memory ────────────────────────────────────────────────────────────────
    HOT_MEMORY_WINDOW: int = 8
    COMPRESS_AT_MESSAGES: int = 20
    SUMMARY_MAX_WORDS: int = 350

    # ── Security ─────────────────────────────────────────────────────────────
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:3001"]
    ALLOWED_HOSTS: List[str] = ["localhost", "narrativeflow.app"]
    BCRYPT_ROUNDS: int = 12

    # ── Rate Limiting ─────────────────────────────────────────────────────────
    RATE_LIMIT_AUTH: str = "10/minute"
    RATE_LIMIT_GENERATE: str = "30/minute"
    RATE_LIMIT_DEFAULT: str = "100/minute"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
