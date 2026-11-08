-- LEADERBOARD for Bubblotics Sim (js/leaderboard.js)
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- One top-10 board per match mode and robot, e.g. 'solo:35858' or '2v2:118'.
-- Every name appears at most once per board, with its best score: a lower score
-- for the same name never replaces a higher one. Names are compared ignoring
-- upper/lower case and spaces at the ends.
-- Visitors can read the boards, and can only add scores through submit_score().

create table if not exists public.leaderboard (
  board      text        not null,
  name_key   text        not null,   -- lower-case name, used to spot the same person
  name       text        not null,   -- the name as it is shown
  score      integer     not null,
  updated_at timestamptz not null default now(),
  primary key (board, name_key)
);

create index if not exists leaderboard_board_score on public.leaderboard (board, score desc, updated_at);

alter table public.leaderboard enable row level security;

drop policy if exists "anyone can read the leaderboard" on public.leaderboard;
create policy "anyone can read the leaderboard"
  on public.leaderboard for select
  using (true);

-- Saves a score for a name on a board, keeping only that name's best.
-- Returns the name's best score on the board afterwards, and whether this score became it.
create or replace function public.submit_score(p_board text, p_name text, p_score integer)
returns table (best integer, improved boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_key  text := lower(v_name);
  v_old  integer;
begin
  if p_board !~ '^(solo|1v1|1v2|2v1|2v2):(35858|35857|118|36077)$' then
    raise exception 'unknown board';
  end if;
  if length(v_name) < 1 or length(v_name) > 20 or v_name !~ '^[A-Za-z0-9 _.\-]+$' then
    raise exception 'names are 1 to 20 letters, numbers, spaces, _ . or -';
  end if;
  if p_score is null or p_score < 1 or p_score > 2000 then
    raise exception 'score out of range';
  end if;

  select l.score into v_old from public.leaderboard l where l.board = p_board and l.name_key = v_key;

  if v_old is null then
    insert into public.leaderboard (board, name_key, name, score) values (p_board, v_key, v_name, p_score);
    return query select p_score, true;
  elsif p_score > v_old then
    update public.leaderboard set score = p_score, name = v_name, updated_at = now()
     where board = p_board and name_key = v_key;
    return query select p_score, true;
  else
    return query select v_old, false;
  end if;
end;
$$;

revoke all on function public.submit_score(text, text, integer) from public;
grant execute on function public.submit_score(text, text, integer) to anon, authenticated;
