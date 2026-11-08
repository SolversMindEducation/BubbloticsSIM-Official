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

-- adds 1 to 'games' or 'players' and returns the new value
create or replace function public.bump_counter(counter_name text)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.play_counts
     set value = value + 1
   where name = counter_name
     and counter_name in ('games', 'players')
  returning value;
$$;

revoke all on function public.bump_counter(text) from public;
grant execute on function public.bump_counter(text) to anon, authenticated;
