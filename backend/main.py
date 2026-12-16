import json
import logging
import os
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from pydantic import BaseModel, Field

load_dotenv()

logger = logging.getLogger("teacher-growth-hub")

app = FastAPI(title="Teacher Growth Hub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:3000",
    "https://teacher-growth-hub-frontend.vercel.app",
    "https://teacher-growth-hub-frontend-rho.vercel.app",
    "https://teacher-growth-hub-frontend-njxg.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

api_key = os.getenv("GROQ_API_KEY")
client = Groq(api_key=api_key) if api_key else None

# Supabase is used only to check that the caller is a signed-in teacher.
# Use the same values as NEXT_PUBLIC_SUPABASE_URL and
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the frontend.
SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or ""

MODEL = "openai/gpt-oss-20b"
REQUESTS_PER_MINUTE = 15
MAX_CHAT_MESSAGES = 12


# ---------------------------------------------------------------------------
# Who is calling? Only signed-in teachers may use the AI.
# ---------------------------------------------------------------------------

_verified: dict[str, tuple[str, float]] = {}  # token -> (user id, expiry)


def lookup_user(token: str) -> str | None:
    """Ask Supabase who owns this token. Returns the user id or None."""
    request = urllib.request.Request(
        f"{SUPABASE_URL}/auth/v1/user",
        headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {token}"},
    )
    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            return json.load(response).get("id")
    except urllib.error.HTTPError:
        return None  # token rejected


def current_user(authorization: str | None = Header(default=None)) -> str:
    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.error("SUPABASE_URL / SUPABASE_KEY are not set on the server.")
        raise HTTPException(503, "The AI service is not available right now.")

    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Please log in to use the AI assistant.")

    token = authorization[7:].strip()
    now = time.time()

    cached = _verified.get(token)
    if cached and cached[1] > now:
        return cached[0]

    try:
        user_id = lookup_user(token)
    except Exception:
        logger.exception("Could not reach Supabase to verify a login.")
        raise HTTPException(503, "The AI service is not available right now.")

    if not user_id:
        raise HTTPException(401, "Your session has expired. Please log in again.")

    if len(_verified) > 2000:
        _verified.clear()
    _verified[token] = (user_id, now + 300)
    return user_id


# ---------------------------------------------------------------------------
# A simple limit on how fast one teacher can call the AI.
# ---------------------------------------------------------------------------

_recent: dict[str, deque] = defaultdict(deque)


def limited_user(user_id: str = Depends(current_user)) -> str:
    now = time.time()
    calls = _recent[user_id]
    while calls and calls[0] < now - 60:
        calls.popleft()
    if len(calls) >= REQUESTS_PER_MINUTE:
        raise HTTPException(429, "Too many requests. Please wait a minute and try again.")
    calls.append(now)
    return user_id


# ---------------------------------------------------------------------------
# Requests
# ---------------------------------------------------------------------------


class TeachingRequest(BaseModel):
    tool: str = Field(max_length=100)
    class_level: str = Field(max_length=50)
    subject: str = Field(max_length=100)
    topic: str = Field(max_length=300)
    details: str = Field(default="", max_length=2000)
    language: str = Field(default="en", max_length=5)


class ChatMessage(BaseModel):
    role: str
    content: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(max_length=50)
    language: str = Field(default="en", max_length=5)


def ask_ai(messages: list[dict], max_tokens: int) -> str:
    if not client:
        logger.error("GROQ_API_KEY is not set on the server.")
        raise HTTPException(503, "The AI service is not available right now.")

    try:
        completion = client.chat.completions.create(
            model=MODEL,
            messages=messages,
            temperature=0.7,
            max_completion_tokens=max_tokens,
        )
        return completion.choices[0].message.content or ""
    except Exception:
        # The real reason goes to the server log, not to the user.
        logger.exception("Groq request failed.")
        raise HTTPException(502, "The AI could not answer right now. Please try again.")


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.get("/")
def home():
    return {"message": "Teacher Growth Hub backend is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/generate")
def generate_content(request: TeachingRequest, user_id: str = Depends(limited_user)):
    if not request.topic.strip():
        raise HTTPException(400, "Please enter a topic.")

    language = "Hindi" if request.language == "hi" else "English"

    prompt = f"""
You are the AI Teaching Assistant for Teacher Growth Hub,
a platform supporting school teachers across India.

Create useful, practical and classroom-ready teaching material.

Selected tool: {request.tool}
Class: {request.class_level}
Subject: {request.subject}
Topic: {request.topic}
Additional details: {request.details}

Write your response in {language}.

Use clear headings, simple language and practical examples.
Adapt the content to the students' class level.
Avoid unnecessary theory.
"""

    answer = ask_ai(
        [
            {
                "role": "system",
                "content": "You are an experienced Indian school teaching assistant.",
            },
            {"role": "user", "content": prompt},
        ],
        max_tokens=2000,
    )

    return {"success": True, "result": answer}


@app.post("/chat")
def chat(request: ChatRequest, user_id: str = Depends(limited_user)):
    language = "Hindi" if request.language == "hi" else "English"

    history = [
        {"role": message.role, "content": message.content}
        for message in request.messages
        if message.role in ("user", "assistant") and message.content.strip()
    ][-MAX_CHAT_MESSAGES:]

    if not history or history[-1]["role"] != "user":
        raise HTTPException(400, "Please type a message.")

    system = (
        "You are the AI Teaching Assistant for Teacher Growth Hub, "
        "helping school teachers across India. Give short, practical, "
        "classroom-ready answers in simple language. "
        f"Reply in {language}."
    )

    reply = ask_ai([{"role": "system", "content": system}, *history], max_tokens=1200)

    return {"reply": reply}