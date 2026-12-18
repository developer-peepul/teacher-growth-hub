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
from supabase import create_client, Client

load_dotenv()

logger = logging.getLogger("teacher-growth-hub")

app = FastAPI(title="Gyaan Vriksh API")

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
SUPABASE_SERVICE_ROLE_KEY = (
    os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""
)

supabase_admin: Client | None = None

if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    supabase_admin = create_client(
        SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY
    )

MODEL = "openai/gpt-oss-20b"
REQUESTS_PER_MINUTE = 15
MAX_CHAT_MESSAGES = 12

# ---------------------------------------------------------------------------
# Local Ollama configuration
# ---------------------------------------------------------------------------

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")

OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen3:8b")

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "qwen3-embedding:0.6b"
)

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
# Local Ollama functions
# ---------------------------------------------------------------------------


def ask_ollama(prompt: str, system: str = "", max_tokens: int = 1000) -> str:
    """Generate a response using the locally running Ollama model."""

    payload = {
        "model": OLLAMA_MODEL,
        "messages": [
            {
                "role": "system",
                "content": system
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        "stream": False,
        "think": False,
        "options": {
            "temperature": 0.5,
            "num_predict": max_tokens,
            "num_ctx": 4096,
            "num_thread": 8,
        },
    }

    request = urllib.request.Request(
        f"{OLLAMA_URL}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        start_time = time.time()

        with urllib.request.urlopen(request, timeout=600) as response:
            result = json.load(response)

        elapsed = time.time() - start_time

        message = result.get("message", {})
        answer = message.get("content", "")
        print("THINKING FIELD:", message.get("thinking", "Not returned"))
        print("DONE REASON:", result.get("done_reason"))

        print("OLLAMA DETAILS:")
        print("Output tokens:", result.get("eval_count"))
        print(
            "Generation speed:",
            round(
                result.get("eval_count", 0) /
                (result.get("eval_duration", 1) / 1_000_000_000),
                2
            ),
            "tokens/second"
        )
        print(f"\nOLLAMA GENERATION TIME: {elapsed:.2f} seconds")

        return answer

    except Exception:
        logger.exception("Ollama generation failed.")
        raise HTTPException(
            502,
            "The local AI model could not generate a response."
        )


def generate_embedding(text: str) -> list[float]:
    """Generate a 1024-dimensional embedding using Ollama."""

    payload = {
        "model": EMBEDDING_MODEL,
        "input": text,
    }

    request = urllib.request.Request(
        f"{OLLAMA_URL}/api/embed",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.load(response)

        embeddings = result.get("embeddings", [])

        if not embeddings or len(embeddings[0]) != 1024:
            raise ValueError("Unexpected embedding dimensions.")

        return embeddings[0]

    except Exception:
        logger.exception("Ollama embedding generation failed.")
        raise HTTPException(
            502,
            "The knowledge embedding could not be generated."
        )


# ---------------------------------------------------------------------------
# Educational document text processing
# ---------------------------------------------------------------------------

def chunk_text(
    text: str,
    chunk_size: int = 1200,
    overlap: int = 200
) -> list[str]:
    """Split educational text into overlapping chunks."""

    text = " ".join(text.split())

    if not text:
        return []

    if overlap >= chunk_size:
        raise ValueError("Overlap must be smaller than chunk size.")

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))

        if end < len(text):
            boundary = text.rfind(" ", start, end)

            if boundary > start:
                end = boundary

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break

        start = end - overlap

    return chunks

def store_knowledge_document(
    title: str,
    text: str,
    source_type: str = "other",
    source_url: str | None = None,
    description: str | None = None,
    language: str = "en",
    subject: str | None = None,
    class_level: str | None = None,
):
    if supabase_admin is None:
        raise RuntimeError("Supabase admin client is not configured.")

    document_id = None

    try:
        # 1. Create document record
        document_result = supabase_admin.table(
            "knowledge_documents"
        ).insert({
            "title": title,
            "source_type": source_type,
            "source_url": source_url,
            "description": description,
            "language": language,
            "subject": subject,
            "class_level": class_level,
            "processing_status": "processing",
        }).execute()

        document_id = document_result.data[0]["id"]

        # 2. Split text into chunks
        chunks = chunk_text(text)

        if not chunks:
            raise ValueError("No text available to process.")

        # 3. Generate embeddings and prepare records
        chunk_records = []

        for index, chunk in enumerate(chunks):
            embedding = generate_embedding(chunk)

            chunk_records.append({
                "document_id": document_id,
                "chunk_index": index,
                "content": chunk,
                "embedding": embedding,
                "metadata": {
                    "title": title,
                    "subject": subject,
                    "class_level": class_level,
                    "language": language,
                },
            })

        # 4. Store chunks in Supabase
        supabase_admin.table(
            "knowledge_chunks"
        ).insert(chunk_records).execute()

        # 5. Mark document as completed
        supabase_admin.table(
            "knowledge_documents"
        ).update({
            "processing_status": "completed"
        }).eq("id", document_id).execute()

        return {
            "status": "success",
            "document_id": document_id,
            "chunks_created": len(chunk_records),
        }

    except Exception:
        if document_id:
            supabase_admin.table(
                "knowledge_documents"
            ).update({
                "processing_status": "failed"
            }).eq("id", document_id).execute()

        logger.exception("Knowledge document processing failed.")
        raise

def search_knowledge(
    query: str,
    match_count: int = 5,
    subject: str | None = None,
    class_level: str | None = None,
    language: str | None = None,
):
    if supabase_admin is None:
        raise RuntimeError("Supabase admin client is not configured.")

    query_embedding = generate_embedding(query)

    result = supabase_admin.rpc(
        "match_knowledge_chunks",
        {
            "query_embedding": query_embedding,
            "p_match_count": match_count,
            "p_subject": subject,
            "p_class_level": class_level,
            "p_language": language,
        },
    ).execute()

    for item in result.data or []:
        print(
            "RETRIEVAL SCORE:",
            item.get("similarity"),
            "| TITLE:",
            item.get("title")
        )

    return result.data
# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.get("/")
def home():
    return {"message": "Gyaan Vriksh backend is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}

@app.get("/test-embedding")
def test_embedding():
    sample_text = (
        "Activity-based learning strategies for teaching "
        "fractions to Class 5 students."
    )

    embedding = generate_embedding(sample_text)

    return {
        "status": "success",
        "model": EMBEDDING_MODEL,
        "dimensions": len(embedding),
        "sample_values": embedding[:5],
    }


@app.get("/test-supabase")
def test_supabase():
    if not supabase_admin:
        raise HTTPException(
            503,
            "Supabase administrative connection is not configured."
        )

    try:
        result = (
            supabase_admin
            .table("knowledge_documents")
            .select("id")
            .limit(1)
            .execute()
        )

        return {
            "status": "connected",
            "message": "Supabase knowledge database is accessible.",
            "records_found": len(result.data),
        }

    except Exception:
        logger.exception("Supabase connection test failed.")
        raise HTTPException(
            503,
            "Could not access the Supabase knowledge database."
        )

@app.post("/test-knowledge-ingestion")
def test_knowledge_ingestion():
    sample_text = """
    Activity-based learning is an approach in which students
    learn through hands-on activities, experiments, discussions,
    and problem-solving. Teachers can use group activities,
    classroom demonstrations, and real-life examples to make
    learning more engaging and meaningful.
    """

    result = store_knowledge_document(
        title="Test Document - Activity Based Learning",
        text=sample_text,
        source_type="other",
        description="Temporary test document for knowledge ingestion.",
        language="en",
        subject="General",
        class_level="6-8",
    )

    return result
@app.get("/test-knowledge-search")
def test_knowledge_search():
    results = search_knowledge(
        query="How can teachers make classroom learning more engaging?",
        match_count=5,
        language="en",
    )

    return {
        "status": "success",
        "results_found": len(results),
        "results": results,
    }


@app.post("/generate")
def generate_content(
    request: TeachingRequest,
    user_id: str = Depends(limited_user)
):
    if not request.topic.strip():
        raise HTTPException(400, "Please enter a topic.")

    from agent import run_teacher_agent

    language = "Hindi" if request.language == "hi" else "English"

    # Retrieve the logged-in teacher's profile.
    teacher_profile = {}

    if supabase_admin is not None:
        try:
            profile_result = (
                supabase_admin
                .table("teacher_profiles")
                .select("*")
                .eq("id", user_id)
                .limit(1)
                .execute()
            )

            rows = profile_result.data or []
            if rows:
                profile = rows[0]

                # Map database columns to the agent's expected fields.
                teacher_profile = {
                    "full_name": profile.get("full_name", ""),
                    "state": profile.get("state", ""),
                    "school_type": profile.get("school_type", ""),
                    "experience": profile.get("teaching_experience", ""),
                    "classes_taught": profile.get("classes_taught") or [],
                    "subjects": profile.get("subjects_taught") or [],
                    "interests": profile.get("interests") or [],
                    "challenges": profile.get("classroom_challenges") or [],
                    "preferred_language": language,
                }

        except Exception:
            logger.exception("Could not retrieve teacher profile.")

    # The selected tool and request details guide the Python agent.
    teacher_message = f"""
Selected tool: {request.tool}
Class: {request.class_level}
Subject: {request.subject}
Topic: {request.topic}
Additional details: {request.details}

Prepare the requested teaching material in {language}.
Make it practical and appropriate for the specified class.
"""

    # Reuse the existing Groq connection.
    def generate_fn(prompt, **kwargs):
        return ask_ai(
            [
                {
                    "role": "system",
                    "content": kwargs.get(
                        "system",
                        "You are an experienced Indian school teaching assistant."
                    ),
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            max_tokens=kwargs.get("max_tokens", 1200),
        )

    # Run the Python-based teaching agent.
    agent_result = run_teacher_agent(
        message=teacher_message,
        teacher_profile=teacher_profile,
        generate_fn=generate_fn,
    )

    answer = agent_result.get("response", "")

    if not answer:
        raise HTTPException(
            502,
            "The AI could not generate a response. Please try again."
        )

    logger.info(
        "Teacher agent completed | Intent: %s | Knowledge sources: %s",
        agent_result.get("intent"),
        agent_result.get("knowledge_sources_used"),
    )

    # Preserve the existing frontend response format.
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
        "You are the AI Teaching Assistant for Gyaan Vriksh, "
        "helping school teachers across India. Give short, practical, "
        "classroom-ready answers in simple language. "
        f"Reply in {language}."
    )

    reply = ask_ai([{"role": "system", "content": system}, *history], max_tokens=1200)

    return {"reply": reply}