from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str = "postgresql://postgres:postgres@localhost:5432/link_previewer"
    secret_key: str = "change-me-in-production-use-a-long-random-string"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 24 hours

    # Rate limiting
    rate_limit_per_minute: int = 100

    # Cache settings
    cache_ttl_hours: int = 24

    # Metadata extraction
    request_timeout: int = 10
    max_content_length: int = 5 * 1024 * 1024  # 5MB

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
