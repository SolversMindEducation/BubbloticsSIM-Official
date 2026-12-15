-- LEADERBOARD for Bubblotics Sim (js/leaderboard.js)
-- Run this in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- It is safe to run again (e.g. after an update): nothing on the leaderboard is lost, except names the filter blocks.
--
-- One top-10 board per match mode and robot, e.g. 'solo:35858' or '2v2:118', plus Into the Deep's 'itd:11329'.
-- Every name appears at most once per board, with its best score: a lower score
-- for the same name never replaces a higher one. Names are compared ignoring
-- upper/lower case and spaces at the ends.
-- Visitors can read the boards. Only signed-in players can add scores, through submit_score();
-- each name belongs to the account that first saved it (user_id), so nobody else can post under it.

create table if not exists public.leaderboard (
  board      text        not null,
  name_key   text        not null,   -- lower-case name, used to spot the same person
  name       text        not null,   -- the name as it is shown
  score      integer     not null,
  updated_at timestamptz not null default now(),
  primary key (board, name_key)
);

alter table public.leaderboard add column if not exists user_id uuid;  -- the account that saved it (older rows: none)

create index if not exists leaderboard_board_score on public.leaderboard (board, score desc, updated_at);

alter table public.leaderboard enable row level security;

drop policy if exists "anyone can read the leaderboard" on public.leaderboard;
create policy "anyone can read the leaderboard"
  on public.leaderboard for select
  using (true);

-- NAME FILTER: names with rude words can't go on the leaderboard, and any that are already on it are removed.
-- The check undoes common tricks first: upper case, numbers and symbols for letters (sh1t, $hit, @ss),
-- dots or spaces between letters (f.u.c.k) and repeated letters (fuuuck).
-- whole_word = false: blocked anywhere in a name.  whole_word = true: only blocked as a word of its own,
-- for short words that hide inside normal words (ass in 'class', cock in 'peacock').
-- To block another word later:  insert into public.banned_words (word, whole_word) values ('word', false);
-- (any names already on the leaderboard with that word are deleted straight away).
create table if not exists public.banned_words (
  word       text primary key,
  whole_word boolean not null default false
);
alter table public.banned_words enable row level security;  -- not readable by visitors

insert into public.banned_words (word, whole_word) values
  ('fuck', false),
  ('fuk', false),
  ('phuck', false),
  ('shit', false),
  ('shyt', false),
  ('cunt', false),
  ('bitch', false),
  ('bastard', false),
  ('asshole', false),
  ('arsehole', false),
  ('nigger', false),
  ('nigga', false),
  ('nigg', false),
  ('faggot', false),
  ('retard', false),
  ('whore', false),
  ('slut', false),
  ('penis', false),
  ('vagina', false),
  ('porn', false),
  ('rapist', false),
  ('pussy', false),
  ('twat', false),
  ('wank', false),
  ('jizz', false),
  ('boob', false),
  ('dildo', false),
  ('nazi', false),
  ('hitler', false),
  ('kkk', false),
  ('kike', false),
  ('tranny', false),
  ('molest', false),
  ('pedophile', false),
  ('paedophile', false),
  ('killyourself', false),
  ('motherf', false),
  ('bollock', false),
  ('bellend', false),
  ('piss', false),
  ('milf', false),
  ('hentai', false),
  ('xxx', false),
  ('cumshot', false),
  ('blowjob', false),
  ('handjob', false),
  ('dickhead', false),
  ('cocksuck', false),
  ('titties', false),
  ('schlong', false),
  ('skank', false),
  ('buttplug', false),
  ('ass', true),
  ('arse', true),
  ('anus', true),
  ('dick', true),
  ('cock', true),
  ('cum', true),
  ('tit', true),
  ('tits', true),
  ('sex', true),
  ('rape', true),
  ('fag', true),
  ('fags', true),
  ('spic', true),
  ('chink', true),
  ('coon', true),
  ('dyke', true),
  ('homo', true),
  ('negro', true),
  ('prick', true),
  ('kys', true),
  ('stfu', true),
  ('wtf', true),
  ('fck', true),
  ('btch', true),
  ('hoe', true),
  ('hoes', true),
  ('pedo', true),
  ('nonce', true),
  ('smd', true),
  ('dumbass', true),
  ('jackass', true)
