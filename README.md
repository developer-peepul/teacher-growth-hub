# Teacher Growth Hub

A learning platform for school teachers in India: short courses, an AI
teaching assistant (lesson plans, worksheets, classroom ideas) in English and
Hindi, and a personal progress and reflections page.

- `frontend/`: Next.js app, deployed on Vercel. Sign-in, profiles and progress
  are stored in Supabase.
- `backend/`: FastAPI service, deployed on Render. It checks that the caller is
  a signed-in teacher, looks up relevant material in the knowledge database
  (Gemini embeddings stored in Supabase), then asks Groq (`openai/gpt-oss-20b`)
  for the answer through the teacher agent (`agent.py`).

## Run it locally

Backend (Python 3.11+):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env          # add GROQ_API_KEY, SUPABASE_URL, SUPABASE_KEY
uvicorn main:app --reload     # http://localhost:8000
pytest                        # runs without network access
```

Frontend (Node 20+):

```bash
cd frontend
cp .env.example .env.local    # add the Supabase values
# optional: NEXT_PUBLIC_API_URL=http://localhost:8000 to use your local backend
npm install
npm run dev                   # http://localhost:3000
```

## Environment variables

| Where | Name | Purpose |
| --- | --- | --- |
| backend | `GROQ_API_KEY` | AI provider key |
| backend | `SUPABASE_URL`, `SUPABASE_KEY` | Verify the caller's login |
| backend | `SUPABASE_SERVICE_ROLE_KEY` | Admin access to the knowledge database |
| backend | `GEMINI_API_KEY` | Knowledge embeddings |
| backend | `ADMIN_USER_IDS` | Supabase user ids who may open `/admin/homework` (nobody by default) |
| backend | `ENABLE_TEST_ROUTES` | Turns on the developer-only `/test-*` routes (off by default) |
| backend | `CORS_ORIGINS` | Optional extra allowed browser origins |
| backend | `CORS_ORIGIN_REGEX` | Optional, allows Vercel preview URLs |
| backend | `REQUESTS_PER_MINUTE` | Per-teacher limit (default 15) |
| frontend | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase client |
| frontend | `NEXT_PUBLIC_API_URL` | Backend URL (defaults to the Render service) |

## Notes

- The per-teacher rate limit and the login cache are kept in server memory.
  They reset on restart and are not shared across instances, which is fine for
  one Render instance.
- Supabase tables used: `teacher_profiles`, `course_progress`,
  `lesson_reflections`, `knowledge_documents`.
