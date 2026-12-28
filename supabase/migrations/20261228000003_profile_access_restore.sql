-- Restore the plan / trial / points profile columns and RPCs the portal reads on every sign-in.

begin;

-- 1. Columns the portal expects on public.profiles -----------------------------

alter table public.profiles
  add column if not exists points integer not null default 0,
  add column if not exists plan text not null default 'free',
  add column if not exists trial_status text not null default 'available';

alter table public.profiles
  drop constraint if exists profiles_plan_check,
  add constraint profiles_plan_check check (plan in ('free', 'paid')),
  drop constraint if exists profiles_trial_status_check,
  add constraint profiles_trial_status_check check (trial_status in ('available', 'pending', 'approved', 'used'));

-- 2. Students may never grant themselves points, plans or trials --------------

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
    new.points := old.points;
    new.plan := old.plan;
    new.trial_status := old.trial_status;
    -- A student can ask for verification (unverified -> pending) but only a
    -- teacher can grant or remove the verified badge.
    if old.verification_status = 'verified' or new.verification_status = 'verified' then
      new.verification_status := old.verification_status;
    end if;
    if old.verification_status = 'pending' and new.verification_status = 'unverified' then
      new.verification_status := old.verification_status;
    end if;
  end if;
  return new;
end;
$$;

-- 3. Practice points: awards only to the signed-in student ---------------------

create or replace function public.add_user_points(points_to_add integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_total integer;
begin
  if v_uid is null then
    raise exception 'You must be signed in to earn points.' using errcode = '28000';
  end if;

  if points_to_add is null or points_to_add <= 0 or points_to_add > 1000 then
    raise exception 'Points increment must be between 1 and 1000.' using errcode = '22023';
  end if;

  update public.profiles
  set points = coalesce(points, 0) + points_to_add
  where id = v_uid
  returning points into v_total;

  if v_total is null then
    raise exception 'Student profile not found.' using errcode = 'P0002';
  end if;

  return v_total;
end;
$$;

revoke all on function public.add_user_points(integer) from public, anon;
grant execute on function public.add_user_points(integer) to authenticated;

-- 4. Free trial requests: one trial per student, approved by the teacher -------

create or replace function public.request_free_trial()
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
    raise exception 'You must be signed in to request a free trial.' using errcode = '28000';
  end if;

  select p.trial_status into v_status
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found then
    raise exception 'Student profile not found.' using errcode = 'P0002';
  end if;

  if v_status = 'available' then
    update public.profiles set trial_status = 'pending' where id = v_uid;
    return 'pending';
  end if;

  return v_status;
end;
$$;

revoke all on function public.request_free_trial() from public, anon;
grant execute on function public.request_free_trial() to authenticated;

-- 5. Teacher-only: decline a registration and remove the auth user -------------

create or replace function public.decline_and_delete_user(target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if not public.is_teacher() then
    raise exception 'Only the teacher can remove student accounts.' using errcode = '42501';
  end if;

  select role into v_role from public.profiles where id = target_user_id;
  if v_role = 'teacher' then
    return jsonb_build_object('success', false, 'message', 'The teacher account cannot be removed.');
  end if;

  delete from public.profiles where id = target_user_id;
  delete from auth.users where id = target_user_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke all on function public.decline_and_delete_user(uuid) from public, anon;
grant execute on function public.decline_and_delete_user(uuid) to authenticated;

commit;
