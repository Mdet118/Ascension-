-- Help messages, play counts and the owner's page (Supabase project "ascension"). Applied as migration support_counts_owner_page.
-- To let a device of the owner in: update public.owner_devices set ok=true where code='THE CODE HE SENDS' and not ok;
-- counts: only sums per day are kept, never who played
create table public.pulse_days(day date not null,what text not null check(char_length(what)<=16),n bigint not null default 0,primary key(day,what));
create table public.pulse_errors(day date not null,text text not null check(char_length(text)<=200),n integer not null default 1,primary key(day,text));
-- messages: who is a secret made by the player's own device; it says nothing about the person
create table public.support_messages(
  id uuid primary key default gen_random_uuid(),who uuid not null,
  kind text not null check(kind in('problem','idea','opinion')),area text not null check(char_length(area)<=24),
  body text not null check(char_length(body) between 1 and 3000),info text not null default '' check(char_length(info)<=400),
  at timestamptz not null default now(),answer text check(char_length(answer)<=2000),answered_at timestamptz,seen boolean not null default false,done boolean not null default false);
create index support_messages_who on public.support_messages(who,at desc);
create index support_messages_at on public.support_messages(at desc);
-- devices that may open the owner's page: only a fingerprint of their key is kept, and each must be let in by hand
create table public.owner_devices(hash text primary key,code text not null unique,ok boolean not null default false,label text not null default '',at timestamptz not null default now(),last_at timestamptz);
alter table public.pulse_days enable row level security;
alter table public.pulse_errors enable row level security;
alter table public.support_messages enable row level security;
alter table public.owner_devices enable row level security;
revoke all on public.pulse_days,public.pulse_errors,public.support_messages,public.owner_devices from anon,authenticated;

