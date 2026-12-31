-- One reference file (image, video or PDF) per module's homework, set by an admin.
create table if not exists public.homework_media (
  course_id text primary key,
  path text not null,
  name text not null
);
alter table public.homework_media enable row level security;
drop policy if exists "Teachers read homework media" on public.homework_media;
create policy "Teachers read homework media"
  on public.homework_media for select to authenticated using (true);
grant select on public.homework_media to authenticated;
grant all on public.homework_media to service_role;

-- Public to view. Uploads need a one-time link that only the backend can make.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homework-media', 'homework-media', true, 52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
