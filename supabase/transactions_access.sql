grant usage on schema public to authenticated;

revoke all on table public.categories, public.transactions
  from public, anon, authenticated;

grant select on table public.categories to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;

alter table public.categories enable row level security;
alter table public.transactions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'categories'
      and policyname = 'categories_select_authenticated'
  ) then
    execute 'create policy categories_select_authenticated on public.categories for select to authenticated using (true)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'transactions'
      and policyname = 'transactions_select_own'
  ) then
    execute 'create policy transactions_select_own on public.transactions for select to authenticated using ((select auth.uid()) = user_id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'transactions'
      and policyname = 'transactions_insert_own'
  ) then
    execute 'create policy transactions_insert_own on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'transactions'
      and policyname = 'transactions_update_own'
  ) then
    execute 'create policy transactions_update_own on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'transactions'
      and policyname = 'transactions_delete_own'
  ) then
    execute 'create policy transactions_delete_own on public.transactions for delete to authenticated using ((select auth.uid()) = user_id)';
  end if;
end;
$$;

select
  has_table_privilege('authenticated', 'public.transactions', 'select') as authenticated_can_select,
  has_table_privilege('authenticated', 'public.transactions', 'insert') as authenticated_can_insert,
  has_table_privilege('authenticated', 'public.transactions', 'update') as authenticated_can_update,
  has_table_privilege('authenticated', 'public.transactions', 'delete') as authenticated_can_delete,
  has_table_privilege('anon', 'public.transactions', 'insert') as anon_can_insert,
  has_table_privilege('anon', 'public.transactions', 'update') as anon_can_update,
  has_table_privilege('anon', 'public.transactions', 'delete') as anon_can_delete;

select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('categories', 'transactions')
order by tablename;
