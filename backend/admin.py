"""Read-only homework figures for administrators.

GET /admin/homework is allowed only for the Supabase user ids listed in the
ADMIN_USER_IDS environment variable (comma separated). With none listed,
nobody has access.
"""

import logging
import os

from fastapi import APIRouter, Depends, HTTPException

from homework import BUCKET, HOMEWORK, TABLE

logger = logging.getLogger("admin")

PAGE = 1000  # Supabase returns at most this many rows at a time.


def admin_ids() -> set[str]:
    return {i.strip() for i in (os.getenv("ADMIN_USER_IDS") or "").split(",") if i.strip()}


def fetch_submissions(db) -> list[dict]:
    """All submissions, newest first."""
    rows: list[dict] = []
    while True:
        batch = (
            db.table(TABLE)
            .select("id, teacher_id, course_id, algorithm, status, analysis, created_at")
            .order("created_at", desc=True)
            .order("id")
            .range(len(rows), len(rows) + PAGE - 1)
            .execute()
            .data
        )
        rows += batch
        if len(batch) < PAGE:
            return rows


def fetch_profiles(db, ids: list[str]) -> dict[str, dict]:
    profiles = {}
    for start in range(0, len(ids), 100):
        data = (
            db.table("teacher_profiles")
            .select("id, full_name, state")
            .in_("id", ids[start : start + 100])
            .execute()
            .data
        )
        profiles.update({p["id"]: p for p in data})
    return profiles


def summarise(rows: list[dict], profiles: dict[str, dict]) -> dict:
    """`rows` must be newest first."""
    latest: dict[tuple, dict] = {}
    latest_done: dict[tuple, dict] = {}
    for row in rows:
        key = (row["teacher_id"], row["course_id"])
        latest.setdefault(key, row)
        if row["status"] == "done" and row.get("analysis"):
            latest_done.setdefault(key, row)

    submissions = []
    for row in latest.values():
        analysis = (row.get("analysis") or {}) if row["status"] == "done" else {}
        profile = profiles.get(row["teacher_id"], {})
        submissions.append(
            {
                "id": row["id"],
                "name": profile.get("full_name") or "",
                "state": profile.get("state") or "",
                "course_id": row["course_id"],
                "status": row["status"],
                "met": analysis.get("met"),
                "total": analysis.get("total"),
                "answer": row.get("algorithm") or "",
                "summary": analysis.get("summary") or "",
                "created_at": row["created_at"],
            }
        )

    counts: dict[tuple, dict] = {}
    for (_, course_id), row in latest_done.items():
        analysis = row["analysis"]
        # Work that was off-topic says nothing about single requirements.
        if not analysis.get("is_project_video"):
            continue
        for check in analysis.get("checks", []):
            tally = counts.setdefault(
                (course_id, check["id"]), {"met": 0, "not_met": 0, "not_seen": 0}
            )
            if check.get("status") in tally:
                tally[check["status"]] += 1

    requirements = [
        {
            "course_id": course_id,
            "id": item,
            "text": HOMEWORK.get(course_id, {}).get("checklist", {}).get(item, item),
            "submissions": sum(tally.values()),
            **tally,
        }
        for (course_id, item), tally in counts.items()
        if sum(tally.values())
    ]
    # Hardest first within each course.
    requirements.sort(key=lambda r: (r["course_id"], r["met"] / r["submissions"]))

    return {
        "submissions": submissions,
        "requirements": requirements,
        "failed": sum(1 for row in rows if row["status"] == "failed"),
    }


def fetch_all(db, table: str, columns: str, *order: str) -> list[dict]:
    rows: list[dict] = []
    while True:
        query = db.table(table).select(columns)
        for column in order:
            query = query.order(column)
        batch = query.range(len(rows), len(rows) + PAGE - 1).execute().data
        rows += batch
        if len(batch) < PAGE:
            return rows


def teacher_report(profiles: list, progress: list, submissions: list) -> list[dict]:
    """`submissions` must be oldest first, so the latest one wins."""
    teachers: dict[str, dict] = {}

    def teacher(teacher_id):
        return teachers.setdefault(
            teacher_id,
            {"id": teacher_id, "name": "", "state": "", "progress": {}, "homework": {}},
        )

    for profile in profiles:
        teacher(profile["id"]).update(
            name=profile.get("full_name") or "", state=profile.get("state") or ""
        )
    for row in progress:
        teacher(row["teacher_id"])["progress"][row["course_id"]] = len(
            set(row.get("completed_lessons") or [])
        )
    for row in submissions:
        analysis = row.get("analysis") or {}
        teacher(row["teacher_id"])["homework"][row["course_id"]] = {
            "id": row["id"],
            "status": row["status"],
            "met": analysis.get("met"),
            "total": analysis.get("total"),
            "video": bool(row.get("video_path")),
        }
    return sorted(teachers.values(), key=lambda t: (not t["name"], t["name"].lower()))


def create_router(user_dependency, get_db) -> APIRouter:
    router = APIRouter()

    @router.get("/admin/homework")
    def homework_report(user_id: str = Depends(user_dependency)):
        if user_id not in admin_ids():
            raise HTTPException(403, "You do not have access to this page.")
        db = get_db()
        if db is None:
            raise HTTPException(503, "Homework figures are not available right now.")
        try:
            rows = fetch_submissions(db)
            profiles = fetch_profiles(db, sorted({r["teacher_id"] for r in rows}))
        except Exception:
            logger.exception("Could not read homework figures.")
            raise HTTPException(503, "Homework figures are not available right now.")
        return summarise(rows, profiles)

    def require_admin(user_id: str):
        if user_id not in admin_ids():
            raise HTTPException(403, "You do not have access to this page.")
        db = get_db()
        if db is None:
            raise HTTPException(503, "The dashboard is not available right now.")
        return db

    @router.get("/admin/progress")
    def progress_report(user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        try:
            profiles = fetch_all(db, "teacher_profiles", "id, full_name, state", "id")
            progress = fetch_all(
                db, "course_progress", "teacher_id, course_id, completed_lessons", "teacher_id", "course_id"
            )
            submissions = fetch_all(
                db, TABLE, "id, teacher_id, course_id, status, analysis, video_path, created_at", "created_at", "id"
            )
        except Exception:
            logger.exception("Could not read teacher progress.")
            raise HTTPException(503, "The dashboard is not available right now.")
        return {"teachers": teacher_report(profiles, progress, submissions)}

    @router.get("/admin/homework/{submission_id}/video")
    def homework_video(submission_id: str, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        try:
            rows = db.table(TABLE).select("video_path").eq("id", submission_id).limit(1).execute().data
            path = rows[0]["video_path"] if rows else None
            link = db.storage.from_(BUCKET).create_signed_url(path, 600) if path else None
        except Exception:
            logger.exception("Could not open a homework video.")
            raise HTTPException(503, "The video could not be opened.")
        if not link:
            raise HTTPException(404, "No video for this submission.")
        return {"url": link.get("signedURL") or link.get("signedUrl")}

    return router
