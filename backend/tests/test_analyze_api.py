"""/api/v1/analyze 接口测试：正常落库、会话 cookie、失败路径。"""

from datetime import datetime

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import History
from app.services.analysis import label_for_score

TEXT = "今天天气真好，我很开心"


def _count_history(db_session: Session) -> int:
    return db_session.scalar(select(func.count()).select_from(History)) or 0


def test_analyze_success_returns_fields_and_persists(client, db_session: Session) -> None:
    before = _count_history(db_session)

    response = client.post("/api/v1/analyze", json={"text": TEXT})

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"text", "score", "label", "pinyin", "created_at"}
    assert body["text"] == TEXT
    assert isinstance(body["score"], float)
    assert 0.0 <= body["score"] <= 1.0
    assert body["score"] == round(body["score"], 2)
    assert body["label"] in {"偏积极", "偏消极", "中性"}
    assert body["label"] == label_for_score(body["score"])
    assert body["pinyin"] == "jīn tiān tiān qì zhēn hǎo ， wǒ hěn kāi xīn"
    assert "session_id" not in body

    created_at = datetime.fromisoformat(body["created_at"].replace("Z", "+00:00"))
    assert created_at.tzinfo is not None

    cookie = response.cookies.get("session_id")
    assert cookie is not None
    assert len(cookie) == 32
    assert all(ch in "0123456789abcdef" for ch in cookie)

    set_cookie = response.headers.get("set-cookie", "").lower()
    assert "httponly" in set_cookie
    assert "max-age=2592000" in set_cookie
    assert "samesite=lax" in set_cookie
    assert "path=/" in set_cookie

    assert _count_history(db_session) == before + 1
    row = db_session.scalars(select(History).order_by(History.id.desc())).first()
    assert row is not None
    assert row.session_id == cookie
    assert row.text == TEXT
    assert row.label == body["label"]
    assert row.pinyin == body["pinyin"]
    assert row.score == pytest.approx(body["score"], abs=1e-6)


def test_analyze_reuses_existing_session_cookie(client, db_session: Session) -> None:
    first = client.post("/api/v1/analyze", json={"text": "第一段文字"})
    assert first.status_code == 200
    session_id = first.cookies.get("session_id")
    assert session_id

    second = client.post("/api/v1/analyze", json={"text": "第二段文字"})
    assert second.status_code == 200
    assert "set-cookie" not in second.headers
    assert client.cookies.get("session_id") == session_id

    rows = list(
        db_session.scalars(
            select(History).where(History.session_id == session_id).order_by(History.id)
        ).all()
    )
    assert [row.text for row in rows] == ["第一段文字", "第二段文字"]
    assert {row.session_id for row in rows} == {session_id}


def test_analyze_replaces_invalid_session_cookie(client, db_session: Session) -> None:
    client.cookies.set("session_id", "not-a-valid-session-id")

    response = client.post("/api/v1/analyze", json={"text": "无效 cookie 也要能分析"})

    assert response.status_code == 200
    new_session = response.cookies.get("session_id")
    assert new_session and len(new_session) == 32
    assert new_session != "not-a-valid-session-id"
    row = db_session.scalars(select(History).order_by(History.id.desc())).first()
    assert row is not None and row.session_id == new_session


@pytest.mark.parametrize(
    ("payload", "expected_status"),
    [
        ({"text": ""}, 400),
        ({"text": "   \n\t  "}, 400),
        ({"text": "字" * 5001}, 422),
        ({}, 422),
        ({"text": 123}, 422),
        ({"text": None}, 422),
    ],
)
def test_analyze_rejects_invalid_text(
    client, db_session: Session, payload: dict, expected_status: int
) -> None:
    before = _count_history(db_session)

    response = client.post("/api/v1/analyze", json=payload)

    assert response.status_code == expected_status
    body = response.json()
    assert isinstance(body.get("detail"), str) and body["detail"]
    assert "set-cookie" not in response.headers
    assert _count_history(db_session) == before


def test_analyze_rejects_malformed_json(client) -> None:
    response = client.post(
        "/api/v1/analyze",
        content='{"text": ',
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 422
    body = response.json()
    assert isinstance(body.get("detail"), str) and body["detail"]
