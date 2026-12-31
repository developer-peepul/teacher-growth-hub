-- Modules an administrator adds from the admin page. Every signed-in teacher
-- can read them; only the backend (service role) can change them.
create table if not exists public.custom_modules (
  id bigint generated always as identity (start with 1001) primary key,
  title text not null,
  title_hi text not null default '',
  description text not null,
  category text not null,
  youtube text not null,
  form_url text not null default '',
  content jsonb,
  created_at timestamptz not null default now()
);
alter table public.custom_modules enable row level security;
drop policy if exists "Teachers read modules" on public.custom_modules;
create policy "Teachers read modules"
  on public.custom_modules for select to authenticated using (true);
grant select on public.custom_modules to authenticated;
grant all on public.custom_modules to service_role;
