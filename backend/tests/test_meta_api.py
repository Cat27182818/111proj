"""健康检查、统一错误格式与 CORS 白名单测试。"""


def test_health_returns_ok(client) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_unknown_route_and_method_return_unified_detail(client) -> None:
    not_found = client.get("/api/v1/not-exists")
    assert not_found.status_code == 404
    assert isinstance(not_found.json().get("detail"), str)

    wrong_method = client.delete("/api/v1/history")
    assert wrong_method.status_code == 405
    assert isinstance(wrong_method.json().get("detail"), str)


def test_cors_allows_configured_origin_with_credentials(client) -> None:
    headers = {"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"}
    allowed = client.options("/api/v1/history", headers=headers)
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert allowed.headers.get("access-control-allow-credentials") == "true"

    blocked = client.options(
        "/api/v1/history",
        headers={"Origin": "http://evil.example.com", "Access-Control-Request-Method": "GET"},
    )
    assert blocked.headers.get("access-control-allow-origin") is None
