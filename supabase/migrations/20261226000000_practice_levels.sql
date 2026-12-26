-- Teacher-managed practice levels for the IGCSE 0580 practice path.
-- Rows override the built-in question sets by id; rows whose id is not a built-in id are custom levels.
-- Run this in the Supabase SQL editor (or `supabase db push`) before using the Practice Levels panel in production.

create table if not exists public.practice_levels (
  id text primary key,
  code text not null,
  title text not null,
  biome_id text not null,
  summary text,
  questions jsonb not null default '[]'::jsonb,
  video_url text,
  worksheet_url text,
  release_date date,
  published boolean not null default true,
  sort_order integer not null default 0,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.practice_levels enable row level security;

drop policy if exists "practice_levels are readable by everyone" on public.practice_levels;
create policy "practice_levels are readable by everyone"
  on public.practice_levels
  for select
  using (true);

drop policy if exists "practice_levels teacher insert" on public.practice_levels;
create policy "practice_levels teacher insert"
  on public.practice_levels
  for insert
  to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'aa6993248@gmail.com');

drop policy if exists "practice_levels teacher update" on public.practice_levels;
create policy "practice_levels teacher update"
  on public.practice_levels
  for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'aa6993248@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'aa6993248@gmail.com');

drop policy if exists "practice_levels teacher delete" on public.practice_levels;
create policy "practice_levels teacher delete"
  on public.practice_levels
  for delete
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'aa6993248@gmail.com');

create or replace function public.touch_practice_levels_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists practice_levels_touch_updated_at on public.practice_levels;
create trigger practice_levels_touch_updated_at
  before update on public.practice_levels
  for each row
  execute function public.touch_practice_levels_updated_at();
