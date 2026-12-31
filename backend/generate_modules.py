"""Writes the module content from the training videos, using your Gemini key.

Run from the backend folder:   python generate_modules.py
Each module is saved as soon as it is ready, so if it stops, run it again and
it carries on. To redo one module:   python generate_modules.py 103
Read the result before publishing: AI can get things wrong.
"""

import json
import os
import sys
import time
import urllib.error
from pathlib import Path

from dotenv import load_dotenv

import homework

VIDEOS = {
    "101": "D1oS45UdVAo",
    "102": "OjZPS0azePE",
    "103": "28pjq2Ci3Fo",
    "104": "7c_ve4k4wzU",
    "105": "p2UeWMuD3G0",
    "106": "Bzz5WeQ-gzI",
    "107": "ohV6EuneSBo",
    "108": "j2JdsTF26UQ",
}
CATEGORIES = [
    "Teaching Methods",
    "Classroom Strategies",
    "Inclusive Education",
    "Digital Teaching",
    "Professional Development",
]
HERE = Path(__file__).parent
OUTPUTS = [HERE / "modules_content.json", HERE.parent / "frontend" / "lib" / "modules.json"]

PROMPT = """Watch this teacher-training video and write a course module about it
for school teachers. Use only what the video teaches. Write every text twice,
in simple English ("en") and natural Hindi ("hi"), with the same number of
items in both.

Make 3 to 5 lessons that follow the video in order. "start" is the second in
the video where the lesson begins. Give each lesson 3 multiple-choice
questions with 4 options; "answer" is the index (0-3) of the correct one, and
it must be the same in both languages.

Homework: if the video sets a task, use that task exactly. Otherwise create one
practical task. "video" says whether the teacher should upload a video:
"required", "optional" or "none". The checklist has 3 to 6 items with short ids;
use the same ids in both languages.

"category" is one of: CATEGORIES.

Return only JSON in this shape:
{"category": "...", "minutes": 20, "video": "none",
 "en": {"title": "...", "description": "one sentence", "summary": ["point"],
   "lessons": [{"title": "...", "start": 0, "content": ["point"],
     "activity": "...", "questions": [{"question": "...",
     "options": ["a","b","c","d"], "answer": 0, "explanation": "..."}]}],
   "homework": {"title": "...", "intro": "...", "steps": ["..."],
     "answerLabel": "...", "placeholder": "...", "checklist": {"id": "..."}}},
 "hi": { same shape as "en" }}
""".replace("CATEGORIES", ", ".join(CATEGORIES))


def check(module: dict) -> dict:
    """Raises if the AI left something out."""
    en, hi = module["en"], module["hi"]
    assert module["video"] in ("required", "optional", "none"), "video"
    assert module["category"] in CATEGORIES, "category"
    assert len(en["lessons"]) == len(hi["lessons"]) > 0, "lessons"
    assert en["summary"] and hi["summary"], "summary"
    assert set(en["homework"]["checklist"]) == set(hi["homework"]["checklist"]), "checklist"
    for language in (en, hi):
        assert language["title"] and language["description"], "title"
        for key in ("title", "intro", "steps", "answerLabel", "placeholder"):
            assert language["homework"][key], key
        for lesson in language["lessons"]:
            assert lesson["title"] and lesson["content"] and lesson["activity"], "lesson"
            lesson["start"] = int(lesson.get("start", 0))
            for q in lesson["questions"]:
                assert len(q["options"]) == 4 and q["answer"] in (0, 1, 2, 3), "question"
    return module


def generate(video_id: str) -> dict:
    payload = json.dumps(
        {
            "contents": [
                {
                    "parts": [
                        {"file_data": {"file_uri": f"https://www.youtube.com/watch?v={video_id}"}},
                        {"text": PROMPT},
                    ]
                }
            ],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
        }
    ).encode()
    models = os.getenv("GEMINI_VIDEO_MODEL") or "gemini-3.8-flash,gemini-3.5-flash-lite"
    problem = None
    for model in models.split(","):
        try:
            answer, _ = homework._send(
                f"{homework.GEMINI}/v1beta/models/{model.strip()}:generateContent",
                data=payload,
                headers={"Content-Type": "application/json"},
                timeout=600,
            )
            parts = answer["candidates"][0]["content"]["parts"]
            text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
            module = check(json.loads(text[text.find("{") : text.rfind("}") + 1]))
            module["youtube"] = video_id
            return module
        except urllib.error.HTTPError as error:
            problem = f"{error.code} {error.read().decode('utf-8', 'replace')[:300]}"
        except Exception as error:
            problem = repr(error)
    raise RuntimeError(problem)


def main() -> None:
    load_dotenv(HERE / ".env")
    if not os.getenv("GEMINI_API_KEY"):
        sys.exit("Add GEMINI_API_KEY to backend/.env first.")

    saved = json.loads(OUTPUTS[0].read_text("utf-8")) if OUTPUTS[0].exists() else {}
    redo = set(sys.argv[1:])
    failed = []
    for number, video_id in VIDEOS.items():
        if number in saved and number not in redo:
            continue
        print(f"Module {number}: watching the video...")
        for attempt in (1, 2, 3):
            try:
                saved[number] = generate(video_id)
                break
            except RuntimeError as error:
                print(f"  attempt {attempt} failed: {error}")
                if attempt < 3:
                    time.sleep(60)
        else:
            failed.append(number)
            continue
        text = json.dumps(dict(sorted(saved.items())), ensure_ascii=False, indent=2)
        for path in OUTPUTS:
            path.write_text(text + "\n", "utf-8")
        print(f"  saved: {saved[number]['en']['title']}")

    if failed:
        sys.exit(f"Not done: {', '.join(failed)}. Run the script again.")
    print("All modules are ready.")


if __name__ == "__main__":
    main()
