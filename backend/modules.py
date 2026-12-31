"""Starting a module adds its topic to the teacher's AI learning profile."""

import json
import logging
import time
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

logger = logging.getLogger("modules")

TABLE = "teacher_learning_insights"
MAX_INTERESTS = 8

# Course id -> topic. The Learn page matches these words for recommendations.
MODULE_TOPICS = {
    "1": "Activity-based learning",
    "2": "Inclusive education",
    "3": "Creative teaching methods",
    "4": "Classroom management",
    "5": "Digital tools",
    "6": "Reflective teaching",
}

_generated = Path(__file__).parent / "modules_content.json"
if _generated.exists():
    MODULE_TOPICS.update(
        {
            number: module["en"]["title"]
            for number, module in json.loads(_generated.read_text("utf-8")).items()
        }
    )


class StartRequest(BaseModel):
    course_id: str = Field(max_length=20)


def merge_interests(first: list, rest: list) -> list[str]:
    """Join two lists without repeats, keeping the first list in front."""
    merged, seen = [], set()
    for item in [*first, *rest]:
        text = str(item).strip()
        if text and text.lower() not in seen:
            seen.add(text.lower())
            merged.append(text)
    return merged[:MAX_INTERESTS]


def module_interests(interests: list | None) -> list[str]:
    topics = {topic.lower() for topic in MODULE_TOPICS.values()}
    return [item for item in interests or [] if str(item).lower() in topics]


def add_module_interest(db, user_id: str, course_id: str) -> bool:
    """Returns True if the profile changed."""
    topic = MODULE_TOPICS[course_id]
    rows = (
        db.table(TABLE)
        .select("learning_interests")
        .eq("teacher_id", user_id)
        .limit(1)
        .execute()
        .data
    )
    interests = (rows[0].get("learning_interests") or []) if rows else []
    if topic.lower() in (str(item).lower() for item in interests):
        return False

    changes = {
        "learning_interests": merge_interests([topic], interests),
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    if rows:
        db.table(TABLE).update(changes).eq("teacher_id", user_id).execute()
    else:
        db.table(TABLE).insert(
            {
                "teacher_id": user_id,
                "strengths": [],
                "classroom_challenges": [],
                "learning_needs": [],
                "preferred_strategies": [],
                "overall_insight": "",
                **changes,
            }
        ).execute()
    return True


def create_router(user_dependency, get_db) -> APIRouter:
    router = APIRouter()

    @router.post("/modules/start")
    def start(request: StartRequest, user_id: str = Depends(user_dependency)):
        db = get_db()
        if db is None:
            raise HTTPException(503, "Your profile could not be updated right now.")
        # Modules added from the admin page are numbered from 1001.
        number = request.course_id
        if number not in MODULE_TOPICS and number.isdigit() and int(number) > 1000:
            try:
                found = db.table("custom_modules").select("title").eq("id", int(number)).limit(1).execute().data
                if found:
                    MODULE_TOPICS[number] = found[0]["title"]
            except Exception:
                logger.exception("Could not read a module title.")
        if request.course_id not in MODULE_TOPICS:
            raise HTTPException(404, "Module not found.")
        try:
            updated = add_module_interest(db, user_id, request.course_id)
        except Exception:
            logger.exception("Could not add a module to the learning profile.")
            raise HTTPException(503, "Your profile could not be updated right now.")
        return {"updated": updated}

    return router
