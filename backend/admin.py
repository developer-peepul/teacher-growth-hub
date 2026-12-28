"""Read-only homework figures for administrators.

GET /admin/homework is allowed only for the Supabase user ids listed in the
ADMIN_USER_IDS environment variable (comma separated). With none listed,
nobody has access.
"""

import logging
import os

from fastapi import APIRouter, Depends, HTTPException

from homework import HOMEWORK, TABLE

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

    return router
