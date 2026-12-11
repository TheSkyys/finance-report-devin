do $$
begin
  if exists (
    select 1
    from public.profiles
    where username is not null
    group by lower(username)
    having count(*) > 1
  ) then
    raise exception 'Usernames differing only by case exist. Resolve those duplicates before normalizing.';
  end if;

  update public.profiles
  set username = lower(username)
  where username is not null
    and username <> lower(username);

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_username_lowercase'
  ) then
    alter table public.profiles
      add constraint profiles_username_lowercase
      check (username is null or username = lower(username));
  end if;
end;
$$;
