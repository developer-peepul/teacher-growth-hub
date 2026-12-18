# Teacher Growth Hub: frontend

Next.js app (App Router, Tailwind). See the [root README](../README.md) for the
whole project.

```bash
cp .env.example .env.local   # then fill in the Supabase values
npm install
npm run dev                  # http://localhost:3000
npm run lint
npx tsc --noEmit
```

## Layout

| Path | What lives there |
| --- | --- |
| `app/` | Pages: home, login, profile-setup, learn, course/[id], my-growth, teacher-shorts, ai-assistant |
| `components/DashboardShell.tsx` | Sidebar, header and navigation shared by every signed-in page |
| `components/PageBanner.tsx`, `components/Icon.tsx` | Shared banner and icon set |
| `components/AIChatWidget.tsx` | Floating AI chat and quick teaching tools |
| `lib/courses.ts` | Course catalog (titles, categories, lesson counts) |
| `lib/courseContent.ts` | Full lesson text in English and Hindi |
| `lib/api.ts` | Backend URL, auth headers and error helper |
| `lib/markdown.ts` | Cleanup of AI text before rendering (math, escapes) |
| `lib/supabase.ts` | Supabase client |

To add a course: add its lessons to `lib/courseContent.ts` (English and Hindi,
same id) and an entry to `lib/courses.ts`.
