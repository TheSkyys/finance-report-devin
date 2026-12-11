grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;

alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_own'
  ) then
    execute 'create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid()) = id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_insert_own'
  ) then
    execute 'create policy profiles_insert_own on public.profiles for insert to authenticated with check ((select auth.uid()) = id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_update_own'
  ) then
    execute 'create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id)';
  end if;
end;
$$;

select
 has_table_privilege('authenticated', 'public.profiles', 'select') as can_select,
 has_table_privilege('authenticated', 'public.profiles', 'insert') as can_insert,
 has_table_privilege('authenticated', 'public.profiles', 'update') as can_update;
