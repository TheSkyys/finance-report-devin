grant usage on schema public to authenticated;

revoke all on table public.notifications from public, anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;

alter table public.notifications enable row level security;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
on public.notifications
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists notifications_select_own_restrictive on public.notifications;
create policy notifications_select_own_restrictive
on public.notifications
as restrictive
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
on public.notifications
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists notifications_update_own_restrictive on public.notifications;
create policy notifications_update_own_restrictive
on public.notifications
as restrictive
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.create_monthly_limit_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_user_ids uuid[];
  affected_months date[];
  affected_period record;
  monthly_limit numeric;
  monthly_expenses numeric;
  notification_type text;
  notification_title text;
  notification_message text;
  formatted_expenses text;
  formatted_limit text;
begin
  if tg_op = 'INSERT' then
    affected_user_ids := array[new.user_id];
    affected_months := array[
      (pg_catalog.date_trunc('month', new.datetime at time zone 'Asia/Jakarta'))::date
    ];
  elsif tg_op = 'DELETE' then
    affected_user_ids := array[old.user_id];
    affected_months := array[
      (pg_catalog.date_trunc('month', old.datetime at time zone 'Asia/Jakarta'))::date
    ];
  else
    affected_user_ids := array[old.user_id, new.user_id];
    affected_months := array[
      (pg_catalog.date_trunc('month', old.datetime at time zone 'Asia/Jakarta'))::date,
      (pg_catalog.date_trunc('month', new.datetime at time zone 'Asia/Jakarta'))::date
    ];
  end if;

  for affected_period in
    select distinct periods.user_id, periods.reference_month
    from pg_catalog.unnest(affected_user_ids, affected_months)
      as periods(user_id, reference_month)
    where periods.user_id is not null
      and periods.reference_month is not null
    order by periods.user_id, periods.reference_month
  loop
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        affected_period.user_id::text || ':' || affected_period.reference_month::text,
        0
      )
    );

    select profile.monthly_limit
      into monthly_limit
    from public.profiles as profile
    where profile.id = affected_period.user_id;

    if not found or monthly_limit is null then
      continue;
    end if;

    select coalesce(pg_catalog.sum(t.amount), 0)
      into monthly_expenses
    from public.transactions as t
    join public.categories as category
      on category.id = t.id_category
    where t.user_id = affected_period.user_id
      and category.types = 'Expense'
      and t.datetime >= (
        affected_period.reference_month::timestamp at time zone 'Asia/Jakarta'
      )
      and t.datetime < (
        (affected_period.reference_month + interval '1 month')
        at time zone 'Asia/Jakarta'
      );

    if monthly_expenses = monthly_limit then
      notification_type := 'monthly_limit_reached';
      notification_title := 'Batas bulanan tercapai';
    elsif monthly_expenses > monthly_limit then
      notification_type := 'monthly_limit_exceeded';
      notification_title := 'Batas bulanan terlampaui';
    else
      continue;
    end if;

    formatted_expenses := pg_catalog.to_char(
      monthly_expenses,
      'FM999,999,999,999,999,990.00'
    );
    formatted_limit := pg_catalog.to_char(
      monthly_limit,
      'FM999,999,999,999,999,990.00'
    );

    if notification_type = 'monthly_limit_reached' then
      notification_message :=
        'Pengeluaran bulan ini mencapai Rp' || formatted_expenses ||
        ' dari batas Rp' || formatted_limit || '.';
    else
      notification_message :=
        'Pengeluaran bulan ini Rp' || formatted_expenses ||
        ' telah melampaui batas Rp' || formatted_limit || '.';
    end if;

    insert into public.notifications (
      user_id,
      title,
      message,
      type,
      reference_month
    )
    values (
      affected_period.user_id,
      notification_title,
      notification_message,
      notification_type,
      affected_period.reference_month
    )
    on conflict (user_id, type, reference_month) do nothing;
  end loop;

  return null;
end;
$$;

revoke execute on function public.create_monthly_limit_notification()
  from public, anon, authenticated;

drop trigger if exists transactions_monthly_limit_notification on public.transactions;
create trigger transactions_monthly_limit_notification
after insert or update or delete on public.transactions
for each row
execute function public.create_monthly_limit_notification();

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication supabase_realtime is missing.';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;