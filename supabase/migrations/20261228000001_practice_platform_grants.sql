-- Supabase's default privileges grant ALL on new public tables to anon and
-- authenticated, overriding the narrower grants in the create-table migration.
-- Re-assert least privilege so RLS policies are backed by matching table grants.

begin;

revoke all on public.biomes from public, anon, authenticated;
grant select on public.biomes to anon, authenticated;
grant update on public.biomes to authenticated;

revoke all on public.practice_levels from public, anon, authenticated;
grant select on public.practice_levels to anon, authenticated;
grant insert, update, delete on public.practice_levels to authenticated;

revoke all on public.student_progress from public, anon, authenticated;
grant select, insert, update on public.student_progress to authenticated;

commit;
