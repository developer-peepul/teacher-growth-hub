-- Homework a teacher uploads after a course, with the AI's analysis.
create table if not exists public.homework_submissions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  course_id text not null,
  algorithm text not null,
  video_path text not null,
  language text not null default 'en',
  status text not null default 'processing'
    check (status in ('processing', 'done', 'failed')),
  analysis jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists homework_submissions_teacher
  on public.homework_submissions (teacher_id, course_id, created_at desc);

-- One analysis at a time for each teacher and course.
create unique index if not exists homework_submissions_one_running
  on public.homework_submissions (teacher_id, course_id)
  where status = 'processing';

alter table public.homework_submissions enable row level security;

-- Teachers can only read their own rows. Only the backend (service role)
-- writes them, so nobody can edit their own result.
drop policy if exists "Teachers read own homework" on public.homework_submissions;
create policy "Teachers read own homework"
  on public.homework_submissions for select to authenticated
  using (teacher_id = auth.uid());

grant select on public.homework_submissions to authenticated;
grant all on public.homework_submissions to service_role;

-- Private bucket for the videos: 50 MB per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'homework-videos', 'homework-videos', false, 52428800,
  array['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- A teacher can add and view files only inside a folder named with their own id.
drop policy if exists "Teachers upload own homework video" on storage.objects;
create policy "Teachers upload own homework video"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'homework-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Teachers view own homework video" on storage.objects;
create policy "Teachers view own homework video"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'homework-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
