-- Some homework is a written answer only, so a video is not always needed.
alter table public.homework_submissions alter column video_path drop not null;
