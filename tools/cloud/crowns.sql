-- Crowns that are bought (Supabase project "ascension"). Applied as migration crown_sales.
-- The store tells RevenueCat, RevenueCat tells the function crown-hook, crown-hook calls crown_event. Nothing a phone says can add a crown.
create table public.crown_goods(product text primary key,crowns integer not null check(crowns>0));
insert into public.crown_goods values('crowns_100',100),('crowns_550',550),('crowns_1200',1200),('crowns_2500',2500),('crowns_6500',6500);
-- one line for each payment; back_at: refunded. No name, no mail address, no card: the store keeps those
create table public.crown_sales(id text primary key check(char_length(id)<=200),player uuid,product text not null,crowns integer not null,usd numeric(10,2),store text not null default '',test boolean not null default false,at timestamptz not null default now(),back_at timestamptz);
create index crown_sales_player on public.crown_sales(player);
create index crown_sales_at on public.crown_sales(at);
-- a copy of the purse of whoever bought something, and the one device it lives on
create table public.crown_players(player uuid primary key,device uuid,purse jsonb,kept_at timestamptz,took_at timestamptz);
alter table public.crown_goods enable row level security;
alter table public.crown_sales enable row level security;
alter table public.crown_players enable row level security;
revoke all on public.crown_goods,public.crown_sales,public.crown_players from anon,authenticated;

-- the code of twenty letters is the key; the player's number is made from it and leads nowhere back
create function private.crown_player(p_code text) returns uuid language sql immutable set search_path='' as $$ select case when p_code~'^[0-9A-Z]{20}$' then substr(encode(sha256(convert_to('ascension crowns '||p_code,'UTF8')),'hex'),1,32)::uuid end $$;

-- what was bought with this code. p_take: bring it to this device, at most once a day
create function public.crown_open(p_code text,p_device uuid,p_take boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=private.crown_player(p_code);r public.crown_players;s jsonb;
begin
  if u is null or p_device is null then return jsonb_build_object('bad',true);end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'crowns',crowns,'back',back_at is not null) order by at),'[]') into s from public.crown_sales where player=u;
  if s='[]'::jsonb then return jsonb_build_object('player',u,'sales',s);end if;
  insert into public.crown_players(player,device) values(u,p_device) on conflict(player) do nothing;
  select * into r from public.crown_players where player=u for update;
  if r.device is distinct from p_device then
    if not coalesce(p_take,false) then return jsonb_build_object('player',u,'moved',true);end if;
    if r.took_at>now()-interval '1 day' then return jsonb_build_object('player',u,'soon',true);end if;
    update public.crown_players set device=p_device,took_at=now() where player=u;
  end if;
  return jsonb_build_object('player',u,'sales',s,'purse',r.purse);
end$$;

create function public.crown_keep(p_code text,p_device uuid,p_purse jsonb) returns text language plpgsql security definer set search_path='' as $$
begin
  if jsonb_typeof(p_purse) is distinct from 'object' or pg_column_size(p_purse)>60000 then return 'bad';end if;
  update public.crown_players set purse=p_purse,kept_at=now() where player=private.crown_player(p_code) and device=p_device;
  return case when found then 'ok' else 'no' end;
end$$;

-- called by crown-hook only. The same payment may be told several times and counts once
create function public.crown_event(p jsonb) returns text language plpgsql security definer set search_path='' as $$
declare t text:=p->>'type';k text;n integer;u uuid;v numeric;
begin
  select crowns into n from public.crown_goods where product=p->>'product_id';
  if n is null or coalesce(p->>'transaction_id','')='' then return 'other';end if;
  if t not in('NON_RENEWING_PURCHASE','CANCELLATION','REFUND_REVERSED') then return 'other';end if;
  k:=left(coalesce(p->>'store','')||':'||(p->>'transaction_id'),200);
  if p->>'app_user_id'~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then u:=(p->>'app_user_id')::uuid;end if;
  if jsonb_typeof(p->'price')='number' then v:=least(abs((p->>'price')::numeric),9999);end if;
  insert into public.crown_sales(id,player,product,crowns,usd,store,test,back_at) values(k,u,p->>'product_id',n,v,left(coalesce(p->>'store',''),30),coalesce(p->>'environment','')<>'PRODUCTION',case when t='CANCELLATION' then now() end)
    on conflict(id) do update set back_at=case when t='CANCELLATION' then coalesce(public.crown_sales.back_at,now()) when t='REFUND_REVERSED' then null else public.crown_sales.back_at end;
  return 'ok';
end$$;

create function public.owner_sales(p_key text,p_days integer default 30) returns jsonb language plpgsql security definer set search_path='' as $$
declare f timestamptz;
begin
  if not private.is_owner(p_key) then return jsonb_build_object('ok',false);end if;
  f:=((now() at time zone 'America/New_York')::date-(least(greatest(coalesce(p_days,30),1),365)-1))::timestamp at time zone 'America/New_York';
  return jsonb_build_object('ok',true,
    'goods',(select coalesce(jsonb_agg(to_jsonb(q) order by q.crowns),'[]') from (select product,crowns,count(*) n,coalesce(sum(usd),0) usd from public.crown_sales where not test and back_at is null and at>=f group by product,crowns) q),
    'buyers',(select count(distinct player) from public.crown_sales where not test and back_at is null and at>=f),
    'back',(select count(*) from public.crown_sales where not test and back_at>=f),
    'lost',(select count(*) from public.crown_sales where player is null and back_at is null),
    'tests',(select count(*) from public.crown_sales where test and at>=f));
end$$;

revoke all on function public.crown_open(text,uuid,boolean),public.crown_keep(text,uuid,jsonb),public.crown_event(jsonb),public.owner_sales(text,integer) from public,anon,authenticated;
revoke all on function private.crown_player(text) from public,anon,authenticated;
grant execute on function public.crown_open(text,uuid,boolean),public.crown_keep(text,uuid,jsonb),public.owner_sales(text,integer) to anon,authenticated;
grant execute on function public.crown_event(jsonb) to service_role;
