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


# ---------------------------------------------------------------------------
# Homework
# ---------------------------------------------------------------------------


class FakeQuery:
    def __init__(self, db):
        self.db, self.filters, self.action, self.data = db, [], "select", None

    def select(self, *_):
        return self

    def insert(self, data):
        self.action, self.data = "insert", data
        return self

    def update(self, data):
        self.action, self.data = "update", data
        return self

    def limit(self, _):
        return self

    def eq(self, key, value):
        self.filters.append(lambda row: row.get(key) == value)
        return self

    def neq(self, key, value):
        self.filters.append(lambda row: row.get(key) != value)
        return self

    def lt(self, key, value):
        self.filters.append(lambda row: row.get(key, "") < value)
        return self

    def gte(self, key, value):
        self.filters.append(lambda row: row.get(key, "") >= value)
        return self

    def execute(self):
        if self.action == "insert":
            row = {
                "id": f"row-{len(self.db.rows) + 1}",
                "status": "processing",
                "created_at": main.homework._now().isoformat(),
                **self.data,
            }
            self.db.rows.append(row)
            return type("R", (), {"data": [dict(row)]})
        rows = [r for r in self.db.rows if all(f(r) for f in self.filters)]
        if self.action == "update":
            for row in rows:
                row.update(self.data)
        return type("R", (), {"data": [dict(r) for r in rows]})


class FakeDb:
    def __init__(self):
        self.rows, self.removed = [], []
        self.storage = self

    def table(self, _):
        return FakeQuery(self)

    def from_(self, _):
        return self

    def download(self, _):
        return b"video"

    def remove(self, paths):
        self.removed += paths


@pytest.fixture
def homework_db(monkeypatch):
    db = FakeDb()
    # Test against the fixed list, whatever modules have been generated.
    monkeypatch.setattr(main.homework, "HOMEWORK", main.homework.BUILT_IN)
    monkeypatch.setattr(main, "supabase_admin", db)
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(
        main.homework,
        "ask_gemini_about_video",
        lambda video, mime, prompt: (
            '```json\n{"is_project_video": true, "checks": '
            '[{"id": "maze", "status": "met"}, {"id": "made_up", "status": "met"}]}\n```'
        ),
    )
    return db


def homework_body(path="teacher-1/abc.mp4", **changes):
    return {
        "course_id": "5",
        "video_path": path,
        "algorithm": "1. Start. 2. Tap up and the rabbit moves one step up.",
        **changes,
    }


def submit(body):
    return client.post("/homework/submit", json=body, headers=AUTH)


def test_homework_requires_login(homework_db):
    assert client.post("/homework/submit", json=homework_body()).status_code == 401


def test_homework_is_analysed_and_scored_by_the_server(homework_db):
    assert submit(homework_body()).status_code == 202
    row = homework_db.rows[0]
    assert row["status"] == "done"
    assert (row["analysis"]["met"], row["analysis"]["total"]) == (1, 6)
    assert row["analysis"]["checks"][1]["status"] == "not_seen"


@pytest.mark.parametrize(
    "path", ["teacher-2/abc.mp4", "teacher-1/../teacher-2/abc.mp4", "teacher-1/abc.exe"]
)
def test_homework_rejects_other_peoples_or_odd_files(homework_db, path):
    assert submit(homework_body(path)).status_code == 400
    assert homework_db.rows == []


def test_homework_failure_is_recorded(homework_db, monkeypatch):
    def broken(*_):
        raise RuntimeError("no quota")

    monkeypatch.setattr(main.homework, "ask_gemini_about_video", broken)
    submit(homework_body())
    assert homework_db.rows[0]["status"] == "failed"


def test_homework_keeps_one_video_and_limits_attempts(homework_db):
    for number in range(main.homework.MAX_PER_DAY):
        assert submit(homework_body(f"teacher-1/{number}.mp4")).status_code == 202
    assert "teacher-1/0.mp4" in homework_db.removed
    assert submit(homework_body()).status_code == 429


def test_homework_only_for_courses_that_have_it(homework_db):
    assert submit(homework_body(course_id="9")).status_code == 404


def test_written_homework_needs_no_video(homework_db, monkeypatch):
    monkeypatch.setattr(
        main,
        "ask_ai",
        lambda messages, max_tokens: (
            '{"is_project_video": true, "checks": [{"id": "stages", "status": "met"}]}'
        ),
    )
    assert submit(homework_body(None, course_id="4")).status_code == 202
    row = homework_db.rows[0]
    assert (row["status"], row["video_path"]) == ("done", None)
    assert (row["analysis"]["met"], row["analysis"]["total"]) == (1, 4)


def test_video_is_required_where_the_task_needs_it(homework_db):
    assert submit(homework_body(None)).status_code == 400


def start_module(course_id):
    return client.post("/modules/start", json={"course_id": course_id}, headers=AUTH)


def test_starting_a_module_updates_the_learning_profile_once(homework_db):
    assert start_module("4").json() == {"updated": True}
    assert start_module("4").json() == {"updated": False}
    assert start_module("5").json() == {"updated": True}
    assert len(homework_db.rows) == 1
    assert homework_db.rows[0]["learning_interests"] == [
        "Digital tools",
        "Classroom management",
    ]


def test_starting_an_unknown_module(homework_db):
    assert start_module("9").status_code == 404


def test_short_answer_is_accepted_but_blank_is_not(homework_db):
    assert submit(homework_body(algorithm="   ")).status_code == 400
    assert submit(homework_body(algorithm="Tap up.")).status_code == 202
