-- The shared leaderboard of Endless Waves (Supabase project "ascension"). Nobody reads or writes the tables directly: players only reach the three functions below.
-- A run asks for a ticket when it begins; the score is taken only with that ticket, once, and only when the time and the points are possible.
create table public.waves_runs(
  id uuid primary key default gen_random_uuid(),
  player uuid not null,
  night smallint not null default 0,
  started_at timestamptz not null default now(),
  used boolean not null default false);
create index waves_runs_started on public.waves_runs(started_at);
create table public.waves_scores(
  player uuid not null,
  week date not null,
  name text not null check(char_length(name) between 1 and 16),
  score integer not null check(score>=0),
  nights smallint not null check(nights between 0 and 500),
  kills integer not null check(kills>=0),
  secs integer not null check(secs>=0),
  castle text not null check(char_length(castle)<=24),
  noble text not null check(char_length(noble)<=16),
  at timestamptz not null default now(),
  primary key(player,week));
create index waves_scores_week on public.waves_scores(week,score desc);
create index waves_scores_best on public.waves_scores(score desc);
alter table public.waves_runs enable row level security;
alter table public.waves_scores enable row level security;
revoke all on public.waves_runs,public.waves_scores from anon,authenticated;

create function public.waves_begin(p_player uuid,p_night integer default 0) returns uuid language plpgsql security definer set search_path='' as $$
declare r uuid;
begin
  if p_player is null or p_night is null or p_night<0 or p_night>2 then return null;end if;
  if (select count(*) from public.waves_runs where started_at>now()-interval '1 minute')>=600 then return null;end if;
  if (select count(*) from public.waves_runs where player=p_player and started_at>now()-interval '1 hour')>=60 then return null;end if;
  if random()<.02 then delete from public.waves_runs where started_at<now()-interval '30 days';end if;
  insert into public.waves_runs(player,night) values(p_player,p_night) returning id into r;
  return r;
end$$;

create function public.waves_submit(p_run uuid,p_player uuid,p_name text,p_score integer,p_nights integer,p_kills integer,p_secs integer,p_castle text,p_noble text) returns text language plpgsql security definer set search_path='' as $$
declare r public.waves_runs;n text;w date:=date_trunc('week',now() at time zone 'utc')::date;
begin
  select * into r from public.waves_runs where id=p_run and player=p_player for update;
  if not found or r.used then return 'no ticket';end if;
  if p_score is null or p_nights is null or p_kills is null or p_secs is null or p_score<0 or p_kills<0 or p_nights not between 0 and 500 then return 'not possible';end if;
  -- points a night can give at most, a night takes at least 15 seconds, and the clock on the wall must have run as long
  if p_score>4000+900::bigint*(p_nights+1)*(p_nights+1) or p_kills>400+40::bigint*(p_nights+1)*(p_nights+1) or p_secs<greatest(0,p_nights-1)*15 then return 'not possible';end if;
  if extract(epoch from now()-r.started_at)<greatest(0,p_nights-1-r.night)*15 then return 'not possible';end if;
  n:=btrim(regexp_replace(regexp_replace(coalesce(p_name,''),'[^[:alnum:] ''.-]','','g'),'\s+',' ','g'));n:=btrim(left(n,16));
  if n='' or lower(regexp_replace(n,'[^[:alnum:]]','','g'))~'(fuck|shit|cunt|nigg|fagg|rape|hitler|nazi|porn|penis|vagina|bitch|whore|slut)' then n:='Guest';end if;
  update public.waves_runs set used=true where id=r.id;
  insert into public.waves_scores as s(player,week,name,score,nights,kills,secs,castle,noble) values(p_player,w,n,p_score,p_nights,p_kills,p_secs,left(coalesce(p_castle,''),24),left(coalesce(p_noble,''),16))
  on conflict(player,week) do update set name=excluded.name,score=excluded.score,nights=excluded.nights,kills=excluded.kills,secs=excluded.secs,castle=excluded.castle,noble=excluded.noble,at=now() where excluded.score>s.score;
  return 'ok';
end$$;

create function public.waves_top(p_week boolean default false,p_player uuid default null,p_limit integer default 50) returns table(rank bigint,name text,score integer,nights smallint,castle text,noble text,mine boolean) language sql stable security definer set search_path='' as $$
  with best as(select distinct on(s.player) s.* from public.waves_scores s where not p_week or s.week=date_trunc('week',now() at time zone 'utc')::date order by s.player,s.score desc,s.at),
  r as(select row_number() over(order by b.score desc,b.nights desc,b.at) k,b.* from best b)
  select r.k,r.name,r.score,r.nights,r.castle,r.noble,r.player is not distinct from p_player from r where r.k<=least(greatest(coalesce(p_limit,50),1),100) or r.player=p_player order by r.k
