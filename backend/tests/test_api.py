"""Tests for authentication, rate limiting and request validation.

No network access is needed: Supabase and Groq are replaced with fakes.
Run from the backend folder with:  pytest
"""

import pytest
from fastapi.testclient import TestClient

import main

client = TestClient(main.app)

GOOD_TOKEN = "good-token"
AUTH = {"Authorization": f"Bearer {GOOD_TOKEN}"}


@pytest.fixture(autouse=True)
def fake_services(monkeypatch):
    main._verified.clear()
    main._recent.clear()

    monkeypatch.setattr(main, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(main, "SUPABASE_KEY", "test-key")
    monkeypatch.setattr(
        main,
        "lookup_user",
        lambda token: "teacher-1" if token == GOOD_TOKEN else None,
    )
    monkeypatch.setattr(main, "ask_ai", lambda messages, max_tokens: "A fake answer")


def chat_body(text="Hello"):
    return {"messages": [{"role": "user", "content": text}], "language": "en"}


def generate_body(topic="Fractions"):
    return {
        "tool": "Create Lesson Plan",
        "class_level": "Class 5",
        "subject": "Mathematics",
        "topic": topic,
    }


def test_health():
    assert client.get("/health").json() == {"status": "healthy"}


def test_chat_requires_login():
    assert client.post("/chat", json=chat_body()).status_code == 401


def test_chat_rejects_unknown_token():
    response = client.post(
        "/chat", json=chat_body(), headers={"Authorization": "Bearer nope"}
    )
    assert response.status_code == 401


def test_chat_with_valid_token():
    response = client.post("/chat", json=chat_body(), headers=AUTH)
    assert response.status_code == 200
    assert response.json() == {"reply": "A fake answer"}


def test_chat_needs_a_final_user_message():
    body = {"messages": [{"role": "assistant", "content": "Hi"}], "language": "en"}
    assert client.post("/chat", json=body, headers=AUTH).status_code == 400


def test_generate_with_valid_token():
    response = client.post("/generate", json=generate_body(), headers=AUTH)
    assert response.status_code == 200
    assert response.json() == {"success": True, "result": "A fake answer"}


def test_generate_rejects_blank_topic():
    response = client.post("/generate", json=generate_body("   "), headers=AUTH)
    assert response.status_code == 400


def test_rate_limit_blocks_extra_requests(monkeypatch):
    monkeypatch.setattr(main, "REQUESTS_PER_MINUTE", 3)

    codes = [
        client.post("/chat", json=chat_body(), headers=AUTH).status_code
        for _ in range(4)
    ]
    assert codes == [200, 200, 200, 429]


def test_service_unavailable_without_supabase_settings(monkeypatch):
    monkeypatch.setattr(main, "SUPABASE_URL", "")
    response = client.post("/chat", json=chat_body(), headers=AUTH)
    assert response.status_code == 503


@pytest.mark.parametrize(
    "method,path",
    [
        ("get", "/test-embedding"),
        ("get", "/test-supabase"),
        ("post", "/test-knowledge-ingestion"),
        ("get", "/test-knowledge-search"),
    ],
)
def test_developer_routes_are_off_by_default(method, path):
    assert getattr(client, method)(path).status_code == 404


def test_developer_routes_work_when_enabled(monkeypatch):
    monkeypatch.setattr(main, "ENABLE_TEST_ROUTES", True)
    monkeypatch.setattr(main, "generate_embedding", lambda text, *a, **k: [0.1] * 8)
    response = client.get("/test-embedding")
    assert response.status_code == 200
    assert response.json()["dimensions"] == 8
