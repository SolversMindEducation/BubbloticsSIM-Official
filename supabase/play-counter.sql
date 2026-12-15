-- PLAY COUNTER for Bubblotics Sim (shown on the main menu by js/stats.js)
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- It makes a small table with two counts (games, players) that anyone can read,
-- and a function that adds 1 to one of them. Nobody can change the numbers
-- any other way (no insert/update/delete rights for visitors).

create table if not exists public.play_counts (
  name  text primary key,
  value bigint not null default 0
);

insert into public.play_counts (name) values ('games'), ('players')
on conflict (name) do nothing;

alter table public.play_counts enable row level security;

drop policy if exists "anyone can read the play counts" on public.play_counts;
create policy "anyone can read the play counts"
  on public.play_counts for select
  using (true);

-- PLAYS BY DAY: the same two counts, kept for each day (UTC), for the developer-only chart in Account -> Analytics.
-- Run accounts.sql first.
-- Days before this was set up have no row (the totals above still count them).
create table if not exists public.play_days (
  day     date   primary key,
  games   bigint not null default 0,
  players bigint not null default 0
);
alter table public.play_days enable row level security;
-- only developers can read it (needs public.is_developer() from accounts.sql); visitors only add to it through bump_counter
drop policy if exists "anyone can read the plays by day" on public.play_days;
drop policy if exists "developers read the plays by day" on public.play_days;
create policy "developers read the plays by day"
  on public.play_days for select
  using (public.is_developer());

-- adds 1 to 'games' or 'players' (the total and today's row) and returns the new total
create or replace function public.bump_counter(counter_name text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare v bigint;
begin
  if counter_name not in ('games', 'players') then return null; end if;
  update public.play_counts set value = value + 1 where name = counter_name returning value into v;
  insert into public.play_days (day, games, players)
    values ((now() at time zone 'utc')::date,
            case when counter_name = 'games' then 1 else 0 end,
            case when counter_name = 'players' then 1 else 0 end)
  on conflict (day) do update
    set games   = public.play_days.games   + excluded.games,
        players = public.play_days.players + excluded.players;
  return v;
end;
$$;

revoke all on function public.bump_counter(text) from public;
grant execute on function public.bump_counter(text) to anon, authenticated;