$$;
revoke all on function public.waves_begin(uuid,integer),public.waves_submit(uuid,uuid,text,integer,integer,integer,integer,text,text),public.waves_top(boolean,uuid,integer) from public;
grant execute on function public.waves_begin(uuid,integer),public.waves_submit(uuid,uuid,text,integer,integer,integer,integer,text,text),public.waves_top(boolean,uuid,integer) to anon,authenticated;

-- 25 December 2026: two boards. 'fair': only the weapon counts (all games played before the Lord Hall belong here, table waves_scores); 'full': with gear, levels and skills
-- (table waves_scores_full). The functions without p_board stay for pages that are still open; they mean 'fair'.
create table public.waves_scores_full(like public.waves_scores including all);
alter table public.waves_scores_full enable row level security;
revoke all on public.waves_scores_full from anon,authenticated;
create function public.waves_submit(p_run uuid,p_player uuid,p_name text,p_score integer,p_nights integer,p_kills integer,p_secs integer,p_castle text,p_noble text,p_board text) returns text language plpgsql security definer set search_path='' as $$
declare r public.waves_runs;n text;w date:=date_trunc('week',now() at time zone 'utc')::date;
begin
  if p_board is distinct from 'full' then return public.waves_submit(p_run,p_player,p_name,p_score,p_nights,p_kills,p_secs,p_castle,p_noble);end if;
  select * into r from public.waves_runs where id=p_run and player=p_player for update;
  if not found or r.used then return 'no ticket';end if;
  if p_score is null or p_nights is null or p_kills is null or p_secs is null or p_score<0 or p_kills<0 or p_nights not between 0 and 500 then return 'not possible';end if;
  if p_score>4000+900::bigint*(p_nights+1)*(p_nights+1) or p_kills>400+40::bigint*(p_nights+1)*(p_nights+1) or p_secs<greatest(0,p_nights-1)*15 then return 'not possible';end if;
  if extract(epoch from now()-r.started_at)<greatest(0,p_nights-1-r.night)*15 then return 'not possible';end if;
  n:=btrim(regexp_replace(regexp_replace(coalesce(p_name,''),'[^[:alnum:] ''.-]','','g'),'\s+',' ','g'));n:=btrim(left(n,16));
  if n='' or lower(regexp_replace(n,'[^[:alnum:]]','','g'))~'(fuck|shit|cunt|nigg|fagg|rape|hitler|nazi|porn|penis|vagina|bitch|whore|slut)' then n:='Guest';end if;
  update public.waves_runs set used=true where id=r.id;
  insert into public.waves_scores_full as s(player,week,name,score,nights,kills,secs,castle,noble) values(p_player,w,n,p_score,p_nights,p_kills,p_secs,left(coalesce(p_castle,''),24),left(coalesce(p_noble,''),16))
  on conflict(player,week) do update set name=excluded.name,score=excluded.score,nights=excluded.nights,kills=excluded.kills,secs=excluded.secs,castle=excluded.castle,noble=excluded.noble,at=now() where excluded.score>s.score;
  return 'ok';
end$$;
create function public.waves_top(p_week boolean,p_player uuid,p_limit integer,p_board text) returns table(rank bigint,name text,score integer,nights smallint,castle text,noble text,mine boolean) language sql stable security definer set search_path='' as $$
  with a as(select s.* from public.waves_scores s where p_board is distinct from 'full' union all select f.* from public.waves_scores_full f where p_board='full'),
  best as(select distinct on(s.player) s.* from a s where not coalesce(p_week,false) or s.week=date_trunc('week',now() at time zone 'utc')::date order by s.player,s.score desc,s.at),
  r as(select row_number() over(order by b.score desc,b.nights desc,b.at) k,b.* from best b)
  select r.k,r.name,r.score,r.nights,r.castle,r.noble,r.player is not distinct from p_player from r where r.k<=least(greatest(coalesce(p_limit,50),1),100) or r.player=p_player order by r.k
$$;
revoke all on function public.waves_submit(uuid,uuid,text,integer,integer,integer,integer,text,text,text),public.waves_top(boolean,uuid,integer,text) from public;
grant execute on function public.waves_submit(uuid,uuid,text,integer,integer,integer,integer,text,text,text),public.waves_top(boolean,uuid,integer,text) to anon,authenticated;

-- Later the same day the owner wanted one leaderboard: 'all' reads both tables and shows the best score of each player. New scores go to waves_scores_full. Applied as migration waves_one_board
-- (create or replace of the four-argument waves_top: the first line became
--  with a as(select s.* from public.waves_scores s where p_board is distinct from 'full' union all select f.* from public.waves_scores_full f where p_board in('full','all')), ...)
