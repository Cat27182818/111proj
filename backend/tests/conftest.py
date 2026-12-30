"""pytest 公共夹具。

约定：
- 测试使用独立的 TEST_DATABASE_URL，未提供时直接报错，绝不回退到开发库；
- session 级：确保测试库存在，并通过 Alembic 迁移建表；
- function 级：连接 + 外层事务，用例内通过 savepoint 提交，结束整体回滚，互不污染。
"""

from __future__ import annotations

import os
import random
import sys
from collections.abc import Callable, Generator
from datetime import datetime, timedelta, timezone
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from psycopg import sql as psycopg_sql
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# 优先读取 backend/.env（不覆盖已存在的环境变量），与本地开发保持一致。
load_dotenv(BACKEND_DIR / ".env")

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "").strip()
if not TEST_DATABASE_URL:
    raise RuntimeError(
        "运行测试前请设置 TEST_DATABASE_URL（独立的测试数据库），"
        "例如：postgresql+psycopg://postgres:postgres@localhost:5432/textlab_test"
    )

# 让应用配置指向测试库，确保导入 app 时不会触碰开发库。
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("ALLOWED_ORIGINS", "http://localhost:3000")

from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import History  # noqa: E402


def make_alembic_config(database_url: str) -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", database_url)
    return cfg


def _ensure_database(database_url: str) -> None:
    parsed = make_url(database_url)
    database = parsed.database
    if not database:
        raise RuntimeError("TEST_DATABASE_URL 必须包含数据库名")
    conninfo = psycopg.conninfo.make_conninfo(
        host=parsed.host or "localhost",
        port=parsed.port or 5432,
        user=parsed.username or "postgres",
        password=parsed.password or "",
        dbname="postgres",
    )
    with psycopg.connect(conninfo, autocommit=True) as conn:
        exists = conn.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (database,)
        ).fetchone()
        if not exists:
            conn.execute(
                psycopg_sql.SQL("CREATE DATABASE {}").format(psycopg_sql.Identifier(database))
            )


@pytest.fixture(scope="session")
def test_engine() -> Generator[Engine, None, None]:
    _ensure_database(TEST_DATABASE_URL)
    command.upgrade(make_alembic_config(TEST_DATABASE_URL), "head")
    engine = create_engine(
        TEST_DATABASE_URL, pool_pre_ping=True, connect_args={"options": "-c timezone=UTC"}
    )
    yield engine
    engine.dispose()


@pytest.fixture()
def db_session(test_engine: Engine) -> Generator[Session, None, None]:
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint", expire_on_commit=False)
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture()
def client_factory(db_session: Session) -> Generator[Callable[[], TestClient], None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    clients: list[TestClient] = []

    def _make() -> TestClient:
        test_client = TestClient(app)
        test_client.__enter__()
        clients.append(test_client)
        return test_client

    try:
        yield _make
    finally:
        for test_client in clients:
            test_client.__exit__(None, None, None)
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture()
def client(client_factory: Callable[[], TestClient]) -> TestClient:
    return client_factory()


@pytest.fixture()
def seed_history(db_session: Session) -> dict[str, str]:
    """预置两个会话：A 有 12 条（插入顺序打乱，用于验证按 created_at 排序），B 有 2 条。"""
    session_a = "a" * 32
    session_b = "b" * 32
    base = datetime(2026, 1, 1, 8, 0, 0, tzinfo=timezone.utc)
    records: list[History] = []
    for index in range(12):
        records.append(
            History(
                session_id=session_a,
                text=f"会话A的记录{index}",
                score=0.5,
                label="中性",
                pinyin="huì huà a de jì lù",
                created_at=base + timedelta(minutes=index),
            )
        )
    for index in range(2):
        records.append(
            History(
                session_id=session_b,
                text=f"会话B的记录{index}",
                score=0.8,
                label="偏积极",
                pinyin="huì huà b de jì lù",
                created_at=base + timedelta(minutes=100 + index),
            )
        )
    random.Random(42).shuffle(records)
    db_session.add_all(records)
    db_session.commit()
    return {"session_a": session_a, "session_b": session_b}
