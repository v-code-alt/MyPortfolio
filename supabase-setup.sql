-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- 1. A profile row (the full name) for every account
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select using (auth.uid() = id);

-- 2. Create the profile automatically at sign up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do update set name = excluded.name;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. "Forgot email": match by full name, return only hidden addresses like j***@g***.com
create or replace function public.find_email_by_name(full_name text) returns text[]
language sql security definer set search_path = public, auth as $$
  select coalesce(array_agg(
    left(u.email, 1) || '***@' ||
    left(split_part(u.email, '@', 2), 1) || '***.' ||
    substring(split_part(u.email, '@', 2) from position('.' in split_part(u.email, '@', 2)) + 1)
  ), '{}')
  from public.profiles p join auth.users u on u.id = p.id
  where lower(regexp_replace(trim(p.name), '\s+', ' ', 'g'))
      = lower(regexp_replace(trim(full_name), '\s+', ' ', 'g'));
$$;
grant execute on function public.find_email_by_name(text) to anon, authenticated;
