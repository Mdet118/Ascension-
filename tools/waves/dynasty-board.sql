-- Apply after board.sql on a development database. Keep the legacy signature and one combined board.
begin;
create or replace function public.waves_top(p_week boolean,p_player uuid,p_limit integer,p_board text)
returns table(rank bigint,name text,score integer,nights smallint,castle text,noble text,mine boolean)
language sql stable security definer set search_path='' as $$
 with entries as (
   select player,week,name,score,nights,castle,noble,at from public.waves_scores
    where p_board is distinct from 'full'
   union all
   select player,week,name,score,nights,castle,noble,at from public.waves_scores_full
    where p_board in ('full','all')
 ), per_player as (
   select e.*, row_number() over(partition by e.player order by e.score desc,e.nights desc,e.at,e.name,e.castle,e.noble) as pick
   from entries e where not coalesce(p_week,false) or e.week=date_trunc('week',now() at time zone 'utc')::date
 ), ranked as (
   select b.*,row_number() over(order by b.score desc,b.nights desc,b.at,b.player) as pos
   from per_player b where b.pick=1
 )
 select r.pos,r.name,r.score,r.nights,r.castle,r.noble,r.player is not distinct from p_player
 from ranked r where r.pos<=least(greatest(coalesce(p_limit,50),1),100) or r.player=p_player order by r.pos
$$;
revoke all on function public.waves_top(boolean,uuid,integer,text) from public;
grant execute on function public.waves_top(boolean,uuid,integer,text) to anon,authenticated;
commit;
