"""Read-only homework figures for administrators.

GET /admin/homework is allowed only for the Supabase user ids listed in the
ADMIN_USER_IDS environment variable (comma separated). With none listed,
nobody has access.
"""

import logging
import os
import re
import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel, Field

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


YOUTUBE = re.compile(
    r"https://(?:www\.|m\.)?(?:youtu\.be/|youtube\.com/(?:watch\?v=|shorts/|embed/))([A-Za-z0-9_-]{11})"
)
FORM = ("https://docs.google.com/forms/", "https://forms.gle/")


class NewModule(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    title_hi: str = Field(default="", max_length=150)
    description: str = Field(min_length=3, max_length=500)
    category: str = Field(max_length=50)
    youtube_url: str = Field(max_length=300)
    form_url: str = Field(default="", max_length=500)


MEDIA = "homework-media"
MEDIA_TYPES = ("png", "jpg", "jpeg", "webp", "mp4", "webm", "pdf")


class MediaUpload(BaseModel):
    course_id: str = Field(pattern=r"^\d{1,9}$")
    filename: str = Field(max_length=300)


class MediaSave(BaseModel):
    course_id: str = Field(pattern=r"^\d{1,9}$")
    path: str = Field(max_length=100)
    name: str = Field(min_length=1, max_length=300)


def add_ai_content(db, module_id: int, video_id: str) -> None:
    """Lessons, summary and questions. The module already works without them."""
    try:
        from generate_modules import generate

        module = generate(video_id)
        content = {key: module[key] for key in ("minutes", "en", "hi")}
        db.table("custom_modules").update({"content": content}).eq("id", module_id).execute()
    except Exception:
        logger.exception("Could not write AI lessons for a new module.")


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

    @router.post("/admin/modules", status_code=201)
    def add_module(module: NewModule, background: BackgroundTasks, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        video = YOUTUBE.match(module.youtube_url.strip())
        if not video:
            raise HTTPException(400, "Please paste a YouTube video link.")
        form = module.form_url.strip()
        if form and not form.startswith(FORM):
            raise HTTPException(400, "The homework link must be a Google Form.")
        row = module.model_dump(exclude={"youtube_url", "form_url"})
        row.update(youtube=video.group(1), form_url=form)
        try:
            saved = db.table("custom_modules").insert(row).execute().data[0]
        except Exception:
            logger.exception("Could not save a module.")
            raise HTTPException(503, "The module could not be saved.")
        background.add_task(add_ai_content, db, saved["id"], video.group(1))
        return {"id": saved["id"]}

    @router.delete("/admin/modules/{module_id}")
    def remove_module(module_id: int, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        try:
            db.table("custom_modules").delete().eq("id", module_id).execute()
        except Exception:
            logger.exception("Could not remove a module.")
            raise HTTPException(503, "The module could not be removed.")
        return {"removed": module_id}

    def remove_media_file(db, course_id: str, keep: str = "") -> None:
        rows = db.table("homework_media").select("path").eq("course_id", course_id).execute().data
        old = [row["path"] for row in rows if row["path"] != keep]
        if old:
            db.storage.from_(MEDIA).remove(old)

    @router.post("/admin/media/upload-url")
    def media_upload_url(upload: MediaUpload, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        extension = upload.filename.rsplit(".", 1)[-1].lower()
        if extension not in MEDIA_TYPES:
            raise HTTPException(400, "Please choose an image, video or PDF.")
        path = f"{upload.course_id}/{uuid.uuid4().hex}.{extension}"
        try:
            link = db.storage.from_(MEDIA).create_signed_upload_url(path)
        except Exception:
            logger.exception("Could not create an upload link.")
            raise HTTPException(503, "The file could not be uploaded.")
        return {"path": path, "token": link["token"]}

    @router.post("/admin/media")
    def save_media(media: MediaSave, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        if not re.fullmatch(rf"{media.course_id}/[0-9a-f]{{32}}\.({'|'.join(MEDIA_TYPES)})", media.path):
            raise HTTPException(400, "Please upload the file again.")
        try:
            remove_media_file(db, media.course_id, keep=media.path)
            db.table("homework_media").upsert(media.model_dump()).execute()
        except Exception:
            logger.exception("Could not save homework media.")
            raise HTTPException(503, "The file could not be saved.")
        return {"saved": True}

    @router.delete("/admin/media/{course_id}")
    def delete_media(course_id: str, user_id: str = Depends(user_dependency)):
        db = require_admin(user_id)
        try:
            remove_media_file(db, course_id)
            db.table("homework_media").delete().eq("course_id", course_id).execute()
        except Exception:
            logger.exception("Could not remove homework media.")
            raise HTTPException(503, "The file could not be removed.")
        return {"removed": True}

    return router
