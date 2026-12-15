
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from groq import Groq
import os

load_dotenv()

app = FastAPI(title="Teacher Growth Hub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:3000",
    "https://teacher-growth-hub-frontend.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GROQ_API_KEY")
client = Groq(api_key=api_key) if api_key else None


class TeachingRequest(BaseModel):
    tool: str
    class_level: str
    subject: str
    topic: str
    details: str = ""
    language: str = "en"


@app.get("/")
def home():
    return {
        "message": "Teacher Growth Hub backend is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "groq_key_configured": bool(api_key)
    }


@app.post("/generate")
def generate_content(request: TeachingRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="AI API key is not configured."
        )

    if not request.topic.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a topic."
        )

    language = (
        "Hindi"
        if request.language == "hi"
        else "English"
    )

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

    try:
        completion = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "system",
                    "content": "You are an experienced Indian school teaching assistant."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.7,
            max_completion_tokens=2000
        )

        answer = completion.choices[0].message.content

        return {
            "success": True,
            "result": answer
        }

    except Exception as error:
        print("Groq API error:", repr(error))
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
