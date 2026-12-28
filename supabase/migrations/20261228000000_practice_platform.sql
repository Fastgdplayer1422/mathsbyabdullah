-- MathsByAbdullah IGCSE 0580 practice platform:
--   biomes           – teacher-controlled availability for each syllabus strand
--   practice_levels  – teacher-curated levels (5 MCQs, video URL, worksheet URL, release dates)
--   student_progress – signed-in student progress, weekly media quota and unlocks

begin;

-- ---------------------------------------------------------------------------
-- Teacher predicate shared by every policy below
-- ---------------------------------------------------------------------------
create or replace function public.is_practice_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_teacher()
      or lower(coalesce(auth.jwt() ->> 'email', '')) = 'aa6993248@gmail.com';
$$;

-- ---------------------------------------------------------------------------
-- biomes
-- ---------------------------------------------------------------------------
create table if not exists public.biomes (
  id text primary key,
  code text not null,
  name text not null,
  blurb text not null default '',
  accent text not null default '#818CF8',
  sort_order integer not null default 0,
  is_available boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.biomes enable row level security;

grant select on public.biomes to anon, authenticated;
grant update on public.biomes to authenticated;

drop policy if exists "biomes_read_all" on public.biomes;
create policy "biomes_read_all"
  on public.biomes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "biomes_update_teacher" on public.biomes;
create policy "biomes_update_teacher"
  on public.biomes
  for update
  to authenticated
  using (public.is_practice_teacher())
  with check (public.is_practice_teacher());

insert into public.biomes (id, code, name, blurb, accent, sort_order, is_available) values
  ('number', 'N', 'Number', 'Number facts, sets, percentages, indices and bounds.', '#38BDF8', 0, true),
  ('algebra', 'A', 'Algebra & graphs', 'Expressions, equations, sequences, functions and proportion.', '#818CF8', 1, false),
  ('coordinate', 'C', 'Coordinate geometry', 'Coordinates, gradients and straight-line equations.', '#2DD4BF', 2, false),
  ('geometry', 'G', 'Geometry', 'Angle properties, circle theorems, similarity and congruence.', '#FBBF24', 3, false),
  ('mensuration', 'M', 'Mensuration', 'Area, perimeter, surface area, arc length and volume.', '#34D399', 4, false),
  ('trigonometry', 'T', 'Trigonometry', 'Pythagoras, trig ratios, sine and cosine rules, bearings.', '#FB7185', 5, false),
  ('transformations', 'V', 'Transformations & vectors', 'Translations, reflections, rotations, enlargements and vectors.', '#C084FC', 6, false),
  ('probability', 'P', 'Probability', 'Single events, combined events, tree diagrams and expectation.', '#FB923C', 7, false),
  ('statistics', 'S', 'Statistics', 'Averages, spread, charts, cumulative frequency, scatter diagrams.', '#A3E635', 8, false)
on conflict (id) do update
  set code = excluded.code,
      name = excluded.name,
      blurb = excluded.blurb,
      accent = excluded.accent,
      sort_order = excluded.sort_order;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists biomes_touch_updated_at on public.biomes;
create trigger biomes_touch_updated_at
  before update on public.biomes
  for each row
  execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- practice_levels
-- ---------------------------------------------------------------------------
create table if not exists public.practice_levels (
  id text primary key,
  code text not null,
  title text not null,
  biome_id text not null references public.biomes(id),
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

grant select on public.practice_levels to anon, authenticated;
grant insert, update, delete on public.practice_levels to authenticated;

drop policy if exists "practice_levels_read_all" on public.practice_levels;
create policy "practice_levels_read_all"
  on public.practice_levels
  for select
  to anon, authenticated
  using (true);

drop policy if exists "practice_levels_insert_teacher" on public.practice_levels;
create policy "practice_levels_insert_teacher"
  on public.practice_levels
  for insert
  to authenticated
  with check (public.is_practice_teacher());

drop policy if exists "practice_levels_update_teacher" on public.practice_levels;
create policy "practice_levels_update_teacher"
  on public.practice_levels
  for update
  to authenticated
  using (public.is_practice_teacher())
  with check (public.is_practice_teacher());

drop policy if exists "practice_levels_delete_teacher" on public.practice_levels;
create policy "practice_levels_delete_teacher"
  on public.practice_levels
  for delete
  to authenticated
  using (public.is_practice_teacher());

drop trigger if exists practice_levels_touch_updated_at on public.practice_levels;
create trigger practice_levels_touch_updated_at
  before update on public.practice_levels
  for each row
  execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- student_progress (one row per signed-in student)
-- ---------------------------------------------------------------------------
create table if not exists public.student_progress (
  student_id uuid primary key references auth.users(id) on delete cascade,
  levels jsonb not null default '{}'::jsonb,
  unlocked_videos text[] not null default '{}'::text[],
  unlocked_worksheets text[] not null default '{}'::text[],
  week_key text not null default '',
  videos_used integer not null default 0 check (videos_used >= 0),
  worksheets_used integer not null default 0 check (worksheets_used >= 0),
  updated_at timestamptz not null default now()
);

alter table public.student_progress enable row level security;

grant select, insert, update on public.student_progress to authenticated;

drop policy if exists "student_progress_select_own_or_teacher" on public.student_progress;
create policy "student_progress_select_own_or_teacher"
  on public.student_progress
  for select
  to authenticated
  using ((student_id = (select auth.uid())) or public.is_practice_teacher());

drop policy if exists "student_progress_insert_own" on public.student_progress;
create policy "student_progress_insert_own"
  on public.student_progress
  for insert
  to authenticated
  with check (student_id = (select auth.uid()));

drop policy if exists "student_progress_update_own" on public.student_progress;
create policy "student_progress_update_own"
  on public.student_progress
  for update
  to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

drop trigger if exists student_progress_touch_updated_at on public.student_progress;
create trigger student_progress_touch_updated_at
  before update on public.student_progress
  for each row
  execute function public.touch_updated_at();

commit;
