// The door for payments (tools/cloud/crown-hook): only RevenueCat, with the owner's secret, may tell of one
import fs from 'node:fs';let f,env={},sent=[],db=200,bad=0;const A=(c,m)=>{console.log(c?'PASS':'FAIL',m);if(!c)bad=1};
globalThis.Deno={serve:h=>{f=h},env:{get:k=>env[k]}};globalThis.fetch=async(u,o)=>{sent.push([u,JSON.parse(o.body),o.headers]);return new Response('"ok"',{status:db})};
await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync(new URL('../tools/cloud/crown-hook/index.ts',import.meta.url),'utf8')));
const go=async(b,a,m='POST')=>(await f(new Request('http://x/',{method:m,headers:a?{authorization:a}:{},body:m==='POST'?(typeof b==='string'?b:JSON.stringify(b)):undefined}))).status,E={event:{type:'NON_RENEWING_PURCHASE',transaction_id:'1'}},S='s'.repeat(30);
A(await go(E,S)===503,'shut until the secret is set');env={CROWN_HOOK:S,SUPABASE_SERVICE_ROLE_KEY:'k',SUPABASE_URL:'http://db'};
A(await go(E)===401&&await go(E,'s'.repeat(29))===401&&await go(E,'Bearer wrong')===401&&await go(E,'x')===401&&!sent.length,'no secret, no entry');A(await go(null,S,'GET')===405&&await go('{',S)===400&&await go({},S)===400,'nonsense is refused');
A(await go({event:{type:'TEST'}},S)===200&&!sent.length,'the test of RevenueCat is answered');A(await go(E,'Bearer '+S)===200&&sent[0][0]==='http://db/rest/v1/rpc/crown_event'&&sent[0][1].p.transaction_id==='1','a payment goes to the database');db=503;A(await go(E,S)===500,'when the database sleeps, it is told again later');
console.log(bad?'crown-hook NOT OK':'crown-hook OK');process.exitCode=bad;
