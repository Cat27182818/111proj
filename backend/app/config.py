"""后端配置：所有可变项都从环境变量（或 backend/.env）读取，缺失时给出明确说明。"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import ValidationError, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    database_url: str
    allowed_origins: str
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    @property
    def cors_origins(self) -> list[str]:
        return [item.strip().rstrip("/") for item in self.allowed_origins.split(",") if item.strip()]

    @model_validator(mode="after")
    def _validate(self) -> "Settings":
        if not self.database_url.strip():
            raise ValueError("DATABASE_URL 不能为空")
        if not self.cors_origins:
            raise ValueError("ALLOWED_ORIGINS 不能为空，多个来源用英文逗号分隔")
        if "*" in self.cors_origins:
            raise ValueError("ALLOWED_ORIGINS 不能使用 *，请显式列出前端来源（需要携带 cookie）")
        if self.cookie_samesite == "none" and not self.cookie_secure:
            raise ValueError("COOKIE_SAMESITE=none 时必须同时设置 COOKIE_SECURE=true")
        return self


@lru_cache
def get_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as exc:
        problems: list[str] = []
        for error in exc.errors():
            field = ".".join(str(part) for part in error["loc"]) or "配置"
            if error["type"] == "missing":
                problems.append(f"{field.upper()}（缺失）")
            else:
                problems.append(f"{field.upper()}：{error['msg']}")
        hint = "后端配置无效，请检查环境变量或 backend/.env：" + "；".join(problems)
        raise RuntimeError(hint + "。可参考 backend/.env.example。") from exc


settings = get_settings()