on conflict (word) do nothing;

create or replace function public.name_is_bad(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  s        text := translate(lower(coalesce(p_name, '')), '0134578@$!|', 'oieastbasii');
  letters  text := regexp_replace(s, '[^a-z]', '', 'g');
  squashed text := regexp_replace(letters, '(.)\1+', '\1', 'g');
  words    text[] := regexp_split_to_array(btrim(regexp_replace(s, '[^a-z]+', ' ', 'g')), ' ');
begin
  return exists (
    select 1 from public.banned_words b
     where (not b.whole_word and (position(b.word in letters) > 0
                                  or (length(regexp_replace(b.word, '(.)\1+', '\1', 'g')) >= 4   -- 'kkk' squashed is just 'k': too short to look for
                                      and position(regexp_replace(b.word, '(.)\1+', '\1', 'g') in squashed) > 0)))
        or (b.whole_word and (b.word = any(words)
                              or (length(regexp_replace(b.word, '(.)\1+', '\1', 'g')) >= 3
                                  and regexp_replace(b.word, '(.)\1+', '\1', 'g') = any(array(select regexp_replace(w, '(.)\1+', '\1', 'g') from unnest(words) w)))
                              or letters = b.word))
  );
end;
$$;

-- adding a word removes the leaderboard spots of names that have it
create or replace function public.purge_bad_names()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.leaderboard where public.name_is_bad(name);
  return null;
end;
$$;

drop trigger if exists banned_words_purge on public.banned_words;
create trigger banned_words_purge after insert or update on public.banned_words
  for each statement execute function public.purge_bad_names();

-- remove any bad names already on the leaderboard
delete from public.leaderboard where public.name_is_bad(name);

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
  v_uid  uuid := auth.uid();
  v_own  uuid;
begin
  if v_uid is null then
    raise exception 'sign in to save your score';
  end if;
  if p_board !~ '^((solo|2v0|1v1|1v2|2v1|2v2):(35858|35857|118|36077|11329|22242|19705|28333|22261|12808|39607|19450)|itd:11329)$' then  -- BIOBUZZ boards, and Into the Deep's (itd/lb.js)
    raise exception 'unknown board';
  end if;
  if length(v_name) < 1 or length(v_name) > 20 or v_name !~ '^[A-Za-z0-9 _.\-]+$' then
    raise exception 'names are 1 to 20 letters, numbers, spaces, _ . or -';
  end if;
  if public.name_is_bad(v_name) then
    raise exception 'name not allowed';
  end if;
  if p_score is null or p_score < 1 or p_score > 2000 then
    raise exception 'score out of range';
  end if;

  select l.score, l.user_id into v_old, v_own from public.leaderboard l where l.board = p_board and l.name_key = v_key;
  if v_old is not null and v_own is not null and v_own <> v_uid then
    raise exception 'that name is taken on this board';
  end if;

  if v_old is null then
    insert into public.leaderboard (board, name_key, name, score, user_id) values (p_board, v_key, v_name, p_score, v_uid);
    return query select p_score, true;
  elsif p_score > v_old then
    update public.leaderboard set score = p_score, name = v_name, user_id = v_uid, updated_at = now()
     where board = p_board and name_key = v_key;
    return query select p_score, true;
  else
    return query select v_old, false;
  end if;
end;
$$;

revoke all on function public.submit_score(text, text, integer) from public;
revoke execute on function public.submit_score(text, text, integer) from anon;
grant execute on function public.submit_score(text, text, integer) to authenticated;  -- signed-in players only
