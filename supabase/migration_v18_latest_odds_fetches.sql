-- Samma tidsstämpel som loppvyn hämtar, för flera omgångar i ett anrop.
-- Kör med användarens befintliga RLS på odds_snapshots.
create or replace function public.latest_odds_fetches(game_ids text[])
returns table(game_id text, captured_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select ids.game_id, latest.captured_at
  from (select distinct unnest(game_ids) as game_id) ids
  cross join lateral (
    select s.captured_at
    from public.odds_snapshots s
    where s.game_id = ids.game_id
    order by s.captured_at desc
    limit 1
  ) latest;
$$;

revoke all on function public.latest_odds_fetches(text[]) from public;
grant execute on function public.latest_odds_fetches(text[]) to authenticated;
