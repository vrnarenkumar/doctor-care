from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Dr Care API"
    database_url: Optional[str] = None
    local_database_url: str = "sqlite:///./dr_care.db"
    use_postgres: bool = False
    postgres_host: str = "127.0.0.1"
    postgres_port: int = 5432
    postgres_db: str = "dr_care"
    postgres_user: str = "postgres"
    postgres_password: str = "postgres"
    jwt_secret_key: str = "change-this-in-env"
    jwt_algorithm: str = "HS256"
    access_token_exp_minutes: int = 60
    cors_origins: list[str] = [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://0.0.0.0:5173",
    ]
    cors_origin_regex: str = (
        r"^https?://(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
    )

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        if self.use_postgres:
            return (
                f"postgresql+psycopg://{self.postgres_user}:{self.postgres_password}"
                f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
            )
        return self.local_database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
