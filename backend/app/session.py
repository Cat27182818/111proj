"""访客会话：基于 HttpOnly cookie 的 session_id（uuid4 hex，30 天）。"""

import re
from uuid import uuid4

from fastapi import Request, Response

from app.config import settings

SESSION_COOKIE_NAME = "session_id"
SESSION_TTL_DAYS = 30
SESSION_TTL_SECONDS = 60 * 60 * 24 * SESSION_TTL_DAYS

_SESSION_ID_PATTERN = re.compile(r"^[0-9a-f]{32}$")


def new_session_id() -> str:
    return uuid4().hex


def is_valid_session_id(value: str | None) -> bool:
    return bool(value and _SESSION_ID_PATTERN.fullmatch(value))


def read_session_id(request: Request) -> str | None:
    value = request.cookies.get(SESSION_COOKIE_NAME)
    return value if is_valid_session_id(value) else None


def resolve_session(request: Request) -> tuple[str, bool]:
    """返回 (session_id, 是否新建)。无有效 cookie 时生成新的会话标识。"""
    existing = read_session_id(request)
    if existing is not None:
        return existing, False
    return new_session_id(), True


def set_session_cookie(response: Response, session_id: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_id,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
