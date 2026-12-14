-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Accounts themselves live in Supabase Auth (Authentication > Users).
-- This adds a public "profiles" table so each account's name is saved too.

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  full_name  text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A logged-in user can read and edit only their own row.
create policy "read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Create the profile automatically whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- "Forgot email?": returns only partly hidden addresses (j***@g***.com) for an exact name match.
create or replace function public.masked_emails_by_name(p_name text)
returns setof text
language sql
security definer set search_path = ''
stable
as $$
  select left(split_part(email, '@', 1), 1) || '***@' ||
         left(split_part(split_part(email, '@', 2), '.', 1), 1) || '***.' ||
         substr(split_part(email, '@', 2), length(split_part(split_part(email, '@', 2), '.', 1)) + 2)
  from public.profiles
  where lower(trim(full_name)) = lower(trim(p_name))
    and email is not null
  limit 5;
$$;

revoke all on function public.masked_emails_by_name(text) from public;
grant execute on function public.masked_emails_by_name(text) to anon, authenticated;
