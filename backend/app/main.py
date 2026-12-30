"""应用组装：CORS、路由挂载、统一错误处理。启动时不建表，表结构由 Alembic 管理。"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.routers import profile, text_lab
from app.schemas import HealthOut

logger = logging.getLogger("text_lab")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # 表结构只由 alembic/versions 管理，这里刻意不执行 create_all。
    yield


app = FastAPI(
    title="文字实验室 API",
    description="中文文本情感分析与带声调拼音服务",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _field_name(location: tuple[object, ...] | list[object]) -> str:
    parts = [str(part) for part in location if part not in ("body", "query", "path", "header", "cookie")]
    return ".".join(parts)


def _validation_message(exc: RequestValidationError) -> str:
    errors = exc.errors()
    if not errors:
        return "请求参数不合法"
    error = errors[0]
    field = _field_name(error.get("loc", ()))
    error_type = error.get("type", "")
    ctx = error.get("ctx") or {}
    if error_type == "json_invalid":
        return "请求体不是合法的 JSON"
    if error_type == "missing":
        return f"缺少必填参数：{field or '请求体'}"
    if error_type == "string_too_long":
        return f"{field or '文本'} 长度不能超过 {ctx.get('max_length', 5000)} 个字符"
    if error_type in {"int_parsing", "int_type", "int_from_float"}:
        return f"参数 {field or '请求体'} 必须是整数"
    if error_type == "greater_than_equal":
        return f"参数 {field} 不能小于 {ctx.get('ge')}"
    if error_type == "less_than_equal":
        return f"参数 {field} 不能大于 {ctx.get('le')}"
    if error_type in {"string_type", "string_unicode"}:
        return f"参数 {field or '请求体'} 必须是字符串"
    return f"参数 {field or '请求体'} 不合法"


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": _validation_message(exc)})


@app.exception_handler(StarletteHTTPException)
async def handle_http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    detail = exc.detail if isinstance(exc.detail, str) else "请求失败"
    headers = getattr(exc, "headers", None)
    return JSONResponse(status_code=exc.status_code, content={"detail": detail}, headers=headers)


@app.exception_handler(Exception)
async def handle_unexpected_error(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("未处理的服务端异常", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "服务器内部错误，请稍后重试"})


@app.get("/api/health", response_model=HealthOut, tags=["health"], summary="健康检查（不查库）")
def health() -> HealthOut:
    return HealthOut(status="ok")


app.include_router(profile.router, prefix="/api/v1", tags=["profile"])
app.include_router(text_lab.router, prefix="/api/v1", tags=["text-lab"])
