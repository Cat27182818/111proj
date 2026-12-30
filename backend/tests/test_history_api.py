"""/api/v1/history 接口测试：会话隔离、倒序、limit、字段白名单。"""

import json

import pytest


def cookie_for(session_id: str) -> dict[str, str]:
    return {"cookie": f"session_id={session_id}"}


def test_history_returns_current_session_sorted_desc_with_default_limit(client, seed_history) -> None:
    session_a = seed_history["session_a"]

    response = client.get("/api/v1/history", headers=cookie_for(session_a))

    assert response.status_code == 200
    items = response.json()
    assert len(items) == 10
    assert [item["text"] for item in items] == [f"会话A的记录{i}" for i in range(11, 1, -1)]
    assert all(item["text"].startswith("会话A") for item in items)
    for item in items:
        assert set(item) == {"id", "text", "score", "label", "created_at"}
    assert "session_id" not in json.dumps(items, ensure_ascii=False)
    assert "set-cookie" not in response.headers


@pytest.mark.parametrize(
    ("limit", "expected_texts"),
    [
        (1, ["会话A的记录11"]),
        (3, ["会话A的记录11", "会话A的记录10", "会话A的记录9"]),
        (12, [f"会话A的记录{i}" for i in range(11, -1, -1)]),
        (50, [f"会话A的记录{i}" for i in range(11, -1, -1)]),
    ],
)
def test_history_respects_limit(client, seed_history, limit: int, expected_texts: list[str]) -> None:
    response = client.get(
        f"/api/v1/history?limit={limit}", headers=cookie_for(seed_history["session_a"])
    )
    assert response.status_code == 200
    assert [item["text"] for item in response.json()] == expected_texts


@pytest.mark.parametrize("limit", ["0", "51", "-1", "abc", "1.5"])
def test_history_rejects_invalid_limit(client, seed_history, limit: str) -> None:
    response = client.get(
        f"/api/v1/history?limit={limit}", headers=cookie_for(seed_history["session_a"])
    )
    assert response.status_code == 422
    body = response.json()
    assert isinstance(body.get("detail"), str) and body["detail"]


def test_two_sessions_cannot_see_each_other(client_factory, seed_history) -> None:
    client_a = client_factory()
    client_b = client_factory()

    # 两个客户端都通过分析接口拿到各自的新 cookie
    first_a = client_a.post("/api/v1/analyze", json={"text": "这是会话 A 的新记录"})
    first_b = client_b.post("/api/v1/analyze", json={"text": "这是会话 B 的新记录"})
    session_a = first_a.cookies.get("session_id")
    session_b = first_b.cookies.get("session_id")
    assert session_a and session_b and session_a != session_b

    history_a = client_a.get("/api/v1/history?limit=50").json()
    history_b = client_b.get("/api/v1/history?limit=50").json()

    texts_a = [item["text"] for item in history_a]
    texts_b = [item["text"] for item in history_b]
    assert texts_a == ["这是会话 A 的新记录"]
    assert texts_b == ["这是会话 B 的新记录"]

    # 预置数据的两个会话也彼此隔离
    seeded_a = client_a.get("/api/v1/history?limit=50", headers=cookie_for(seed_history["session_a"])).json()
    seeded_b = client_b.get("/api/v1/history?limit=50", headers=cookie_for(seed_history["session_b"])).json()
    assert {item["text"][:3] for item in seeded_a} == {"会话A"}
    assert {item["text"][:3] for item in seeded_b} == {"会话B"}
    assert len(seeded_a) == 12
    assert len(seeded_b) == 2


def test_history_without_or_with_invalid_cookie_returns_empty(client) -> None:
    no_cookie = client.get("/api/v1/history")
    assert no_cookie.status_code == 200
    assert no_cookie.json() == []
    assert "set-cookie" not in no_cookie.headers

    invalid_cookie = client.get("/api/v1/history", headers=cookie_for("not-valid"))
    assert invalid_cookie.status_code == 200
    assert invalid_cookie.json() == []
    assert "set-cookie" not in invalid_cookie.headers


def test_analyze_then_history_flow_orders_newest_first(client) -> None:
    for text in ("第一句", "第二句", "第三句"):
        assert client.post("/api/v1/analyze", json={"text": text}).status_code == 200

    response = client.get("/api/v1/history")
    assert response.status_code == 200
    items = response.json()
    assert [item["text"] for item in items] == ["第三句", "第二句", "第一句"]
    assert [item["id"] for item in items] == sorted((item["id"] for item in items), reverse=True)
    assert "session_id" not in response.text
