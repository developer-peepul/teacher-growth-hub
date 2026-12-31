"""Tests for the administrator's homework figures."""

import admin
from test_api import AUTH, client, fake_services  # noqa: F401  (fixture)
import main


def row(number, teacher, status="done", met="met", course="4"):
    return {
        "id": str(number),
        "teacher_id": teacher,
        "course_id": course,
        "algorithm": "answer",
        "status": status,
        "created_at": f"2026-12-{number:02d}T00:00:00Z",
        "analysis": {
            "is_project_video": True,
            "met": int(met == "met"),
            "total": 1,
            "checks": [{"id": "stages", "status": met}],
        }
        if status == "done"
        else None,
    }


def test_requires_login():
    assert client.get("/admin/homework").status_code == 401


def test_nobody_is_admin_by_default(monkeypatch):
    monkeypatch.delenv("ADMIN_USER_IDS", raising=False)
    assert client.get("/admin/homework", headers=AUTH).status_code == 403


def test_other_teachers_are_refused(monkeypatch):
    monkeypatch.setenv("ADMIN_USER_IDS", "someone-else")
    assert client.get("/admin/homework", headers=AUTH).status_code == 403


def test_admin_gets_figures(monkeypatch):
    monkeypatch.setenv("ADMIN_USER_IDS", "someone, teacher-1")
    monkeypatch.setattr(main, "supabase_admin", object())
    monkeypatch.setattr(admin, "fetch_submissions", lambda db: [row(1, "a")])
    monkeypatch.setattr(
        admin, "fetch_profiles", lambda db, ids: {"a": {"full_name": "Asha"}}
    )
    data = client.get("/admin/homework", headers=AUTH).json()
    assert data["submissions"][0]["name"] == "Asha"
    assert data["requirements"][0]["met"] == 1


def test_latest_attempt_is_listed_and_latest_finished_one_is_counted():
    rows = [row(3, "a", "failed"), row(2, "a", met="met"), row(1, "a", met="not_met")]
    data = admin.summarise(rows, {})
    assert [s["status"] for s in data["submissions"]] == ["failed"]
    assert data["requirements"][0]["met"] == 1
    assert data["requirements"][0]["submissions"] == 1
    assert data["failed"] == 1


def test_teacher_report_combines_profiles_progress_and_latest_homework():
    import admin

    report = admin.teacher_report(
        [{"id": "t1", "full_name": "Asha", "state": "MP"}],
        [{"teacher_id": "t1", "course_id": "101", "completed_lessons": ["0", "1"]}],
        [
            {"id": "a", "teacher_id": "t1", "course_id": "101", "status": "failed"},
            {"id": "b", "teacher_id": "t1", "course_id": "101", "status": "done",
             "analysis": {"met": 3, "total": 4}, "video_path": "t1/x.mp4"},
        ],
    )
    assert report[0]["progress"] == {"101": 2}
    assert report[0]["homework"]["101"] == {
        "id": "b", "status": "done", "met": 3, "total": 4, "video": True,
    }


def test_progress_is_for_admins_only(monkeypatch):
    monkeypatch.setenv("ADMIN_USER_IDS", "someone-else")
    for path in ("/admin/progress", "/admin/homework/a/video"):
        assert client.get(path, headers=AUTH).status_code in (401, 403)


def test_only_admins_add_modules_and_links_are_checked(monkeypatch):
    body = {"title": "New module", "description": "About it", "category": "Digital Teaching",
            "youtube_url": "https://youtu.be/D1oS45UdVAo", "form_url": "https://evil.example/x"}
    monkeypatch.setenv("ADMIN_USER_IDS", "someone-else")
    assert client.post("/admin/modules", json=body, headers=AUTH).status_code == 403
    monkeypatch.setenv("ADMIN_USER_IDS", "teacher-1")
    monkeypatch.setattr(main, "supabase_admin", object())
    assert client.post("/admin/modules", json=body, headers=AUTH).status_code == 400


def test_homework_media_is_admin_only_and_limited(monkeypatch):
    monkeypatch.setattr(main, "supabase_admin", object())
    monkeypatch.setenv("ADMIN_USER_IDS", "someone-else")
    body = {"course_id": "101", "filename": "a.png"}
    assert client.post("/admin/media/upload-url", json=body, headers=AUTH).status_code == 403
    monkeypatch.setenv("ADMIN_USER_IDS", "teacher-1")
    body["filename"] = "a.exe"
    assert client.post("/admin/media/upload-url", json=body, headers=AUTH).status_code == 400
    saved = {"course_id": "101", "path": "102/x.png", "name": "x"}
    assert client.post("/admin/media", json=saved, headers=AUTH).status_code == 400
