-- Instant sign-up (no approval gate), unique usernames, and teacher-driven verification.

begin;

-- 1. Profile columns ---------------------------------------------------------

alter table public.profiles
  add column if not exists username text,
  add column if not exists first_name text not null default '',
  add column if not exists last_name text not null default '',
  add column if not exists verification_status text not null default 'unverified';

alter table public.profiles
  drop constraint if exists profiles_username_format,
  add constraint profiles_username_format check (
    username is null or (
      length(username) between 3 and 24
      and username = lower(username)
      and username ~ '^[a-z0-9][a-z0-9_.]*[a-z0-9]$'
      and position('..' in username) = 0
    )
  ),
  drop constraint if exists profiles_verification_status_check,
  add constraint profiles_verification_status_check check (
    verification_status in ('unverified', 'pending', 'verified')
  );

create unique index if not exists profiles_username_key on public.profiles (username);

-- 2. No approval gate: every profile is active as soon as it is created ------

update public.profiles set status = 'approved' where status = 'pending';
alter table public.profiles alter column status set default 'approved';

update public.profiles
set first_name = case when first_name = '' then split_part(btrim(full_name), ' ', 1) else first_name end,
    last_name = case
      when last_name <> '' then last_name
      when position(' ' in btrim(full_name)) > 0
        then btrim(substr(btrim(full_name), position(' ' in btrim(full_name)) + 1))
      else ''
    end
where full_name <> '' and (first_name = '' or last_name = '');

-- 3. Sign-up trigger: store names + username and create the profile approved -

create or replace function public.create_student_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_email text := coalesce(new.email, '');
  v_full_name text := btrim(coalesce(meta ->> 'full_name', ''));
  v_first_name text := btrim(coalesce(meta ->> 'first_name', ''));
  v_last_name text := btrim(coalesce(meta ->> 'last_name', ''));
  v_username text := lower(btrim(coalesce(meta ->> 'username', '')));
  v_grade text := nullif(btrim(coalesce(meta ->> 'grade_level', '')), '');
  v_note text := nullif(btrim(coalesce(meta ->> 'request_note', '')), '');
  v_role text := 'student';
begin
  if v_first_name = '' and v_last_name = '' and v_full_name <> '' then
    v_first_name := split_part(v_full_name, ' ', 1);
    v_last_name := btrim(substr(v_full_name, length(split_part(v_full_name, ' ', 1)) + 1));
  elsif v_full_name = '' then
    v_full_name := btrim(v_first_name || ' ' || v_last_name);
  end if;

  if length(v_username) not between 3 and 24
     or v_username !~ '^[a-z0-9][a-z0-9_.]*[a-z0-9]$'
     or position('..' in v_username) > 0 then
    v_username := null;
  end if;

  -- The lead tutor is the only account that opens the admin workspace.
  if lower(v_email) = 'aa6993248@gmail.com' then
    v_role := 'teacher';
  end if;

  begin
    insert into public.profiles (id, full_name, first_name, last_name, username, email, role, status, grade_level, request_note)
    values (new.id, v_full_name, v_first_name, v_last_name, v_username, v_email, v_role, 'approved', v_grade, v_note)
    on conflict (id) do nothing;
  exception when unique_violation then
    -- Username already taken: still create the account so the user can pick another one.
    insert into public.profiles (id, full_name, first_name, last_name, username, email, role, status, grade_level, request_note)
    values (new.id, v_full_name, v_first_name, v_last_name, null, v_email, v_role, 'approved', v_grade, v_note)
    on conflict (id) do nothing;
  end;

  return new;
end;
$$;

-- 3b. Pre-sign-up username availability check (safe for signed-out visitors) --

create or replace function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when candidate is null or candidate = '' then false
    when candidate <> lower(candidate) then false
    when length(candidate) not between 3 and 24 then false
    when candidate !~ '^[a-z0-9][a-z0-9_.]*[a-z0-9]$' then false
    when position('..' in candidate) > 0 then false
    else not exists (select 1 from public.profiles p where p.username = candidate)
  end;
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

-- 4. Row level security: students manage their own profile, teachers manage all

drop policy if exists profiles_insert_student_self on public.profiles;
create policy profiles_insert_student_self on public.profiles
  for insert to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'student'
    and status = 'approved'
    and verification_status = 'unverified'
  );

drop policy if exists profiles_update_self_or_teacher on public.profiles;
create policy profiles_update_self_or_teacher on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or (select public.is_teacher()))
  with check (
    ((select auth.uid()) = id and role = 'student')
    or (select public.is_teacher())
  );

-- 5. Students may never grant themselves teacher/admin state -----------------

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not public.is_teacher() then
    new.role := old.role;
    new.status := old.status;
    new.email := old.email;
    new.notes := old.notes;
    -- A student can ask for verification (unverified -> pending) but only a
    -- teacher can grant or remove the verified badge.
    if old.verification_status = 'verified' or new.verification_status = 'verified' then
      new.verification_status := old.verification_status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- 6. RPC used by the "Request Verification" button ----------------------------

create or replace function public.request_verification()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status text;
begin
  if v_uid is null then
    raise exception 'You must be signed in to request verification.' using errcode = '28000';
  end if;

  select p.verification_status into v_status
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found then
    raise exception 'Student profile not found.' using errcode = 'P0002';
  end if;

  if v_status = 'verified' then
    return 'verified';
  end if;

  update public.profiles
  set verification_status = 'pending'
  where id = v_uid and verification_status <> 'verified';

  return 'pending';
end;
$$;

revoke all on function public.request_verification() from public, anon;
grant execute on function public.request_verification() to authenticated;

commit;