create function public.pulse(p_counts jsonb,p_error text default null) returns void language plpgsql security definer set search_path='' as $$
declare k text;v numeric;d date:=(now() at time zone 'America/New_York')::date;e text;
begin
  insert into public.pulse_days as p values(d,'calls',1) on conflict(day,what) do update set n=p.n+1;
  if (select n from public.pulse_days where day=d and what='calls')>300000 then return;end if;
  if jsonb_typeof(p_counts)='object' then
    for k,v in select x.key,(x.value#>>'{}')::numeric from jsonb_each(p_counts) x where jsonb_typeof(x.value)='number' limit 24 loop
      if k!~'^(players|new|back1|back7|back30|iphone|android|computer|installed|campaign|waves|games|minutes|hall|packs|night[0-9]{1,2})$' then continue;end if;
      v:=least(greatest(floor(v),0),case when k='minutes' then 180 when k in('games','packs') or k like 'night%' then 40 else 1 end);
      if v>0 then insert into public.pulse_days as p values(d,k,v::bigint) on conflict(day,what) do update set n=p.n+excluded.n;end if;
    end loop;
  end if;
  e:=left(btrim(regexp_replace(coalesce(p_error,''),'\s+',' ','g')),200);
  if e<>'' then
    update public.pulse_errors set n=n+1 where day=d and text=e;
    if not found and (select count(*) from public.pulse_errors where day=d)<100 then insert into public.pulse_errors(day,text) values(d,e) on conflict do nothing;end if;
  end if;
end$$;

create function public.support_send(p_who uuid,p_kind text,p_area text,p_body text,p_info text default '') returns text language plpgsql security definer set search_path='' as $$
declare b text:=btrim(coalesce(p_body,''));
begin
  if p_who is null or b='' or p_kind is null or p_kind not in('problem','idea','opinion') then return 'empty';end if;
  if (select count(*) from public.support_messages where who=p_who and at>now()-interval '1 hour')>=5 then return 'slow';end if;
  if (select count(*) from public.support_messages where at>now()-interval '1 hour')>=300 then return 'slow';end if;
  insert into public.support_messages(who,kind,area,body,info) values(p_who,p_kind,left(coalesce(p_area,''),24),left(b,3000),left(coalesce(p_info,''),400));
  return 'ok';
end$$;

create function public.support_mine(p_who uuid,p_seen boolean default false) returns table(id uuid,kind text,body text,at timestamptz,answer text,answered_at timestamptz,seen boolean) language plpgsql security definer set search_path='' as $$
begin
  return query select m.id,m.kind,m.body,m.at,m.answer,m.answered_at,m.seen from public.support_messages m where m.who=p_who order by m.at desc limit 20;
  if p_seen then update public.support_messages m set seen=true where m.who=p_who and m.answer is not null and not m.seen;end if;
end$$;

create function public.forget_me(p_support uuid,p_waves uuid) returns text language plpgsql security definer set search_path='' as $$
begin
  if p_support is not null then delete from public.support_messages where who=p_support;end if;
  if p_waves is not null then delete from public.waves_scores where player=p_waves;delete from public.waves_scores_full where player=p_waves;delete from public.waves_runs where player=p_waves;end if;
  return 'ok';
end$$;

create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
create function private.key_hash(p_key text) returns text language sql immutable set search_path='' as $$ select encode(sha256(convert_to(p_key,'UTF8')),'hex') $$;
create function private.is_owner(p_key text) returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_key is null or char_length(p_key)<40 then return false;end if;
  update public.owner_devices set last_at=now() where hash=private.key_hash(p_key) and ok;
  return found;
end$$;

create function public.owner_ask(p_key text,p_label text default '') returns text language plpgsql security definer set search_path='' as $$
declare h text;r public.owner_devices;c text;a text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789';b bytea;
begin
  if p_key is null or char_length(p_key) not between 40 and 200 then return 'no';end if;
  h:=private.key_hash(p_key);
  delete from public.owner_devices where not ok and at<now()-interval '1 day';
  select * into r from public.owner_devices where hash=h;
  if found then return case when r.ok then 'ok' else r.code end;end if;
  if (select count(*) from public.owner_devices where not ok)>=50 then return 'busy';end if;
  b:=sha256(convert_to(gen_random_uuid()::text||gen_random_uuid()::text,'UTF8'));c:='';
  for i in 0..5 loop c:=c||substr(a,get_byte(b,i)%31+1,1);end loop;
  insert into public.owner_devices(hash,code,label) values(h,c,left(coalesce(p_label,''),40));
  return c;
end$$;

create function public.owner_data(p_key text,p_days integer default 30) returns jsonb language plpgsql security definer set search_path='' as $$
declare t date:=(now() at time zone 'America/New_York')::date;f date;
begin
  if not private.is_owner(p_key) then return jsonb_build_object('ok',false);end if;
  f:=t-(least(greatest(coalesce(p_days,30),1),365)-1);
  return jsonb_build_object('ok',true,'today',t,'from',f,
    'days',(select coalesce(jsonb_agg(jsonb_build_object('day',q.day,'c',q.c) order by q.day),'[]') from (select day,jsonb_object_agg(what,n) c from public.pulse_days where day>=f group by day) q),
    'waves',(select jsonb_build_object('players',count(distinct x.player),'best',max(x.score),'far',max(x.nights)) from (select player,score,nights from public.waves_scores union all select player,score,nights from public.waves_scores_full) x),
    'messages',(select coalesce(jsonb_agg(to_jsonb(m)-'who' order by m.done,m.at desc),'[]') from (select * from public.support_messages order by done,at desc limit 100) m),
    'open',(select count(*) from public.support_messages where not done),
    'errors',(select coalesce(jsonb_agg(jsonb_build_object('text',e.text,'n',e.n,'last',e.last) order by e.n desc),'[]') from (select text,sum(n) n,max(day) last from public.pulse_errors where day>t-7 group by text order by sum(n) desc limit 20) e));
end$$;

create function public.owner_answer(p_key text,p_id uuid,p_answer text default null,p_done boolean default true) returns text language plpgsql security definer set search_path='' as $$
declare a text:=nullif(btrim(coalesce(p_answer,'')),'');
begin
  if not private.is_owner(p_key) then return 'no';end if;
  update public.support_messages set done=coalesce(p_done,true),answer=coalesce(left(a,2000),answer),answered_at=case when a is null then answered_at else now() end,seen=case when a is null then seen else false end where id=p_id;
  return case when found then 'ok' else 'gone' end;
end$$;

revoke all on function public.pulse(jsonb,text),public.support_send(uuid,text,text,text,text),public.support_mine(uuid,boolean),public.forget_me(uuid,uuid),public.owner_ask(text,text),public.owner_data(text,integer),public.owner_answer(text,uuid,text,boolean) from public;
revoke all on function private.key_hash(text),private.is_owner(text) from public,anon,authenticated;
grant execute on function public.pulse(jsonb,text),public.support_send(uuid,text,text,text,text),public.support_mine(uuid,boolean),public.forget_me(uuid,uuid),public.owner_ask(text,text),public.owner_data(text,integer),public.owner_answer(text,uuid,text,boolean) to anon,authenticated;
