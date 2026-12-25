#!/bin/bash
# The crown tables on a database of their own, thrown away afterwards. Needs PostgreSQL 16. Run from the repository root
set -e; B=$(ls -d /usr/lib/postgresql/*/bin|tail -1);D=$(mktemp -d);chown postgres "$D";R(){ runuser -u postgres -- "$@"; };trap 'R $B/pg_ctl -D $D/d stop -m immediate >/dev/null 2>&1; rm -rf $D' EXIT
R $B/initdb -D $D/d -A trust >/dev/null;R $B/pg_ctl -D $D/d -o "-p 5599 -k $D -c listen_addresses=''" -l $D/log -w start >/dev/null
Q="psql -h $D -p 5599 -U postgres -v ON_ERROR_STOP=1 -qAt";$Q -c "create role anon;create role authenticated;create role service_role;create schema private;create function private.is_owner(k text) returns boolean language sql as \$\$select k='owner'\$\$;"
$Q -f tools/cloud/crowns.sql
$Q <<'S'
create function ok(b boolean,t text) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAIL %',t;end if;raise notice 'PASS %',t;end$$;
do $$ declare c text:='ABCDEFGHJKMNPQRSTUVW';a uuid:=gen_random_uuid();b uuid:=gen_random_uuid();u uuid;e jsonb;j jsonb; begin
 j:=public.crown_open(c,a);u:=(j->>'player')::uuid;perform ok(u is not null and j->'sales'='[]' and (select count(*) from public.crown_players)=0,'a new code has a number, and leaves no trace');
 perform ok(public.crown_open('short',a)?'bad','a wrong code is refused');perform ok(public.crown_keep(c,a,'{"crowns":1}')='no','nothing is kept for whoever bought nothing');
 e:=jsonb_build_object('type','NON_RENEWING_PURCHASE','product_id','crowns_550','transaction_id','t1','store','APP_STORE','environment','PRODUCTION','price',4.99,'app_user_id',u);
 perform ok(public.crown_event(e)='ok' and public.crown_event(e)='ok','a payment is taken');perform ok((select count(*) from public.crown_sales)=1,'the same payment counts once');
 perform ok(public.crown_event(e||'{"product_id":"crowns_9999999","transaction_id":"t9"}')='other' and public.crown_event(e||'{"type":"RENEWAL","transaction_id":"t8"}')='other','unknown goods and events are left alone');
 j:=public.crown_open(c,a);perform ok((j#>>'{sales,0,crowns}')::int=550 and not (j#>>'{sales,0,back}')::boolean,'the player sees 550 crowns');
 perform ok(public.crown_keep(c,a,'{"crowns":550}')='ok' and public.crown_keep(c,b,'{"crowns":9}')='no','only his device keeps a copy');
 perform ok(public.crown_open(c,b)?'moved','another device gets nothing by itself');j:=public.crown_open(c,b,true);perform ok(j#>>'{purse,crowns}'='550','with the code he brings all of it over');
 perform ok(public.crown_open(c,a)?'moved' and public.crown_open(c,a,true)?'soon','and it cannot jump back the same day');
 perform public.crown_event(e||'{"type":"CANCELLATION","price":-4.99}');perform ok((public.crown_open(c,b)#>>'{sales,0,back}')::boolean,'a refund is told');
 perform public.crown_event(e||'{"transaction_id":"t2","environment":"SANDBOX"}');perform public.crown_event(e||'{"transaction_id":"t3","app_user_id":"$anon"}');perform public.crown_event(e||'{"transaction_id":"t4"}');
 j:=public.owner_sales('owner',30);perform ok((j#>>'{goods,0,n}')::int=2 and (j->>'tests')::int=1 and (j->>'back')::int=1 and (j->>'lost')::int=1,'the owner sees sales, tests, refunds and lost ones');perform ok(not (public.owner_sales('x')->>'ok')::boolean,'and nobody else does');
end$$;
set role anon;
do $$ begin begin perform public.crown_event('{}');raise exception 'open door';exception when insufficient_privilege then raise notice 'PASS a player cannot tell of payments';end;begin perform 1 from public.crown_sales;raise exception 'open door';exception when insufficient_privilege then raise notice 'PASS nor read the list';end;perform public.crown_open('ABCDEFGHJKMNPQRSTUVW',gen_random_uuid());end$$;
S
echo 'crowns.sql OK'
