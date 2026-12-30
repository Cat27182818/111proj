"""迁移测试：在独立临时库上验证 Alembic upgrade / check / downgrade 与表结构。"""

from __future__ import annotations

import os
import uuid
from pathlib import Path

import psycopg
from alembic import command
from alembic.config import Config
from psycopg import sql as psycopg_sql
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _alembic_config(database_url: str) -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", database_url)
    return cfg


def _connect_kwargs(url: str, database: str | None = None) -> dict:
    parsed = make_url(url)
    return {
        "host": parsed.host or "localhost",
        "port": parsed.port or 5432,
        "user": parsed.username or "postgres",
        "password": parsed.password or "",
        "dbname": database or parsed.database,
    }


def _create_temp_database() -> tuple[str, str]:
    base_url = os.environ["TEST_DATABASE_URL"]
    name = f"textlab_mig_{uuid.uuid4().hex[:10]}"
    with psycopg.connect(**_connect_kwargs(base_url, "postgres"), autocommit=True) as conn:
        conn.execute(psycopg_sql.SQL("CREATE DATABASE {}").format(psycopg_sql.Identifier(name)))
    temp_url = make_url(base_url).set(database=name).render_as_string(hide_password=False)
    return name, temp_url


def _drop_temp_database(name: str) -> None:
    base_url = os.environ["TEST_DATABASE_URL"]
    with psycopg.connect(**_connect_kwargs(base_url, "postgres"), autocommit=True) as conn:
        conn.execute(
            psycopg_sql.SQL("DROP DATABASE IF EXISTS {} WITH (FORCE)").format(
                psycopg_sql.Identifier(name)
            )
        )


def test_migrations_on_empty_database() -> None:
    db_name, temp_url = _create_temp_database()
    engine = create_engine(temp_url)
    try:
        cfg = _alembic_config(temp_url)

        # 空库升级到 head，重复执行应无操作
        command.upgrade(cfg, "head")
        command.upgrade(cfg, "head")

        inspector = inspect(engine)
        assert "history" in inspector.get_table_names()
        columns = {column["name"]: column for column in inspector.get_columns("history")}
        assert list(columns) == ["id", "session_id", "text", "score", "label", "pinyin", "created_at"]
        assert inspector.get_pk_constraint("history")["constrained_columns"] == ["id"]

        with engine.connect() as conn:
            types = dict(
                conn.execute(
                    text(
                        "SELECT column_name, data_type FROM information_schema.columns "
                        "WHERE table_schema = 'public' AND table_name = 'history'"
                    )
                ).all()
            )
            nullable = dict(
                conn.execute(
                    text(
                        "SELECT column_name, is_nullable FROM information_schema.columns "
                        "WHERE table_schema = 'public' AND table_name = 'history'"
                    )
                ).all()
            )
            id_default = conn.execute(
                text(
                    "SELECT column_default FROM information_schema.columns "
                    "WHERE table_schema = 'public' AND table_name = 'history' AND column_name = 'id'"
                )
            ).scalar_one()
            index_definition = conn.execute(
                text(
                    "SELECT indexdef FROM pg_indexes "
                    "WHERE schemaname = 'public' AND tablename = 'history' "
                    "AND indexname = 'idx_history_session_created'"
                )
            ).scalar_one()

        assert types == {
            "id": "integer",
            "session_id": "text",
            "text": "text",
            "score": "real",
            "label": "text",
            "pinyin": "text",
            "created_at": "timestamp with time zone",
        }
        assert all(value == "NO" for value in nullable.values())
        assert id_default.startswith("nextval(")
        assert "session_id" in index_definition
        assert "created_at DESC" in index_definition

        # 模型与迁移一致
        command.check(cfg)

        # 至少可回退一步，并可以再次升级
        command.downgrade(cfg, "-1")
        assert "history" not in inspect(engine).get_table_names()
        command.upgrade(cfg, "head")
        assert "history" in inspect(engine).get_table_names()
    finally:
        engine.dispose()
        _drop_temp_database(db_name)
