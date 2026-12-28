-- The privilege guard must stop direct end-user writes, but not the trusted
-- SECURITY DEFINER RPCs (request_free_trial, add_user_points, ...) that run as
-- the function owner. Running the trigger as SECURITY INVOKER keeps the
-- effective role visible: 'authenticated'/'anon' for PostgREST requests,
-- 'postgres' inside the definer RPCs.

begin;

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (select auth.uid()) is not null
     and not public.is_teacher() then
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

commit;
