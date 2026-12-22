-- Completion marks for steps 02 and 03 of an Innovation Lab project.
alter table public.teacher_innovations
  add column if not exists plan_completed boolean not null default false,
  add column if not exists experiment_completed boolean not null default false;
