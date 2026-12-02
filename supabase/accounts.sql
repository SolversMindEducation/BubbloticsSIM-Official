-- ACCOUNTS for Bubblotics Sim (js/account.js, api/itd-pass.js)
-- Run this in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Needs leaderboard.sql to have been run first (the developer tools edit that table).
--
-- Sign-in itself is Supabase Auth: turn on the Discord and Google providers in
-- Dashboard -> Authentication -> Sign In / Providers (see the steps in js/account.js or the README).
--
-- profiles     one row per account: name, team, role (player / beta / developer)
-- match_stats  one row per match you finish while signed in (your profile page is built from these)
-- Everyone can read profiles and stats (they're shown on profile pages); you can only change your own,
-- and nobody can make themselves a developer or beta tester: only a developer can change roles.

create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null default 'Player',
  avatar_url text,
  team       text,
  role       text not null default 'player' check (role in ('player', 'beta', 'developer')),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists main_robot text;   -- the robot shown on your driver card
alter table public.profiles enable row level security;
create or replace function public.is_developer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'developer')
$$;
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "update your own profile" on public.profiles;
create policy "update your own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "developers update profiles" on public.profiles;
create policy "developers update profiles" on public.profiles for update using (public.is_developer());

-- keep names and team numbers tidy, and keep the role unless a developer changes it
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := left(btrim(regexp_replace(coalesce(new.name, 'Player'), '[<>]', '', 'g')), 24);
  if new.name = '' then new.name := 'Player'; end if;
  new.main_robot := nullif(left(regexp_replace(coalesce(new.main_robot, ''), '[^0-9]', '', 'g'), 6), '');
  new.team := nullif(left(regexp_replace(coalesce(new.team, ''), '[^0-9]', '', 'g'), 6), '');
  -- only a developer may change a role; the SQL Editor (no signed-in user) is the admin and may too
  if tg_op = 'UPDATE' and new.role is distinct from old.role and auth.uid() is not null
     and not exists (select 1 from public.profiles where id = auth.uid() and role = 'developer') then
    new.role := old.role;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.profiles_guard();

-- a profile is made the first time someone signs in (name and picture from Discord or Google)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (new.id,
          coalesce(new.raw_user_meta_data->'custom_claims'->>'global_name', new.raw_user_meta_data->>'full_name',
                   new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'user_name', split_part(new.email, '@', 1), 'Player'),
          new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table if not exists public.match_stats (
  id        bigserial primary key,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  kind      text not null check (kind in ('solo', '2v0', '1v1', '1v2', '2v1', '2v2', 'online', 'event', 'season')),
  robot     text not null,
  score     integer not null check (score between 0 and 5000),
  opp       integer not null default 0 check (opp between 0 and 5000),
  won       boolean,
  secs      integer not null default 150 check (secs between 0 and 600),
  event     text,
  played_at timestamptz not null default now()
);
create index if not exists match_stats_user on public.match_stats (user_id, played_at desc);
alter table public.match_stats enable row level security;
drop policy if exists "stats are public" on public.match_stats;
create policy "stats are public" on public.match_stats for select using (true);
drop policy if exists "add your own matches" on public.match_stats;
create policy "add your own matches" on public.match_stats for insert with check (auth.uid() = user_id);

-- DEVELOPER TOOLS: set or remove anyone's leaderboard score (only for accounts with role = 'developer')


create or replace function public.dev_set_score(p_board text, p_name text, p_score integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_developer() then raise exception 'developers only'; end if;
  if p_score < 0 or p_score > 5000 then raise exception 'score out of range'; end if;
  insert into public.leaderboard (board, name_key, name, score, updated_at)
  values (p_board, lower(btrim(p_name)), btrim(p_name), p_score, now())
  on conflict (board, name_key) do update set name = excluded.name, score = excluded.score, updated_at = now();
end $$;

create or replace function public.dev_delete_score(p_board text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_developer() then raise exception 'developers only'; end if;
  delete from public.leaderboard where board = p_board and name_key = lower(btrim(p_name));
end $$;

revoke all on function public.dev_set_score(text, text, integer), public.dev_delete_score(text, text) from public, anon;
grant execute on function public.dev_set_score(text, text, integer), public.dev_delete_score(text, text), public.is_developer() to authenticated;

-- MAKE YOURSELF THE DEVELOPER: sign in to the game once, then run this with your sign-in email.
--   update public.profiles set role = 'developer' where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
-- A beta tester:
--   update public.profiles set role = 'beta' where id = (select id from auth.users where email = 'THEIR-EMAIL@example.com');
-- (Once you are a developer you can also change roles from the game: Account -> Developer.)
