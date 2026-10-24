from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from amany_game.config import Settings
from amany_game.main import create_app


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        pin="2468",
        secret="test-secret",
        db_path=tmp_path / "amany.db",
        cookie_secure=False,
        frontend_dist=tmp_path / "no-dist",
    )


@pytest.fixture
def client(settings):
    return TestClient(create_app(settings))


@pytest.fixture
def authed(client):
    assert client.post("/api/login", json={"pin": "2468"}).status_code == 204
    return client


def test_requires_login(client):
    assert client.get("/api/state").status_code == 401
    assert client.post("/api/chests/golden", json={"request_id": "g"}).status_code == 401


def test_wrong_pin(client):
    assert client.post("/api/login", json={"pin": "0000"}).status_code == 401


def test_login_then_state(authed):
    assert authed.get("/api/state").json()["coins"] == 0


def test_cookie_survives_app_restart(settings):
    c1 = TestClient(create_app(settings))
    c1.post("/api/login", json={"pin": "2468"})
    c2 = TestClient(create_app(settings))
    c2.cookies = c1.cookies
    assert c2.get("/api/state").status_code == 200


def test_forged_cookie_rejected(client):
    client.cookies.set("amany_session", "forged")
    assert client.get("/api/state").status_code == 401


def test_complete_flow_and_idempotency(authed):
    body = {"run_id": "r1", "seconds_left": 70}
    a = authed.post("/api/levels/time.analog.1/complete", json=body).json()
    b = authed.post("/api/levels/time.analog.1/complete", json=body).json()
    assert a["chest"] == b["chest"]
    assert a["stars"] == 3
    assert sum(f["count"] for f in b["state"]["figures"]) == 1


def test_error_codes(authed):
    def complete(level_id, run_id, left):
        return authed.post(f"/api/levels/{level_id}/complete", json={"run_id": run_id, "seconds_left": left})

    assert complete("time.analog.2", "x", 5).status_code == 409
    assert complete("bogus", "y", 5).status_code == 404
    assert complete("time.analog.1", "z", -1).status_code == 422
    assert authed.post("/api/chests/golden", json={"request_id": "g"}).status_code == 402


def test_lockout(client):
    for _ in range(10):
        client.post("/api/login", json={"pin": "0000"})
    assert client.post("/api/login", json={"pin": "2468"}).status_code == 429


def test_serves_frontend_when_built(settings):
    settings.frontend_dist.mkdir()
    (settings.frontend_dist / "index.html").write_text("<h1>Amany</h1>")
    client = TestClient(create_app(settings))
    assert "Amany" in client.get("/").text
    assert client.get("/api/state").status_code == 401


def test_changing_the_pin_logs_everyone_out(settings):
    c1 = TestClient(create_app(settings))
    c1.post("/api/login", json={"pin": "2468"})
    settings.pin = "1357"
    c2 = TestClient(create_app(settings))
    c2.cookies = c1.cookies
    assert c2.get("/api/state").status_code == 401


def test_api_docs_are_not_public(client):
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404
